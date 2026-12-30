// Card detail dialog.
import { t, getLang } from './i18n.js';
import { openModal, closeModal } from './modal.js';
import { renderCost, renderDescription } from './mana.js';
import { formatPrice, cardTitle, visiblePubs, facePub } from './results.js';
import { setSymbolImg } from './setIcon.js';

function section(label, node) {
  const wrap = document.createElement('div');
  wrap.className = 'detail-section';
  const h = document.createElement('h3');
  h.textContent = label;
  wrap.appendChild(h);
  wrap.appendChild(node);
  return wrap;
}

function textList(values) {
  const ul = document.createElement('ul');
  ul.className = 'detail-list';
  for (const v of values || []) {
    const li = document.createElement('li');
    li.textContent = v;
    ul.appendChild(li);
  }
  return ul;
}

function inlineText(values, sep = ', ') {
  const span = document.createElement('span');
  span.textContent = (values || []).join(sep) || '—';
  return span;
}

// Release date as a short "month year" (e.g. "November 2026" / "novembre 2026"),
// shown on the printing / other-edition rows.
function shortReleaseDate(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString(getLang() === 'fr' ? 'fr' : 'en', {
    month: 'long',
    year: 'numeric',
  });
}

// One printing row: thumbnail + set icon + clickable edition name + meta
// (rarity · collector number · price · foil price). The artist name in the meta
// line is also clickable (searches that artist). Shared by the Printings section
// and the collapsed "other editions" section so both render identically.
function pubRow(card, pub, { onOpenGallery, onSearchEdition, onSearchArtist }) {
  const row = document.createElement('div');
  row.className = 'detail-pub';

  if (pub.image || pub.editionImage) {
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'pub-thumb';
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = pub.image || pub.editionImage;
    img.alt = pub.edition || '';
    thumb.appendChild(img);
    thumb.addEventListener('click', () => onOpenGallery && onOpenGallery(card, pub.image || pub.editionImage));
    row.appendChild(thumb);
  }

  const info = document.createElement('div');
  info.className = 'detail-pub-info';
  // Name line: set symbol + edition name.
  const titleRow = document.createElement('div');
  titleRow.className = 'detail-pub-title';
  // Icon matches this printing's actual rarity (rarityCode), falling back to
  // the set's highest-rarity symbol when that file is missing.
  const icon = setSymbolImg(pub.stdEditionCode, pub.rarityCode);
  if (icon) titleRow.appendChild(icon);
  // Edition name is clickable: closes the dialog and searches the complete
  // edition (Set facet), mirroring the autocomplete edition selection.
  const name = document.createElement('button');
  name.type = 'button';
  name.className = 'detail-pub-edition';
  name.textContent = pub.edition;
  name.title = t('searchEdition');
  name.addEventListener('click', () => {
    closeModal();
    if (onSearchEdition) onSearchEdition(pub.edition);
  });
  titleRow.appendChild(name);
  // Collector number shown next to the edition name (moved up from the meta line).
  if (pub.collectorNumber) {
    const num = document.createElement('span');
    num.className = 'detail-pub-num';
    num.textContent = `#${pub.collectorNumber}`;
    titleRow.appendChild(num);
  }
  info.appendChild(titleRow);
  const meta = document.createElement('span');
  meta.className = 'detail-pub-meta';
  // Release date (short "month year"), rarity, then the artist — the artist name
  // is a clickable button that searches that artist's printings (Artist facet),
  // mirroring the clickable edition name.
  const date = shortReleaseDate(pub.editionReleaseDate);
  const bits = [];
  if (date) bits.push({ text: date });
  if (pub.rarity) bits.push({ text: pub.rarity });
  if (pub.artist) bits.push({ artist: pub.artist });
  bits.forEach((bit, i) => {
    if (i > 0) meta.appendChild(document.createTextNode(' · '));
    if (bit.artist) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'detail-pub-artist';
      btn.textContent = bit.artist;
      btn.title = t('searchArtist');
      btn.addEventListener('click', () => {
        closeModal();
        if (onSearchArtist) onSearchArtist(bit.artist);
      });
      meta.appendChild(btn);
    } else {
      meta.appendChild(document.createTextNode(bit.text));
    }
  });
  info.appendChild(meta);

  // Price on its own line below the meta, emphasised. Foil price marked " *".
  const price = formatPrice(pub.price);
  const foil = formatPrice(pub.foilPrice, true);
  if (price || foil) {
    const priceLine = document.createElement('div');
    priceLine.className = 'detail-pub-price';
    const bits = [];
    if (price) bits.push(price);
    if (foil) bits.push(foil);
    priceLine.textContent = bits.join(' · ');
    info.appendChild(priceLine);
  }

  row.appendChild(info);

  return row;
}

export function openDetails(card, opts = {}) {
  const { onOpenGallery, onSearchEdition, onSearchArtist, editions, artists, onClose } = opts;

  const panel = document.createElement('div');
  panel.className = 'detail';

  // Header
  const header = document.createElement('div');
  header.className = 'detail-header';
  const titleWrap = document.createElement('div');
  const h2 = document.createElement('h2');
  h2.textContent = cardTitle(card);
  titleWrap.appendChild(h2);
  header.appendChild(titleWrap);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn-close';
  close.textContent = t('close');
  close.addEventListener('click', closeModal);
  header.appendChild(close);
  panel.appendChild(header);

  const pubs = visiblePubs(card, editions);

  // Two-column body: card image on the left, info blocks on the right.
  const body = document.createElement('div');
  body.className = 'detail-body';

  // Left column: main card image — the selected artist's printing when an
  // Artist facet is active, else the first visible one. Click to enlarge.
  const face = facePub(card, editions, artists);
  const mainSrc = face ? (face.image || face.editionImage) : null;
  if (mainSrc && onOpenGallery) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'detail-main';
    btn.title = t('enlarge');
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = mainSrc;
    img.alt = card.title;
    btn.appendChild(img);
    btn.addEventListener('click', () => onOpenGallery(card, mainSrc));
    body.appendChild(btn);
  } else {
    // No card image available: let the info column take the full width.
    body.classList.add('detail-body-single');
  }

  // Right column: all the info blocks.
  const info = document.createElement('div');
  info.className = 'detail-info';

  // Quick facts — type on the left, casting cost on the right, echoing a real
  // card (type line at the left, mana cost at the top right).
  const facts = document.createElement('div');
  facts.className = 'detail-facts';

  if (card.type) facts.appendChild(fact(t('type'), card.type));

  const costFrag = renderCost(card.castingCost);
  if (costFrag.childNodes.length) {
    const cost = document.createElement('span');
    cost.className = 'casting-cost';
    cost.appendChild(costFrag);
    facts.appendChild(fact(t('castingCost'), cost));
  }

  // Loyalty (planeswalkers) / P-T (creatures) follow the type and cost.
  if (card.loyalty) facts.appendChild(fact('Loyalty', card.loyalty));
  if (card.power != null && card.toughness != null) {
    facts.appendChild(fact(t('powerToughness'), `${card.power} / ${card.toughness}`));
  }
  info.appendChild(facts);

  // Description
  if (card.description) {
    const desc = document.createElement('pre');
    desc.className = 'card-description';
    desc.appendChild(renderDescription(card.description));
    info.appendChild(section('', desc));
  }

  // Attributes
  if (card.formats && card.formats.length) {
    info.appendChild(section(t('formats'), textList(card.formats)));
  }
  if (card.land && card.land.length) {
    info.appendChild(section(t('editions'), inlineText(card.land)));
  }
  if (card.special && card.special.length) {
    info.appendChild(section('Special', textList(card.special)));
  }

  body.appendChild(info);
  panel.appendChild(body);

  // Printings — full width, below the two-column body.
  if (pubs.length) {
    const list = document.createElement('div');
    list.className = 'detail-pubs';
    for (const pub of pubs) {
      list.appendChild(pubRow(card, pub, { onOpenGallery, onSearchEdition, onSearchArtist }));
    }
    const wrap = document.createElement('div');
    wrap.appendChild(list);
    // Android parity: foil hint (CardView) when any publication has a foil price.
    if (pubs.some((p) => p.foilPrice > 0)) {
      const hint = document.createElement('div');
      hint.className = 'foil-hint';
      hint.textContent = t('foilHint');
      wrap.appendChild(hint);
    }
    panel.appendChild(section(t('editions'), wrap));
  }

  // Other editions: when a Set edition is selected, the Printings section is
  // filtered to it, so offer the card's remaining publications here in a
  // section collapsed by default. Each is rendered like a Printings row; the
  // summary count is the number of distinct other editions.
  if (editions && editions.size > 0) {
    const allPubs = card.publications || [];
    const otherPubs = allPubs.filter((p) => !editions.has(p.edition));
    const otherEditions = [...new Set(otherPubs.map((p) => p.edition))];
    if (otherPubs.length) {
      const det = document.createElement('details');
      det.className = 'detail-other';
      const sum = document.createElement('summary');
      sum.textContent = `${t('otherEditions')} (${otherEditions.length})`;
      det.appendChild(sum);
      const list = document.createElement('div');
      list.className = 'detail-other-list';
      for (const pub of otherPubs) {
        list.appendChild(pubRow(card, pub, { onOpenGallery, onSearchEdition, onSearchArtist }));
      }
      det.appendChild(list);
      // Android parity: foil hint when any other publication has a foil price.
      if (otherPubs.some((p) => p.foilPrice > 0)) {
        const hint = document.createElement('div');
        hint.className = 'foil-hint';
        hint.textContent = t('foilHint');
        det.appendChild(hint);
      }
      panel.appendChild(det);
    }
  }

  // Rulings
  if (card.ruling && card.ruling.length) {
    const list = document.createElement('div');
    list.className = 'detail-rulings';
    for (const r of card.ruling) {
      const item = document.createElement('div');
      item.className = 'detail-ruling';
      if (r.date) {
        const d = document.createElement('span');
        d.className = 'detail-ruling-date';
        d.textContent = r.date;
        item.appendChild(d);
      }
      const p = document.createElement('p');
      p.textContent = r.text;
      item.appendChild(p);
      list.appendChild(item);
    }
    panel.appendChild(section(t('rulings'), list));
  }

  openModal(panel, onClose || null);
}

function fact(label, valueNode) {
  const wrap = document.createElement('div');
  wrap.className = 'detail-fact';
  const l = document.createElement('span');
  l.className = 'detail-fact-label';
  l.textContent = label;
  wrap.appendChild(l);
  if (typeof valueNode === 'string') {
    const v = document.createElement('span');
    v.textContent = valueNode;
    wrap.appendChild(v);
  } else {
    wrap.appendChild(valueNode);
  }
  return wrap;
}
