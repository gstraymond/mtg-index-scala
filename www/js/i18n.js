// UI strings, EN / FR.

const STRINGS = {
  en: {
    siteTitle: 'MTG Search',
    tagline: 'Magic: The Gathering card search engine',
    searchPlaceholder: 'Search cards… (e.g. "elf enchantment", lo*us, "add three mana")',
    search: 'Search',
    clear: 'Clear',
    help: 'Help',
    language: 'Français',
    results: 'results',
    result: 'result',
    noResults: 'No cards found.',
    loading: 'Loading…',
    error: 'Search failed. Please try again.',
    facets: 'Filters',
    showMore: 'Show more…',
    showLess: 'Show less',
    acEdition: 'Edition',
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
    colors: 'Colors',
    rarity: 'Rarity',
    editions: 'Printings',
    artist: 'Artist',
    formats: 'Formats',
    abilities: 'Abilities',
    rulings: 'Rulings',
    price: 'Price',
    frenchTitle: 'French title',
    disclaimer:
      'The information presented on this site about Magic: The Gathering, both literal and graphical, is copyrighted by Wizards of the Coast. This website is not produced, endorsed, supported, or affiliated with Wizards of the Coast.',
    helpTitle: 'How to search',
    helpBody: [
      'Text search matches whole words across all card text (title, description, type…).',
      'Use * for partial words: lo*us matches lotus and locus; emra* matches Emrakul.',
      'Use "…" to match an exact text block, e.g. "add three mana".',
      'Filters (facets) can be combined. The number shown next to each value is the dynamic count for the current search.',
      'The database covers over 36,000 Magic: The Gathering cards, from early sets through recent ones (2024+).',
    ],
  },
  fr: {
    siteTitle: 'MTG Search',
    tagline: 'Moteur de recherche de cartes Magic: The Gathering',
    searchPlaceholder: 'Rechercher des cartes… (ex. « elf enchantment », lo*us, « add three mana »)',
    search: 'Rechercher',
    clear: 'Effacer',
    help: 'Aide',
    language: 'English',
    results: 'résultats',
    result: 'résultat',
    noResults: 'Aucune carte trouvée.',
    loading: 'Chargement…',
    error: 'Échec de la recherche. Réessayez.',
    facets: 'Filtres',
    showMore: 'Plus…',
    showLess: 'Moins',
    acEdition: 'Édition',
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
    colors: 'Couleurs',
    rarity: 'Rareté',
    editions: 'Éditions',
    artist: 'Artiste',
    formats: 'Formats',
    abilities: 'Capacités',
    rulings: 'Rulings',
    price: 'Prix',
    frenchTitle: 'Titre français',
    disclaimer:
      'Les informations présentées sur ce site à propos de Magic: The Gathering, littérales et graphiques, sont la propriété de Wizards of the Coast. Ce site n\'est pas produit, approuvé, soutenu ou affilié à Wizards of the Coast.',
    helpTitle: 'Comment rechercher',
    helpBody: [
      'La recherche textuelle compare des mots entiers dans tout le contenu des cartes (titre, description, type…).',
      'Le caractère * recherche des mots incomplets : lo*us renvoie lotus et locus ; emra* renvoie Emrakul.',
      'Le caractère "…" recherche un bloc de texte exact, ex. « add three mana ».',
      'Les filtres (facettes) se cumulent. Le nombre affiché à côté de chaque valeur est le comptage dynamique de la recherche courante.',
      'La base couvre plus de 36 000 cartes Magic: The Gathering, des premiers sets jusqu\'aux sets récents (2024+).',
    ],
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
