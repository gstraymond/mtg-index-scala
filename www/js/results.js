// Results list rendering.
import { t, getLang } from './i18n.js';
import { renderCost, renderDescription } from './mana.js';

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
// publications whose edition name matches one of them, so images and prices
// reflect the chosen edition(s).
export function visiblePubs(card, editions) {
  const pubs = card.publications || [];
  if (!editions || editions.size === 0) return pubs;
  return pubs.filter((p) => editions.has(p.edition));
}

function pubThumb(pub) {
  const src = pub.image || pub.editionImage;
  if (!src) return null;
  const a = document.createElement('a');
  a.className = 'pub-thumb';
  a.title = `${pub.edition}${pub.rarity ? ` — ${pub.rarity}` : ''}`;
  const img = document.createElement('img');
  img.loading = 'lazy';
  img.src = src;
  img.alt = pub.edition || '';
  a.appendChild(img);
  // Price badge kept in the results (site feature, no Android equivalent).
  // Fallback: the foil price (marked *) when the publication has no normal
  // price, so foil-only cards are not price-less in the list.
  const price = formatPrice(pub.price) ?? formatPrice(pub.foilPrice, true);
  if (price) {
    const badge = document.createElement('span');
    badge.className = 'pub-price';
    badge.textContent = price;
    a.appendChild(badge);
  }
  return a;
}

export function renderResults(container, hits, opts) {
  const { onOpenGallery, onOpenDetails, append, editions } = opts;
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
    const row = document.createElement('article');
    row.className = 'card-row';

    // Line 1: cost + titles
    const line1 = document.createElement('div');
    line1.className = 'card-line1';
    const cost = document.createElement('span');
    cost.className = 'casting-cost';
    cost.appendChild(renderCost(card.castingCost));
    line1.appendChild(cost);

    const title = document.createElement('span');
    title.className = 'card-title';
    title.textContent = cardTitle(card);
    line1.appendChild(title);
    row.appendChild(line1);

    // Line 2: type + P/T
    const line2 = document.createElement('div');
    line2.className = 'card-line2';
    if (card.type) {
      const type = document.createElement('span');
      type.className = 'badge badge-type';
      type.textContent = card.type;
      line2.appendChild(type);
    }
    if (card.power != null && card.toughness != null) {
      const pt = document.createElement('span');
      pt.className = 'badge badge-pt';
      pt.textContent = `${card.power} / ${card.toughness}`;
      line2.appendChild(pt);
    }
    const details = document.createElement('button');
    details.type = 'button';
    details.className = 'btn-details';
    details.textContent = t('details');
    // Pass the gallery handler so the detail dialog can enlarge the card.
    details.addEventListener('click', () => onOpenDetails(card));
    line2.appendChild(details);
    row.appendChild(line2);

    // Line 3: description
    if (card.description) {
      const desc = document.createElement('pre');
      desc.className = 'card-description';
      desc.appendChild(renderDescription(card.description));
      row.appendChild(desc);
    }

    // Line 4: publication thumbnails (filtered by the selected Set facet)
    const pubs = visiblePubs(card, editions);
    if (pubs.length) {
      const thumbs = document.createElement('div');
      thumbs.className = 'pub-thumbs';
      let count = 0;
      for (const pub of pubs) {
        if (count >= 8) break;
        const thumb = pubThumb(pub);
        if (thumb) {
          thumb.addEventListener('click', (e) => {
            e.preventDefault();
            onOpenGallery(card, pub.image || pub.editionImage);
          });
          thumbs.appendChild(thumb);
          count++;
        }
      }
      row.appendChild(thumbs);
    }

    container.appendChild(row);
  }
}
