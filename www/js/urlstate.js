// URL <-> state serialization. The query string carries the shareable state:
// the text search (q), facet filters (repeated params keyed by friendly names
// -- color, set, rarity, … -- not the raw Elasticsearch field names, so the ES
// model is never exposed in the URL) and lang/theme (only present when they
// differ from the visitor's defaults, so a plain search yields a clean URL).
import { FACETS } from './config.js';

// ES field name <-> URL param name. The app's internal state stays keyed by the
// ES field; only the URL serialization uses the friendly param name.
const FIELD_TO_PARAM = new Map(FACETS.map((f) => [f.field, f.param]));
const PARAM_TO_FIELD = new Map(FACETS.map((f) => [f.param, f.field]));

// Build a query string ("?..." or "") from the current state. lang/theme are
// omitted when they equal the supplied defaults (caller passes OS/browser ones).
export function buildQuery({ text, filters, lang, theme, card, defaultLang, defaultTheme }) {
  const p = new URLSearchParams();
  const trimmed = (text || '').trim();
  if (trimmed) p.set('q', trimmed);
  for (const [field, values] of filters) {
    const param = FIELD_TO_PARAM.get(field);
    if (!param) continue;
    for (const v of values) p.append(param, v);
  }
  if (lang && lang !== defaultLang) p.set('lang', lang);
  if (theme && theme !== defaultTheme) p.set('theme', theme);
  if (card) p.set('card', card);
  const s = p.toString();
  return s ? `?${s}` : '';
}

// Parse a query string back into state pieces. lang/theme are null when absent
// (caller falls back to its own defaults). Only known facet params are restored;
// filters come back keyed by the ES field name (what the rest of the app uses).
export function parseQuery(search) {
  const p = new URLSearchParams(search);
  const text = p.get('q') || '';
  const filters = new Map();
  for (const [param, value] of p.entries()) {
    const field = PARAM_TO_FIELD.get(param);
    if (!field) continue;
    if (!filters.has(field)) filters.set(field, new Set());
    filters.get(field).add(value);
  }
  return { text, filters, lang: p.get('lang'), theme: p.get('theme'), card: p.get('card') || null };
}
