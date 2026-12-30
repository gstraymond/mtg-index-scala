// Results grid rendering: one card face per card; clicking opens the details
// dialog. The list is deliberately minimal (a "spoiler" grid of card faces) —
// cost, type, P/T, description and prices all live in the details dialog.
import { t, getLang } from './i18n.js';
import { isCollectorSortableEdition } from './config.js';

// Magnifying-glass icon for the per-card loupe (opens the card fullscreen).
const ZOOM_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
  '<circle cx="11" cy="11" r="7"></circle>' +
  '<line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';

// Android-parity price formatting (PublicationView.formatPrice):
// 0 -> hidden; below 0.1 -> 2 decimals; otherwise -> 2 significant digits.
// Foil prices are marked with " *", explained by the foil hint in details.
export function formatPrice(price, foil = false) {
  if (price == null || Number.isNaN(price)) return null;
  const n = Number(price);
  if (n <= 0) return null;
  let s;
  if (n < 0.1) {
    s = n.toFixed(2);
  } else {
    // 2 significant digits, like BigDecimal.round(MathContext(2)).
    const decimals = 1 - Math.floor(Math.log10(n));
    if (decimals >= 0) {
      s = (roundHalfEven(n * 10 ** decimals) / 10 ** decimals).toFixed(decimals);
    } else {
      const step = 10 ** -decimals;
      s = String(roundHalfEven(n / step) * step);
    }
  }
  return `$${s}${foil ? ' *' : ''}`;
}

// Round half-to-even, like BigDecimal setScale / round(MathContext).
function roundHalfEven(x) {
  const lo = Math.floor(x);
  const d = x - lo;
  if (d < 0.5) return lo;
  if (d > 0.5) return lo + 1;
  return lo % 2 === 0 ? lo : lo + 1;
}

// Card title in the selected language: the French title when FR is selected
// and available, else the English title (Android parity: getLocalizedTitle).
export function cardTitle(card) {
  return (getLang() === 'fr' && card.frenchTitle) ? card.frenchTitle : card.title;
}

// Publications to display. When Set facet values are selected, keep only the
// publications whose edition name matches one of them, so the face image
// reflects the chosen edition(s).
export function visiblePubs(card, editions) {
  const pubs = card.publications || [];
  if (!editions || editions.size === 0) return pubs;
  return pubs.filter((p) => editions.has(p.edition));
}

// #N badge: collector number within the single selected edition, else null.
export function collectorNumber(card, editions) {
  if (!editions || editions.size !== 1) return null;
  const [edition] = [...editions];
  if (!isCollectorSortableEdition(edition)) return null;
  const pub = (card.publications || []).find((p) => editions.has(p.edition));
  return pub && pub.collectorNumber ? String(pub.collectorNumber) : null;
}

// The publication whose illustration is shown as the card face / main image.
// Priority: a printing matching BOTH the selected edition(s) and the selected
// artist; then the artist's printing across all editions (so the face reflects
// the chosen artist even when the selected editions have no printing by them —
// e.g. Blood Crypt with Star Trek + Rob Alexander shows Rob Alexander's art, not
// the Star Trek reprint); then the selected edition's printing; finally the
// first publication.
export function facePub(card, editions, artists) {
  const pubs = card.publications || [];
  const hasArtists = artists && artists.size > 0;
  const hasEditions = editions && editions.size > 0;
  if (hasArtists) {
    const both = pubs.find(
      (p) => artists.has(p.artist) && (!hasEditions || editions.has(p.edition))
    );
    if (both) return both;
    const artist = pubs.find((p) => artists.has(p.artist));
    if (artist) return artist;
  }
  if (hasEditions) {
    const edition = pubs.find((p) => editions.has(p.edition));
    if (edition) return edition;
  }
  return pubs.length ? pubs[0] : null;
}

export function renderResults(container, hits, opts) {
  const { onOpenDetails, onOpenGallery, append, editions, artists } = opts;
  if (!append) container.textContent = '';

  if (!hits.length) {
    if (!append) {
      const empty = document.createElement('div');
      empty.className = 'no-results';
      empty.textContent = t('noResults');
      container.appendChild(empty);
    }
    return;
  }

  for (const hit of hits) {
    const card = hit._source;
    const title = cardTitle(card);

    // One card per result: a clickable face (opens the details dialog) plus a
    // loupe at the bottom-right (opens the card fullscreen in the lightbox).
    const cell = document.createElement('div');
    cell.className = 'card-cell';

    const face = document.createElement('button');
    face.type = 'button';
    face.className = 'card-face';
    face.title = title;
    face.setAttribute('aria-label', title);

    const pub = facePub(card, editions, artists);
    const src = pub ? (pub.image || pub.editionImage) : null;
    if (src) {
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.src = src;
      img.alt = title;
      face.appendChild(img);
    } else {
      // No image available: show the title so the card stays identifiable.
      const fallback = document.createElement('span');
      fallback.className = 'card-face-fallback';
      fallback.textContent = title;
      face.appendChild(fallback);
    }
    face.addEventListener('click', () => onOpenDetails(card, hit._id));

    // Loupe (bottom-right): open this card fullscreen, bypassing the details
    // dialog. Sibling of the face button, so no nested buttons.
    const zoom = document.createElement('button');
    zoom.type = 'button';
    zoom.className = 'card-face-zoom';
    zoom.title = t('enlarge');
    zoom.setAttribute('aria-label', t('enlarge'));
    zoom.innerHTML = ZOOM_ICON;
    zoom.addEventListener('click', () => onOpenGallery && onOpenGallery(card, src));

    cell.appendChild(face);
    cell.appendChild(zoom);

    // Collector-number badge (bottom-left): the number within the single
    // selected edition, shown only when exactly one edition is selected and its
    // numbering is sequential (the grid is then sorted by this number).
    // pointer-events: none so clicks pass through to the face button underneath.
    const num = collectorNumber(card, editions);
    if (num) {
      const badge = document.createElement('span');
      badge.className = 'card-num';
      badge.textContent = `#${num}`;
      cell.appendChild(badge);
    }

    container.appendChild(cell);
  }
}