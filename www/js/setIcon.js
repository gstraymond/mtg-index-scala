// Set symbol (the small icon shown next to edition names).
// Built from the std set code. When a publication rarity code is supplied, its
// icon is tried first so the symbol matches that printing's actual rarity; if
// that file is missing (or no rarity is given) the Android-parity priority
// order M > R > S > U > C is used, so a set falls back to its highest-rarity
// symbol. Sets without a std code (e.g. promotional Planechases) have no icon.
export function setSymbolImg(code, rarityCode) {
  if (!code) return null;
  const base = `https://raw.githubusercontent.com/mtg-search/pics/master/sets/${code}/`;
  const chain = ['M', 'R', 'S', 'U', 'C'];
  // Rarity-specific icon first, then the rest of the priority chain.
  const candidates = rarityCode
    ? [rarityCode, ...chain.filter((r) => r !== rarityCode)]
    : chain;
  const img = document.createElement('img');
  img.className = 'set-icon';
  img.loading = 'lazy';
  img.alt = '';
  let i = 0;
  img.src = base + candidates[i] + '.gif';
  img.addEventListener('error', () => {
    i += 1;
    if (i < candidates.length) img.src = base + candidates[i] + '.gif';
    else img.remove();
  });
  return img;
}