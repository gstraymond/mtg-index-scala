// UI strings, EN / FR.

const STRINGS = {
  en: {
    siteTitle: 'MTG Search',
    tagline: 'Search every <em>Magic: The Gathering</em> card',
    searchPlaceholder: 'Search cards… (e.g. dark ritual, Ice Age)',
    search: 'Search',
    clear: 'Clear',
    language: 'Français',
    theme: 'Theme',
    results: 'cards',
    result: 'card',
    noResults: 'No cards found.',
    latestCards: 'cards in total',
    latestNewest: 'is the newest set',
    newestSet: 'Newest set',
    browse: 'Browse',
    error: 'Search failed. Please try again.',
    facets: 'Filters',
    facetsFilter: 'Filter…',
    noFacetMatch: 'No matching value',
    showMore: 'Show more…',
    showLess: 'Show less',
    acEdition: 'Edition',
    acArtist: 'Artist',
    prev: '‹ Prev',
    next: 'Next ›',
    page: 'Page',
    of: 'of',
    details: 'Details',
    enlarge: 'View enlarged',
    close: 'Close',
    castingCost: 'Cast',
    type: 'Type',
    powerToughness: 'P/T',
    rarity: 'Rarity',
    editions: 'Printings',
    searchEdition: 'Search this edition',
    searchArtist: 'Search this artist',
    otherEditions: 'Other editions',
    formats: 'Formats',
    rulings: 'Rulings',
    price: 'Price',
    foilHint: 'foil price *',
    frenchTitle: 'French title',
    disclaimer:
      'The information presented on this site about Magic: The Gathering, both literal and graphical, is copyrighted by Wizards of the Coast. This website is not produced, endorsed, supported, or affiliated with Wizards of the Coast.',
  },
  fr: {
    siteTitle: 'MTG Search',
    tagline: 'Recherchez toutes les cartes <em>Magic: The Gathering</em>',
    searchPlaceholder: 'Rechercher des cartes… (ex. dark ritual, Ice Age)',
    search: 'Rechercher',
    clear: 'Effacer',
    language: 'English',
    theme: 'Thème',
    results: 'cartes',
    result: 'carte',
    noResults: 'Aucune carte trouvée.',
    latestCards: 'cartes au total',
    latestNewest: 'est la dernière édition',
    newestSet: 'Dernière édition',
    browse: 'Voir',
    error: 'Échec de la recherche. Réessayez.',
    facets: 'Filtres',
    facetsFilter: 'Filtrer…',
    noFacetMatch: 'Aucune valeur',
    showMore: 'Plus…',
    showLess: 'Moins',
    acEdition: 'Édition',
    acArtist: 'Artiste',
    prev: '‹ Préc.',
    next: 'Suiv. ›',
    page: 'Page',
    of: 'sur',
    details: 'Détails',
    enlarge: 'Afficher en grand',
    close: 'Fermer',
    castingCost: 'Invocation',
    type: 'Type',
    powerToughness: 'F/E',
    rarity: 'Rareté',
    editions: 'Éditions',
    searchEdition: 'Rechercher cette édition',
    searchArtist: 'Rechercher cet artiste',
    otherEditions: 'Autres éditions',
    formats: 'Formats',
    rulings: 'Rulings',
    price: 'Prix',
    foilHint: 'prix premium *',
    frenchTitle: 'Titre français',
    disclaimer:
      'Les informations présentées sur ce site à propos de Magic: The Gathering, littérales et graphiques, sont la propriété de Wizards of the Coast. Ce site n\'est pas produit, approuvé, soutenu ou affilié à Wizards of the Coast.',
  },
};

let currentLang = 'en';

export function setLang(lang) {
  currentLang = lang;
}

export function getLang() {
  return currentLang;
}

export function t(key) {
  const dict = STRINGS[currentLang] || STRINGS.en;
  return dict[key] ?? STRINGS.en[key] ?? key;
}

export function facetLabel(facet) {
  return currentLang === 'fr' ? facet.fr : facet.en;
}

// Result totals formatted in the selected language (FR "36 386", EN "36,386").
// Lives here (not app.js) so facets.js can reuse it without a circular import.
export function formatCount(n) {
  return new Intl.NumberFormat(currentLang).format(n);
}
