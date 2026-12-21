// Card detail dialog.
import { t } from './i18n.js';
import { openModal, closeModal } from './modal.js';
import { renderCost, renderDescription } from './mana.js';
import { formatPrice } from './results.js';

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

export function openDetails(card, opts = {}) {
  const { onOpenGallery } = opts;

  const panel = document.createElement('div');
  panel.className = 'detail';

  // Header
  const header = document.createElement('div');
  header.className = 'detail-header';
  const titleWrap = document.createElement('div');
  const h2 = document.createElement('h2');
  h2.textContent = card.title;
  titleWrap.appendChild(h2);
  if (card.frenchTitle) {
    const fr = document.createElement('div');
    fr.className = 'detail-french';
    fr.textContent = card.frenchTitle;
    titleWrap.appendChild(fr);
  }
  header.appendChild(titleWrap);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn-close';
  close.textContent = t('close');
  close.addEventListener('click', closeModal);
  header.appendChild(close);
  panel.appendChild(header);

  // Main card image — click to view it enlarged in the lightbox.
  const pubs = card.publications || [];
  const mainSrc = pubs.map((p) => p.image || p.editionImage).find(Boolean);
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
    panel.appendChild(btn);
  }

  // Quick facts
  const facts = document.createElement('div');
  facts.className = 'detail-facts';

  const cost = document.createElement('span');
  cost.className = 'casting-cost';
  cost.appendChild(renderCost(card.castingCost));
  facts.appendChild(fact(t('castingCost'), cost));

  if (card.type) facts.appendChild(fact(t('type'), card.type));
  if (card.power != null && card.toughness != null) {
    facts.appendChild(fact(t('powerToughness'), `${card.power} / ${card.toughness}`));
  }
  if (card.convertedManaCost != null) {
    facts.appendChild(fact('CMC', String(card.convertedManaCost)));
  }
  if (card.colors && card.colors.length) {
    facts.appendChild(fact(t('colors'), inlineText(card.colors)));
  }
  if (card.rarities && card.rarities.length) {
    facts.appendChild(fact(t('rarity'), inlineText(card.rarities)));
  }
  panel.appendChild(facts);

  // Description
  if (card.description) {
    const desc = document.createElement('pre');
    desc.className = 'card-description';
    desc.appendChild(renderDescription(card.description));
    panel.appendChild(section('', desc));
  }

  // Attributes
  if (card.artists && card.artists.length) {
    panel.appendChild(section(t('artist'), inlineText(card.artists)));
  }
  if (card.formats && card.formats.length) {
    panel.appendChild(section(t('formats'), inlineText(card.formats)));
  }
  if (card.abilities && card.abilities.length) {
    panel.appendChild(section(t('abilities'), inlineText(card.abilities)));
  }
  if (card.land && card.land.length) {
    panel.appendChild(section(t('editions'), inlineText(card.land)));
  }
  if (card.special && card.special.length) {
    panel.appendChild(section('Special', inlineText(card.special)));
  }
  if (card.layout) panel.appendChild(fact('Layout', card.layout));
  if (card.side) panel.appendChild(fact('Side', card.side));
  if (card.loyalty) panel.appendChild(fact('Loyalty', card.loyalty));

  // Printings
  if (pubs.length) {
    const list = document.createElement('div');
    list.className = 'detail-pubs';
    for (const pub of pubs) {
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
      const name = document.createElement('span');
      name.className = 'detail-pub-edition';
      name.textContent = pub.edition;
      info.appendChild(name);
      const meta = document.createElement('span');
      meta.className = 'detail-pub-meta';
      const parts = [];
      if (pub.rarity) parts.push(pub.rarity);
      if (pub.collectorNumber) parts.push(`#${pub.collectorNumber}`);
      const price = formatPrice(pub.price);
      if (price) parts.push(price);
      meta.textContent = parts.join(' · ');
      info.appendChild(meta);
      row.appendChild(info);

      list.appendChild(row);
    }
    panel.appendChild(section(t('editions'), list));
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

  openModal(panel);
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
