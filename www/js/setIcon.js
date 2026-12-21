// Set symbol (the small icon shown next to edition names).
// Built from the std set code, trying rarities in the Android-parity priority
// order M > R > S > U > C: the first icon that exists wins, so a set displays
// its highest-rarity symbol. Sets without a std code (e.g. promotional
// Planechases) have no icon at all.
export function setSymbolImg(code) {
  if (!code) return null;
  const base = `https://raw.githubusercontent.com/mtg-search/pics/master/sets/${code}/`;
  const rarities = ['M', 'R', 'S', 'U', 'C'];
  const img = document.createElement('img');
  img.className = 'set-icon';
  img.loading = 'lazy';
  img.alt = '';
  let i = 0;
  img.src = base + rarities[i] + '.gif';
  img.addEventListener('error', () => {
    i += 1;
    if (i < rarities.length) img.src = base + rarities[i] + '.gif';
    else img.remove();
  });
  return img;
}
