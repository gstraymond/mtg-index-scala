// Static configuration for the MTG search frontend.
// No build step: plain ES modules served as-is.

export const SEARCH_URL = 'https://search.mtg-search.com/mtg/_search';
export const AUTOCOMPLETE_URL = 'https://search.mtg-search.com/autocomplete/_search';

export const PAGE_SIZE = 30;

// Exclude the "promos" family plus the two exact reprint products.
const EXCLUDE_EDITION_RX = /\bpromos\b|^The List$|^Secret Lair Drop$/i;

// False for editions excluded from collector-number sort/badge (name match).
export function isCollectorSortableEdition(edition) {
  return !EXCLUDE_EDITION_RX.test(edition);
}

// Facet values shown before the "show more…" button.
export const FACET_SIZE = 5;

// Mana symbol images available under img/hd/<token>.jpeg (48 tokens).
export const MANA_SYMBOLS = new Set([
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '10', '11', '12', '13', '14', '15', '16',
  '2B', '2G', '2R', '2U', '2W',
  'W', 'U', 'B', 'R', 'G',
  'WU', 'RW', 'UB', 'BG', 'RG', 'UR', 'WB', 'BR', 'GW', 'GU',
  'WP', 'UP', 'BP', 'GP', 'RP',
  'C', 'T', 'Q', 'S', 'E', 'X',
]);

// Facet definitions. Order mirrors the Android app (FacetConst.facetOrder in
// ~/git/magic-card-search); `field` is used for both aggregation and filtering.
export const FACETS = [
  { field: 'colors.exact',            param: 'color',      en: 'Color',              fr: 'Couleur' },
  { field: 'dualColors.exact',        param: 'dualcolor',  en: 'Two-color deck',     fr: 'Deck deux couleurs' },
  { field: 'tripleColors.exact',      param: 'triplecolor',en: 'Three-color deck',   fr: 'Deck trois couleurs' },
  { field: 'quadColors.exact',        param: 'quadcolor',  en: 'Four-color deck',    fr: 'Deck quadricolore' },
  { field: 'type',                    param: 'type',       en: 'Type',               fr: 'Type' },
  { field: 'land.exact',              param: 'land',       en: 'Land',               fr: 'Terrain' },
  { field: 'layout.exact',            param: 'layout',     en: 'Layout',             fr: 'Mise en page' },
  { field: 'formats.exact',           param: 'format',     en: 'Format',             fr: 'Format' },
  { field: 'convertedManaCost',       param: 'cmc',        en: 'Converted mana cost',fr: 'Coût converti (CMC)' },
  { field: 'rarities',                param: 'rarity',     en: 'Rarity',             fr: 'Rareté' },
  { field: 'editions.exact',          param: 'set',        en: 'Set',                fr: 'Édition' },
  { field: 'blocks.exact',            param: 'block',      en: 'Block',              fr: 'Bloc' },
  { field: 'special.exact',           param: 'special',    en: 'Special',            fr: 'Spécial' },
  { field: 'abilities.exact',         param: 'ability',    en: 'Ability',            fr: 'Capacité' },
  { field: 'devotions',               param: 'devotion',   en: 'Devotion',           fr: 'Dévotion' },
  { field: 'power',                   param: 'power',      en: 'Power',              fr: 'Force' },
  { field: 'toughness',               param: 'toughness',  en: 'Toughness',          fr: 'Endurance' },
  { field: 'priceRanges.exact',       param: 'price',      en: 'Price',              fr: 'Prix' },
  { field: 'minPaperPriceRange.exact',param: 'paper',      en: 'Price min. paper',   fr: 'Prix min. papier' },
  { field: 'minMtgoPriceRange.exact', param: 'mtgo',       en: 'Price min. MTGO',    fr: 'Prix min. MTGO' },
  { field: 'artists.exact',           param: 'artist',     en: 'Artist',             fr: 'Artiste' },
];