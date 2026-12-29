// Elasticsearch client. Uses the URI-search endpoint (GET ?source=…&source_content_type=…)
// exposed by the nginx proxy at search.mtg-search.com (GET-only, CORS *).

import { SEARCH_URL, AUTOCOMPLETE_URL } from './config.js';

// Aggregation keys must avoid characters ES dislikes in agg names.
export function aggKey(field) {
  return field.replace(/[.:/]/g, '_');
}

// Build the ES `source` query object from app state.
export function buildSource({ text, filters, from, size, facetSizes }) {
  const must = [];

  for (const [field, values] of filters) {
    for (const value of values) {
      must.push({ term: { [field]: value } });
    }
  }

  const trimmed = (text || '').trim();
  if (trimmed) {
    must.push({ query_string: { query: trimmed, default_operator: 'AND' } });
  }

  const query = must.length ? { bool: { must } } : { match_all: {} };

  const aggs = {};
  for (const [field, size] of facetSizes) {
    aggs[aggKey(field)] = { terms: { field, size } };
  }

  const source = { query, from, size, aggs, track_total_hits: true };

  // Exactly one edition selected: order by the collector number within it.
  // ES cannot sort by a field of an object array per selected edition, so a
  // script sort reads each hit's publications and returns the number of the
  // printing in that edition. Cards without such a printing (and non-numeric
  // numbers) sort last. With 0 or several editions the sort stays default
  // (relevance / index order) — sorting by number across several editions is
  // meaningless.
  // Painless quirks on this ES (7.10): try/catch does not compile, and a
  // literal `true` used as an `if` condition does not compile either — hence
  // the boolean variable and the Character.isDigit digit-check instead of a
  // try/catch around parseInt.
  const editions = filters.get('editions.exact');
  if (editions && editions.size === 1) {
    source.sort = [
      {
        _script: {
          type: 'number',
          script: {
            source: [
              'def eds = params.editions;',
              'def num = null;',
              'for (p in params._source.publications) {',
              '  if (eds.contains(p.edition)) { num = p.collectorNumber; break; }',
              '}',
              'if (num == null) return 1000000000;',
              'def ok = true;',
              'for (c in num.toCharArray()) {',
              '  if (!Character.isDigit(c)) { ok = false; break; }',
              '}',
              'if (!ok) return 1000000000;',
              'return Integer.parseInt(num);',
            ].join('\n'),
            params: { editions: [...editions] },
          },
          order: 'asc',
        },
      },
    ];
  } else {
    // Relevance sort when a text query is present, stable index order otherwise.
    source.sort = trimmed ? ['_score'] : ['_id'];
  }
  return source;
}

async function uriSearch(baseUrl, sourceObj) {
  const url =
    `${baseUrl}?source_content_type=application/json&source=${encodeURIComponent(JSON.stringify(sourceObj))}`;
  const res = await fetch(url);
  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.json())?.error?.root_cause?.[0]?.reason || '';
    } catch { /* ignore */ }
    throw new Error(`ES ${res.status}${detail ? `: ${detail}` : ''}`);
  }
  return res.json();
}

export function searchCards(state) {
  return uriSearch(SEARCH_URL, buildSource(state));
}

// Start search (Android parity, SearchOptions.START_SEARCH_OPTIONS): match_all.
// Used on the default screen to derive the newest edition (app.js
// renderLatestEdition). Several hits are fetched (sorted by newest publication
// date) so app.js can pick the newest *released* edition across them — a single
// hit may carry a future-dated printing (e.g. MagicFest 2027, 2027-01-01) that
// must not be featured as the "newest". Facets are still aggregated so the
// sidebar shows the full distribution, as in the app.
const START_SCAN_SIZE = 30;

export function startSearch(facetSizes) {
  const aggs = {};
  for (const [field, size] of facetSizes) {
    aggs[aggKey(field)] = { terms: { field, size } };
  }
  return uriSearch(SEARCH_URL, {
    query: { match_all: {} },
    from: 0,
    size: START_SCAN_SIZE,
    // Only the fields the newest-edition banner needs, to keep the payload small.
    _source: ['publications.edition', 'publications.editionReleaseDate', 'publications.stdEditionCode'],
    aggs,
    track_total_hits: true,
    sort: [
      { 'publications.editionReleaseDate': { order: 'desc' } },
      { 'publications.collectorNumber.keyword': { order: 'desc' } },
    ],
  });
}

// Title autocomplete via the completion suggester on the `autocomplete` index.
// The `suggest` field pools card titles, frequent tokens, editions and specials
// (as in the Android app). Kind comes from the document id prefix (see
// EsAutocompleteIndexer): cards have no prefix, while tokens/editions/specials
// are "token-…", "edition-…", "special-…". (Classifying on `_source` alone
// misses editions without a stdEditionCode, e.g. "Planechase 2012 Planes").
// Editions carrying a stdEditionCode also expose it as `code` for the set icon.
// Selection behaviour (see app.js onSelectSuggestion): an edition applies the
// Set facet (no text search); a card puts its name in the text search and its
// type words in the Type facet; tokens/plain text stay a text search. Plain
// prefix matching on purpose: the Android app's fuzzy completion measurably
// degrades suggestions on this index (exact prefix matches and editions get
// crowded out). A fuzzy completion is therefore used ONLY as a fallback when the
// strict prefix match returns nothing, so the common case stays clean.
export async function autocomplete(text, size = 10) {
  // Primary: plain prefix completion.
  const source = {
    size: 0,
    suggest: {
      titles: { text, completion: { field: 'suggest', size } },
    },
  };
  const data = await uriSearch(AUTOCOMPLETE_URL, source);
  let options = data?.suggest?.titles?.[0]?.options || [];

  // Fallback: when the prefix match found nothing, retry with the completion
  // suggester's fuzzy mode (nested `fuzzy` — ES 7.10 syntax; a top-level
  // `fuzziness` is rejected). This bridges near-miss inputs such as the singular
  // "sword to plowshares" -> "Swords to Plowshares" without touching the normal
  // prefix path.
  if (!options.length) {
    const fuzzySource = {
      size: 0,
      suggest: {
        titles: { text, completion: { field: 'suggest', size, fuzzy: { fuzziness: 'AUTO' } } },
      },
    };
    const fuzzyData = await uriSearch(AUTOCOMPLETE_URL, fuzzySource);
    options = fuzzyData?.suggest?.titles?.[0]?.options || [];
  }
  const seen = new Set();
  const results = [];
  for (const o of options) {
    const title = o.text;
    if (!title || seen.has(title)) continue;
    seen.add(title);
    const id = o._id || '';
    const src = o._source || {};
    if (id.startsWith('edition-')) results.push({ kind: 'edition', title, code: src.stdEditionCode || null });
    else if (id.startsWith('token-') || id.startsWith('special-')) results.push({ kind: 'token', title });
    else if (src.type) results.push({ kind: 'card', title, type: src.type });
    else results.push({ kind: 'token', title });
  }
  return results;
}
