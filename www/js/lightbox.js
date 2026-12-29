// Image lightbox / gallery.
//
// Two modes share the same overlay:
//  - openGallery(card, focusSrc, editions, artists): a single card — prev/next
//    cycles that card's printings. Used from the details dialog.
//  - openGallerySlideshow(cards, focusCard, focusSrc, editions, artists): the
//    whole results gallery, card-to-card — one slideshow step per card showing
//    that card's grid "face" image; prev/next jumps from card to card. Used from
//    the results-grid loupe.

import { facePub } from './results.js';

let overlay = null;
let entries = []; // slideshow sequence: { src, card }
let index = 0;

// The pics repo usually stores 672×936 images, but a few printings are only
// 223×310. When shown enlarged in the lightbox, zoom the small ones ×2.
const SMALL_WIDTH = 400;

function applyZoom(img) {
  const small = img.naturalWidth > 0 && img.naturalWidth < SMALL_WIDTH;
  img.classList.toggle('zoomed', small);
  if (small) {
    img.style.width = `${img.naturalWidth * 2}px`;
    img.style.height = `${img.naturalHeight * 2}px`;
  } else {
    img.style.width = '';
    img.style.height = '';
  }
}

function render() {
  const imgWrap = overlay.querySelector('.lightbox-img');
  const counter = overlay.querySelector('.lightbox-count');
  const title = overlay.querySelector('.lightbox-title');
  const img = imgWrap.querySelector('img');
  if (!entries.length) return;
  const entry = entries[index];
  img.classList.remove('zoomed');
  img.style.width = '';
  img.style.height = '';
  img.src = entry.src;
  img.alt = entry.card.title;
  title.textContent = entry.card.title;
  counter.textContent = `${index + 1} / ${entries.length}`;
  overlay.querySelector('.lightbox-prev').disabled = index <= 0;
  overlay.querySelector('.lightbox-next').disabled = index >= entries.length - 1;
}

function move(delta) {
  const next = index + delta;
  if (next < 0 || next >= entries.length) return;
  index = next;
  render();
}

function onKey(e) {
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') move(-1);
  else if (e.key === 'ArrowRight') move(1);
}

// Ordered, deduplicated image list for one card (details dialog): selected
// editions first, artist-filtered, deduplicated.
function cardImages(card, editions, artists) {
  let pubs = card.publications || [];
  if (artists && artists.size > 0) pubs = pubs.filter((p) => artists.has(p.artist));
  const hasEditions = editions && editions.size > 0;
  const ordered = hasEditions
    ? pubs.filter((p) => editions.has(p.edition))
        .concat(pubs.filter((p) => !editions.has(p.edition)))
    : pubs;
  const seen = new Set();
  const srcs = [];
  for (const pub of ordered) {
    const s = pub.image || pub.editionImage;
    if (s && !seen.has(s)) {
      srcs.push(s);
      seen.add(s);
    }
  }
  return srcs.map((src) => ({ src, card }));
}

// Where to open: the exact clicked image when present, else the first image of
// the clicked card, else the first image overall.
function focusIndex(focusCard, focusSrc) {
  if (focusCard) {
    const first = entries.findIndex((e) => e.card === focusCard);
    if (first >= 0) {
      const exact = entries.findIndex((e) => e.card === focusCard && e.src === focusSrc);
      return exact >= 0 ? exact : first;
    }
  }
  if (focusSrc) {
    const exact = entries.findIndex((e) => e.src === focusSrc);
    if (exact >= 0) return exact;
  }
  return 0;
}

// Build the overlay and open on the focused image.
function mount(list, focusCard, focusSrc) {
  closeLightbox();
  if (!list.length) return;
  entries = list;

  overlay = document.createElement('div');
  overlay.className = 'lightbox-overlay';

  const bar = document.createElement('div');
  bar.className = 'lightbox-bar';
  const title = document.createElement('span');
  title.className = 'lightbox-title';
  bar.appendChild(title);

  const counter = document.createElement('span');
  counter.className = 'lightbox-count';
  bar.appendChild(counter);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn-close';
  close.textContent = '×';
  close.addEventListener('click', closeLightbox);
  bar.appendChild(close);
  overlay.appendChild(bar);

  const imgWrap = document.createElement('div');
  imgWrap.className = 'lightbox-img';
  const img = document.createElement('img');
  img.addEventListener('load', () => applyZoom(img));
  imgWrap.appendChild(img);
  overlay.appendChild(imgWrap);

  const nav = document.createElement('div');
  nav.className = 'lightbox-nav';
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'lightbox-prev';
  prev.textContent = '‹';
  prev.addEventListener('click', () => move(-1));
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'lightbox-next';
  next.textContent = '›';
  next.addEventListener('click', () => move(1));
  nav.appendChild(prev);
  nav.appendChild(next);
  overlay.appendChild(nav);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeLightbox();
  });

  document.addEventListener('keydown', onKey);
  document.body.appendChild(overlay);
  document.body.classList.add('modal-open');

  index = focusIndex(focusCard, focusSrc);
  render();
}

// Single card (details dialog): prev/next cycles this card's printings.
export function openGallery(card, focusSrc = null, editions = null, artists = null) {
  mount(cardImages(card, editions, artists), card, focusSrc);
}

// Whole gallery (results grid), card-to-card: one slideshow step per card,
// showing that card's grid face image. prev/next jumps from card to card.
export function openGallerySlideshow(cards, focusCard, focusSrc, editions, artists) {
  const list = [];
  for (const card of cards) {
    const face = facePub(card, editions, artists);
    const s = face ? (face.image || face.editionImage) : null;
    if (s) list.push({ src: s, card });
  }
  mount(list, focusCard, focusSrc);
}

export function closeLightbox() {
  if (!overlay) return;
  document.removeEventListener('keydown', onKey);
  overlay.remove();
  overlay = null;
  entries = [];
  document.body.classList.remove('modal-open');
}