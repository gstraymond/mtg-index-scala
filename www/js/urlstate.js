// URL <-> state serialization. The query string carries the shareable state:
// the text search (q), facet filters (repeated params keyed by the ES field
// name, dots included) and lang/theme (only present when they differ from the
// visitor's defaults, so a plain search yields a clean URL).
import { FACETS } from './config.js';

const FACET_FIELDS = new Set(FACETS.map((f) => f.field));

// Build a query string ("?..." or "") from the current state. lang/theme are
// omitted when they equal the supplied defaults (caller passes OS/browser ones).
export function buildQuery({ text, filters, lang, theme, defaultLang, defaultTheme }) {
  const p = new URLSearchParams();
  const trimmed = (text || '').trim();
  if (trimmed) p.set('q', trimmed);
  for (const [field, values] of filters) {
    if (!FACET_FIELDS.has(field)) continue;
    for (const v of values) p.append(field, v);
  }
  if (lang && lang !== defaultLang) p.set('lang', lang);
  if (theme && theme !== defaultTheme) p.set('theme', theme);
  const s = p.toString();
  return s ? `?${s}` : '';
}

// Parse a query string back into state pieces. lang/theme are null when absent
// (caller falls back to its own defaults). Only known facet fields are restored.
export function parseQuery(search) {
  const p = new URLSearchParams(search);
  const text = p.get('q') || '';
  const filters = new Map();
  for (const [field, value] of p.entries()) {
    if (!FACET_FIELDS.has(field)) continue;
    if (!filters.has(field)) filters.set(field, new Set());
    filters.get(field).add(value);
  }
  return { text, filters, lang: p.get('lang'), theme: p.get('theme') };
}
