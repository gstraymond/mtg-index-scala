// Mana symbol rendering for casting costs and card descriptions.
import { MANA_SYMBOLS } from './config.js';

function symbolImg(token) {
  const img = document.createElement('img');
  img.className = 'mtg-icon';
  img.alt = token;
  img.title = token;
  img.src = `img/hd/${token}.jpeg`;
  img.width = 16;
  return img;
}

// castingCost is space-separated tokens, e.g. "U U", "5 B B", "2/W U".
export function renderCost(castingCost) {
  const frag = document.createDocumentFragment();
  if (!castingCost) return frag;
  const cleaned = String(castingCost).replace(/[{}\/]/g, '');
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  tokens.forEach((token, i) => {
    if (MANA_SYMBOLS.has(token)) {
      frag.appendChild(symbolImg(token));
    } else {
      if (i > 0) frag.appendChild(document.createTextNode(' '));
      frag.appendChild(document.createTextNode(token));
    }
  });
  return frag;
}

// description uses {TOKEN} syntax, including {(w/u)}-style guild/life forms.
export function renderDescription(description) {
  const frag = document.createDocumentFragment();
  if (!description) return frag;
  const re = /\{([^}]+)\}/g;
  let last = 0;
  let m;
  while ((m = re.exec(description)) !== null) {
    if (m.index > last) {
      frag.appendChild(document.createTextNode(description.slice(last, m.index)));
    }
    const token = normalizeSymbol(m[1]);
    if (MANA_SYMBOLS.has(token)) {
      frag.appendChild(symbolImg(token));
    } else {
      frag.appendChild(document.createTextNode(m[0]));
    }
    last = re.lastIndex;
  }
  if (last < description.length) {
    frag.appendChild(document.createTextNode(description.slice(last)));
  }
  return frag;
}

function normalizeSymbol(inner) {
  // (w/u) or (w/p) -> guild/phyrexian token, uppercased.
  const slash = inner.match(/^\(?([A-Za-z])\/([A-Za-z])\)?$/);
  if (slash) return (slash[1] + slash[2]).toUpperCase();
  return inner.toUpperCase();
}
