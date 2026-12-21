// Static configuration for the MTG search frontend.
// No build step: plain ES modules served as-is.

export const SEARCH_URL = 'https://search.mtg-search.com/mtg/_search';
export const AUTOCOMPLETE_URL = 'https://search.mtg-search.com/autocomplete/_search';

export const PAGE_SIZE = 30;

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
  { field: 'colors.exact',             en: 'Color',               fr: 'Couleur' },
  { field: 'dualColors.exact',         en: 'Two-color deck',      fr: 'Deck deux couleurs' },
  { field: 'tripleColors.exact',       en: 'Three-color deck',    fr: 'Deck trois couleurs' },
  { field: 'quadColors.exact',         en: 'Four-color deck',     fr: 'Deck quadricolore' },
  { field: 'type',                     en: 'Type',                fr: 'Type' },
  { field: 'land.exact',               en: 'Land',                fr: 'Terrain' },
  { field: 'layout.exact',             en: 'Layout',              fr: 'Mise en page' },
  { field: 'formats.exact',            en: 'Format',              fr: 'Format' },
  { field: 'convertedManaCost',        en: 'Converted mana cost', fr: 'Coût converti (CMC)' },
  { field: 'rarities',                 en: 'Rarity',              fr: 'Rareté' },
  { field: 'editions.exact',           en: 'Set',                 fr: 'Édition' },
  { field: 'blocks.exact',             en: 'Block',               fr: 'Bloc' },
  { field: 'special.exact',            en: 'Special',             fr: 'Spécial' },
  { field: 'abilities.exact',          en: 'Ability',             fr: 'Capacité' },
  { field: 'devotions',                en: 'Devotion',            fr: 'Dévotion' },
  { field: 'power',                    en: 'Power',               fr: 'Force' },
  { field: 'toughness',                en: 'Toughness',           fr: 'Endurance' },
  { field: 'priceRanges.exact',        en: 'Price',               fr: 'Prix' },
  { field: 'minPaperPriceRange.exact', en: 'Price min. paper',    fr: 'Prix min. papier' },
  { field: 'minMtgoPriceRange.exact',  en: 'Price min. MTGO',     fr: 'Prix min. MTGO' },
  { field: 'artists.exact',            en: 'Artist',              fr: 'Artiste' },
];