// Image lightbox / gallery for a card's printings.

let overlay = null;
let images = [];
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
  const img = imgWrap.querySelector('img');
  if (!images.length) return;
  img.classList.remove('zoomed');
  img.style.width = '';
  img.style.height = '';
  img.src = images[index];
  counter.textContent = `${index + 1} / ${images.length}`;
  overlay.querySelector('.lightbox-prev').disabled = index <= 0;
  overlay.querySelector('.lightbox-next').disabled = index >= images.length - 1;
}

function move(delta) {
  const next = index + delta;
  if (next < 0 || next >= images.length) return;
  index = next;
  render();
}

function onKey(e) {
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') move(-1);
  else if (e.key === 'ArrowRight') move(1);
}

export function openGallery(card, focusSrc = null, editions = null, artists = null) {
  closeLightbox();
  // Every printing of the card, ordered like the details dialog: the selected
  // edition(s)' printings first, then the remaining editions. So a click on any
  // thumbnail — the main image, a printing, or an "other edition" — opens on
  // that image near the front, and prev/next spans all editions.
  // When an artist facet is selected, only that artist's printings are shown.
  let pubs = card.publications || [];
  if (artists && artists.size > 0) pubs = pubs.filter((p) => artists.has(p.artist));
  const hasEditions = editions && editions.size > 0;
  const ordered = hasEditions
    ? pubs.filter((p) => editions.has(p.edition))
        .concat(pubs.filter((p) => !editions.has(p.edition)))
    : pubs;
  const seen = new Set();
  images = [];
  for (const pub of ordered) {
    const src = pub.image || pub.editionImage;
    if (src && !seen.has(src)) {
      seen.add(src);
      images.push(src);
    }
  }
  if (!images.length) return;
  // Open on the printing the user clicked, when it is part of the gallery.
  const focus = focusSrc ? images.indexOf(focusSrc) : -1;
  index = focus >= 0 ? focus : 0;

  overlay = document.createElement('div');
  overlay.className = 'lightbox-overlay';

  const bar = document.createElement('div');
  bar.className = 'lightbox-bar';
  const title = document.createElement('span');
  title.className = 'lightbox-title';
  title.textContent = card.title;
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
  render();
}

export function closeLightbox() {
  if (!overlay) return;
  document.removeEventListener('keydown', onKey);
  overlay.remove();
  overlay = null;
  images = [];
  document.body.classList.remove('modal-open');
}
