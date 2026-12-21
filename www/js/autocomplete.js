// Search-input autocomplete backed by the ES completion suggester.

import { autocomplete } from './es.js';
import { t } from './i18n.js';

export function attachAutocomplete(input, onSelect, onSearch, onClear) {
  const list = document.createElement('div');
  list.className = 'autocomplete';
  list.hidden = true;

  // Position the dropdown relative to the input. Insert the holder first,
  // then move the input into it (the reverse order would try to nest the
  // holder inside itself and throw).
  const holder = document.createElement('div');
  holder.className = 'autocomplete-holder';
  input.parentNode.insertBefore(holder, input);
  holder.appendChild(input);
  holder.appendChild(list);

  // Clear (✕) button — shown only when the input has text.
  const clearX = document.createElement('button');
  clearX.type = 'button';
  clearX.className = 'clear-x';
  clearX.textContent = '✕';
  clearX.title = t('clear');
  clearX.setAttribute('aria-label', t('clear'));
  clearX.hidden = true;
  clearX.addEventListener('click', () => {
    input.value = '';
    updateClear();
    cancelPending();
    close();
    if (onClear) onClear();
  });
  holder.appendChild(clearX);

  function updateClear() {
    const has = !!input.value.trim();
    clearX.hidden = !has;
    holder.classList.toggle('has-text', has);
  }
  updateClear();

  let items = [];
  let active = -1;
  let timer = null;
  // Bumped whenever a search is committed, so a late autocomplete response
  // does not reopen the dropdown after the search.
  let gen = 0;

  function close() {
    list.hidden = true;
    list.textContent = '';
    items = [];
    active = -1;
  }

  // Cancel any pending debounce and invalidate in-flight suggestions, so the
  // dropdown never reappears after a search is committed.
  function cancelPending() {
    gen++;
    clearTimeout(timer);
    timer = null;
  }

  function render() {
    list.textContent = '';
    items.forEach((item, i) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'autocomplete-option' + (i === active ? ' active' : '');
      const title = document.createElement('span');
      title.className = 'autocomplete-title';
      title.textContent = item.title;
      option.appendChild(title);
      // Editions with a set code show the set symbol (Android parity). The
      // rarity fallback order mirrors SetImageGetter: M > R > S > U > C.
      if (item.kind === 'edition' && item.code) {
        const img = document.createElement('img');
        img.className = 'set-icon';
        img.loading = 'lazy';
        img.alt = '';
        const rarities = ['M', 'R', 'S', 'U', 'C'];
        let ri = 0;
        const base = `https://raw.githubusercontent.com/mtg-search/pics/master/sets/${item.code}/`;
        img.src = base + rarities[ri] + '.gif';
        img.addEventListener('error', () => {
          ri += 1;
          if (ri < rarities.length) img.src = base + rarities[ri] + '.gif';
          else img.remove();
        });
        option.insertBefore(img, title);
      }
      // Cards show their type line; editions are labelled; tokens stay plain.
      let meta = null;
      if (item.kind === 'card' && item.type) meta = item.type;
      else if (item.kind === 'edition') meta = t('acEdition');
      if (meta) {
        const span = document.createElement('span');
        span.className = 'autocomplete-type';
        span.textContent = meta;
        option.appendChild(span);
      }
      option.addEventListener('mousedown', (e) => {
        e.preventDefault();
        commit(item);
      });
      list.appendChild(option);
    });
    list.hidden = items.length === 0;
  }

  // Multi-word terms become a quoted phrase search (the Android app quotes them;
  // we use " for exact phrase matches) — including tokens/specials such as
  // "Power 9", not just card titles. The value drives both the input display and
  // the text search (passed to app.js onSelectSuggestion), so they never diverge.
  // An edition selection clears the input — applied as the Set facet, not text.
  function commit(item) {
    const value =
      item.kind === 'edition' ? '' :
      item.title.includes(' ') ? `"${item.title}"` : item.title;
    input.value = value;
    updateClear();
    cancelPending();
    close();
    onSelect(item, value);
  }

  async function fetchSuggestions() {
    const q = input.value.trim();
    if (q.length < 2) {
      close();
      return;
    }
    const myGen = gen;
    try {
      const results = await autocomplete(q);
      // Ignore stale responses: the input changed meanwhile, or a search was
      // committed meanwhile (gen bumped) — the dropdown must stay closed.
      if (myGen !== gen || input.value.trim() !== q) return;
      items = results;
      // No item is pre-highlighted: Enter must search the typed text, not the
      // first suggestion. Arrow keys highlight an item before committing it.
      active = -1;
      render();
    } catch {
      close();
    }
  }

  input.addEventListener('input', () => {
    updateClear();
    clearTimeout(timer);
    timer = setTimeout(fetchSuggestions, 150);
  });

  input.addEventListener('keydown', (e) => {
    if (list.hidden) {
      if (e.key === 'Enter') {
        // Search the typed text; cancel pending autocomplete so the dropdown
        // does not reappear after the search.
        cancelPending();
        onSearch(input.value);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      active = Math.min(active + 1, items.length - 1);
      render();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = Math.max(active - 1, 0);
      render();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0 && items[active]) commit(items[active]);
      else {
        // Searching the typed text: close the dropdown and cancel pending
        // autocomplete so it does not reappear after the search.
        cancelPending();
        close();
        onSearch(input.value);
      }
    } else if (e.key === 'Escape') {
      close();
    }
  });

  input.addEventListener('blur', () => {
    // A blur (e.g. clicking the Search button) commits a search: cancel
    // pending autocomplete so the dropdown does not reappear. Delay the close
    // so a mousedown on an option still registers.
    cancelPending();
    setTimeout(close, 120);
  });

  return holder;
}
