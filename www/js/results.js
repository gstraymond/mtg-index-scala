// Results list rendering.
import { t, getLang } from './i18n.js';
import { renderCost, renderDescription } from './mana.js';

export function formatPrice(price) {
  if (price == null || Number.isNaN(price)) return null;
  const n = Number(price);
  if (n >= 100) return `$${Math.round(n)}`;
  return `$${n.toFixed(2)}`;
}

// Card title in the selected language: the French title when FR is selected
// and available, else the English title (Android parity: getLocalizedTitle).
export function cardTitle(card) {
  return (getLang() === 'fr' && card.frenchTitle) ? card.frenchTitle : card.title;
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
  const price = formatPrice(pub.price);
  if (price) {
    const badge = document.createElement('span');
    badge.className = 'pub-price';
    badge.textContent = price;
    a.appendChild(badge);
  }
  return a;
}

export function renderResults(container, hits, opts) {
  const { onOpenGallery, onOpenDetails, append } = opts;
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
    details.addEventListener('click', () => onOpenDetails(card, { onOpenGallery }));
    line2.appendChild(details);
    row.appendChild(line2);

    // Line 3: description
    if (card.description) {
      const desc = document.createElement('pre');
      desc.className = 'card-description';
      desc.appendChild(renderDescription(card.description));
      row.appendChild(desc);
    }

    // Line 4: publication thumbnails
    const pubs = card.publications || [];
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
