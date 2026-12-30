// App orchestrator: owns state, wires the UI, runs searches.
import { FACETS, PAGE_SIZE, FACET_SIZE } from './config.js';
import { setLang, getLang, t, formatCount, facetLabel } from './i18n.js';
import { searchCards, startSearch, fetchCardById } from './es.js';
import { renderFacets, collapseFacets } from './facets.js';
import { renderResults } from './results.js';
import { setSymbolImg } from './setIcon.js';
import { openDetails } from './detail.js';
import { closeModal, isModalOpen } from './modal.js';
import { openGallery, openGallerySlideshow } from './lightbox.js';
import { attachAutocomplete } from './autocomplete.js';
import { buildQuery, parseQuery } from './urlstate.js';

const state = {
  text: '',
  filters: new Map(), // field -> Set<value>
  cards: [],          // accumulated hits; infinite scroll appends batches
  total: 0,
  loading: false,
  lang: 'en',
  theme: 'light',
  card: null, // _id of the card whose detail dialog is open (URL-shareable)
  facetSizes: new Map(),
};
for (const f of FACETS) state.facetSizes.set(f.field, FACET_SIZE);
const FACET_BY_FIELD = new Map(FACETS.map((f) => [f.field, f]));

const els = {};
let lastData = null;
let gen = 0; // bumped on every reset; stale loadMore responses are discarded
let scrollObserver = null; // infinite-scroll sentinel observer, kept at module scope so
                           // loadMore can re-arm it after appending a batch

// Re-arm the sentinel observer. IntersectionObserver only fires on an intersection
// state *change*; when appended content is shorter than the viewport the sentinel
// stays inside it and the observer never re-fires, stalling infinite scroll (and
// doing so depends on viewport height). Unobserve+observe forces a fresh check so
// a still-visible sentinel reliably triggers the next batch.
function recheckSentinel() {
  if (!scrollObserver) return;
  scrollObserver.unobserve(els.loadMore);
  scrollObserver.observe(els.loadMore);
}

// Thin indeterminate progress bar under the header. Fixed-position, so
// toggling it never shifts the layout (no viewport jump while loading).
function showProgress() {
  els.progress.hidden = false;
}

function hideProgress() {
  els.progress.hidden = true;
}

// Defaults that decide what belongs in the URL: lang from the browser, theme
// from the OS. lang/theme are only written to the URL when they differ.
const DEFAULT_LANG = (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
function osTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function storedTheme() {
  return localStorage.getItem('theme') || osTheme();
}

function $(id) {
  return document.getElementById(id);
}

async function init() {
  // Restore the shareable state from the URL (text, filters, lang, theme).
  const parsed = parseQuery(location.search);
  state.text = parsed.text;
  state.filters = parsed.filters;
  state.card = parsed.card || null;
  state.lang = parsed.lang || DEFAULT_LANG;
  applyLanguage(state.lang);

  els.title = $('site-title');
  els.tagline = $('site-tagline');
  els.input = $('search-input');
  els.searchBtn = $('search-btn');
  els.facetsToggle = $('facets-toggle');
  els.langBtn = $('lang-btn');
  els.themeBtn = $('theme-btn');
  els.filterBar = $('filter-bar');
  els.facets = $('facets');
  els.results = $('results');
  els.status = $('status');
  els.disclaimer = $('disclaimer');
  els.loadMore = $('load-more');
  els.progress = $('progress');

  // Theme: a URL param wins; otherwise the saved choice / OS (head script).
  if (parsed.theme) {
    state.theme = parsed.theme;
    document.documentElement.dataset.theme = parsed.theme;
  } else {
    state.theme = document.documentElement.dataset.theme;
  }

  // Reflect the restored text search in the input box.
  els.input.value = state.text;

  applyChromeText();
  attachAutocomplete(els.input, onSelectSuggestion, commitText, () => {
    state.text = '';
    pushUrl();
    search();
  });

  els.searchBtn.addEventListener('click', () => commitText(els.input.value));
  els.facetsToggle.addEventListener('click', () => {
    document.body.classList.toggle('facets-open');
  });
  // Close the mobile facets drawer when clicking outside of it.
  document.addEventListener('click', (e) => {
    if (
      document.body.classList.contains('facets-open') &&
      !els.facets.contains(e.target) &&
      e.target !== els.facetsToggle
    ) {
      document.body.classList.remove('facets-open');
    }
  });

  els.langBtn.addEventListener('click', toggleLang);
  els.themeBtn.addEventListener('click', toggleTheme);
  initTheme();

  // Back/forward navigation restores a previous URL state. The current entry's
  // lang/theme are stashed in the history state object so they survive even when
  // omitted from the query string (non-default-only), giving a precise restore.
  history.replaceState({ lang: state.lang, theme: state.theme }, '', location.pathname + location.search);
  window.addEventListener('popstate', (e) => applyUrlState(e.state));

  // Infinite scroll: load the next batch when the bottom sentinel enters the viewport.
  scrollObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) loadMore();
  }, { rootMargin: '300px' });
  scrollObserver.observe(els.loadMore);

  await search();
  await syncDetailModal();
}

function applyChromeText() {
  els.title.textContent = t('siteTitle');
  els.tagline.innerHTML = t('tagline');
  els.input.placeholder = t('searchPlaceholder');
  els.searchBtn.title = t('search');
  els.searchBtn.setAttribute('aria-label', t('search'));
  // Language toggle: both language codes stay visible, the active one highlighted.
  els.langBtn.title = t('language');
  els.langBtn.setAttribute('aria-label', t('language'));
  els.themeBtn.title = t('theme');
  els.themeBtn.setAttribute('aria-label', t('theme'));
  for (const code of els.langBtn.querySelectorAll('.lang-code')) {
    code.classList.toggle('active', code.dataset.lang === state.lang);
  }
  els.disclaimer.textContent = t('disclaimer');
}

// Apply the current language: i18n strings plus the <html lang> attribute, so
// the document language follows the UI (EN / FR).
function applyLanguage(lang) {
  setLang(lang);
  document.documentElement.lang = lang;
}

function toggleLang() {
  state.lang = state.lang === 'fr' ? 'en' : 'fr';
  applyLanguage(state.lang);
  applyChromeText();
  pushUrl();
  if (lastData) renderFacetsAndResults();
  renderFilterBar();
}

// Theme toggle: flip data-theme, persist the manual choice, sync the icons,
// and reflect the choice in the URL.
function toggleTheme() {
  const next = state.theme === 'dark' ? 'light' : 'dark';
  state.theme = next;
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  applyThemeUI(next);
  pushUrl();
}

// data-theme is already set by the inline head script (saved choice, else OS).
// Here we sync the toggle icons and follow OS changes while there is no manual choice.
function initTheme() {
  applyThemeUI(document.documentElement.dataset.theme);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) {
      document.documentElement.dataset.theme = e.matches ? 'dark' : 'light';
      applyThemeUI(document.documentElement.dataset.theme);
    }
  });
}

function applyThemeUI(theme) {
  for (const icon of els.themeBtn.querySelectorAll('.theme-icon')) {
    icon.classList.toggle('active', icon.dataset.theme === theme);
  }
}

// Reflect the current state in the URL (shareable). pushState so the back
// button walks previous searches/filters. Skipped when the URL is unchanged.
function pushUrl() {
  const query = buildQuery({
    text: state.text,
    filters: state.filters,
    lang: state.lang,
    theme: state.theme,
    card: state.card,
    defaultLang: DEFAULT_LANG,
    defaultTheme: osTheme(),
  });
  const href = location.pathname + query;
  if (href === location.pathname + location.search) return;
  history.pushState({ lang: state.lang, theme: state.theme }, '', href);
}

// Restore state from the current URL (back/forward navigation). lang/theme come
// from the history state object (precise); text/filters from the query string.
async function applyUrlState(historyState) {
  const parsed = parseQuery(location.search);
  state.text = parsed.text;
  state.filters = parsed.filters;
  state.card = parsed.card || null;
  state.lang = (historyState && historyState.lang) || parsed.lang || DEFAULT_LANG;
  state.theme = (historyState && historyState.theme) || parsed.theme || storedTheme();
  els.input.value = state.text;
  applyLanguage(state.lang);
  document.documentElement.dataset.theme = state.theme;
  applyChromeText();
  applyThemeUI(state.theme);
  await search();
  await syncDetailModal();
}

function commitText(value) {
  // Drop focus so the mobile virtual keyboard closes on submit.
  els.input.blur();
  // A plain text search starts fresh: the facet filters are dropped and the
  // groups folded closed, so the text is searched on its own.
  state.filters.clear();
  collapseFacets(FACETS);
  state.text = value;
  pushUrl();
  search();
}

// Autocomplete suggestion selection: a fresh selection resets existing facets
// first (otherwise they accumulate with the suggestion and give incoherent
// results). The search text arrives pre-quoted from autocomplete.js commit():
// multi-word terms become a phrase ("Power 9" hits the Power Nine, while bare
// Power 9 — Power AND 9 — surfaces unrelated cards), an edition/artist clears it
// and applies the Set/Artist facet, a card also adds its type words to the Type facet,
// tokens/plain text stay a text search.
async function onSelectSuggestion(item, textValue) {
  // Drop focus so the mobile virtual keyboard closes on submit.
  els.input.blur();
  state.filters.clear();
  if (item.kind === 'edition') {
    state.filters.set('editions.exact', new Set([item.title]));
    state.text = '';
  } else if (item.kind === 'artist') {
    state.filters.set('artists.exact', new Set([item.title]));
    state.text = '';
  } else if (item.kind === 'card') {
    state.text = textValue;
    const words = typeWords(item.type);
    if (words.length) state.filters.set('type', new Set(words));
  } else {
    state.text = textValue;
  }
  // Selecting a card auto-opens its detail dialog; any other kind closes it.
  state.card = item.kind === 'card' && item.id ? item.id : null;
  pushUrl();
  await search();
  await syncDetailModal();
}

// Type-line words as facet values. The `type` field is analysed, so its facet
// buckets are single lowercased words ("Creature — Spirit" -> creature, spirit).
function typeWords(typeLine) {
  if (!typeLine) return [];
  return typeLine
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z]/g, ''))
    .filter(Boolean);
}

// Currently selected editions (Set facet values), shared by results/details/gallery.
function selectedEditions() {
  return state.filters.get('editions.exact') || null;
}

// Currently selected artists (Artist facet values), shared by the gallery.
function selectedArtists() {
  return state.filters.get('artists.exact') || null;
}

// Details dialog: single-card lightbox (prev/next cycles this card's printings).
function handleOpenGallery(card, focusSrc) {
  openGallery(card, focusSrc, selectedEditions(), selectedArtists());
}

// Results grid: gallery slideshow across every loaded card, opening on the
// clicked card's grid face image.
function handleOpenGallerySlideshow(card, focusSrc) {
  const cards = state.cards.map((hit) => hit._source);
  openGallerySlideshow(cards, card, focusSrc, selectedEditions(), selectedArtists());
}

function handleOpenDetails(card, id) {
  state.card = id || null;
  pushUrl();
  showDetails(card);
}

// Open the detail dialog, wiring the close handler so the URL drops the card.
function showDetails(card) {
  openDetails(card, {
    onOpenGallery: handleOpenGallery,
    onSearchEdition: handleSearchEdition,
    onSearchArtist: handleSearchArtist,
    editions: selectedEditions(),
    artists: selectedArtists(),
    onClose: handleDetailClose,
  });
}

// Detail dialog closed: drop the card from the URL (shareable state).
function handleDetailClose() {
  if (state.card) {
    state.card = null;
    pushUrl();
  }
}

// Fallback: fetch a card by its ES _id when it is not among the loaded results.
async function openCardFromUrl(id) {
  try {
    const data = await fetchCardById(id);
    const hit = data.hits.hits[0];
    if (hit) showDetails(hit._source);
  } catch { /* unresolvable id: leave the page as-is */ }
}

// Align the detail dialog with the URL after a navigation (back/forward) or on
// load. The card is read from the already-loaded results when it is among them;
// otherwise it is fetched by id — a request is made only when the card is not in
// memory, so a bare ?card= opens via fetch too.
async function syncDetailModal() {
  if (!state.card) {
    if (isModalOpen()) closeModal();
    return;
  }
  if (isModalOpen()) return;
  const hit = state.cards.find((h) => h._id === state.card);
  if (hit) {
    showDetails(hit._source);
    return;
  }
  await openCardFromUrl(state.card);
}

// Edition name clicked in the detail dialog: search the complete edition.
// Mirrors the autocomplete edition selection (onSelectSuggestion): text and
// facets are dropped so the result is exactly that edition's cards. The
// dialog is already closed by detail.js before this runs.
function handleSearchEdition(edition) {
  state.filters.clear();
  state.filters.set('editions.exact', new Set([edition]));
  state.text = '';
  els.input.value = '';
  pushUrl();
  search();
}

// Artist name clicked in the detail dialog: search that artist's printings.
// Mirrors handleSearchEdition (and the Artist facet): text and facets are
// dropped so the result is exactly the artist's cards. The dialog is already
// closed by detail.js before this runs.
function handleSearchArtist(artist) {
  state.filters.clear();
  state.filters.set('artists.exact', new Set([artist]));
  state.text = '';
  els.input.value = '';
  pushUrl();
  search();
}

function toggleFilter(field, value) {
  let set = state.filters.get(field);
  if (!set) {
    set = new Set();
    state.filters.set(field, set);
  }
  if (set.has(value)) set.delete(value);
  else set.add(value);
  if (set.size === 0) state.filters.delete(field);
  pushUrl();
  search();
}

function expandFacet(field) {
  const current = state.facetSizes.get(field) || FACET_SIZE;
  state.facetSizes.set(field, current + 25);
  search();
}

function clearFilters() {
  state.filters.clear();
  // Clearing the filters also folds the groups back closed.
  collapseFacets(FACETS);
  pushUrl();
  search();
}

// Reset: fetch the first batch from scratch.
async function search() {
  gen++;
  const myGen = gen;
  // A fresh search shows results from the top: reset any stale scroll position.
  window.scrollTo(0, 0);
  els.status.textContent = '';
  els.status.className = 'status';
  showProgress();
  try {
    if (isStartSearch()) {
      // Default screen (no text, no filters): Android parity — no cards, just a
      // suggestion banner for the newest edition plus a Browse button.
      const data = await startSearch(state.facetSizes);
      lastData = data;
      state.cards = [];
      state.total = data.hits.total.value;
      els.loadMore.textContent = '';
      renderFacets(els.facets, {
        aggregations: data.aggregations || {},
        filters: state.filters,
        facetDefs: FACETS,
        sizes: state.facetSizes,
        onToggle: toggleFilter,
        onMore: expandFacet,
      });
      renderLatestEdition(data);
      renderFilterBar();
      return;
    }
    const data = await searchCards({
      text: state.text,
      filters: state.filters,
      from: 0,
      size: PAGE_SIZE,
      facetSizes: state.facetSizes,
    });
    lastData = data;
    state.cards = data.hits.hits;
    state.total = data.hits.total.value;
    renderFacetsAndResults();
    renderFilterBar();
    recheckSentinel(); // sentinel may already sit inside the viewport on tall screens
  } catch (e) {
    els.status.textContent = `${t('error')} (${e.message})`;
    els.status.className = 'status error';
  } finally {
    if (myGen === gen) hideProgress(); // a newer search owns the bar now
  }
}

// The start screen: empty text and no filters (Android parity: query "*", no
// facets). On this screen the app shows no cards — only the newest-edition
// suggestion (see renderLatestEdition).
function isStartSearch() {
  return !state.text.trim() && state.filters.size === 0;
}

// Newest *released* publication across the start search's fetched hits. Only
// publications whose release date is already past (<= now) are considered, so a
// future-dated printing (e.g. MagicFest 2027, 2027-01-01) is never featured as
// the "newest" edition. Returned as the publication object so the banner can
// show its edition, release date and set symbol.
function newestPublication(data) {
  const now = Date.now();
  let pub = null;
  let maxDate = 0;
  for (const hit of data.hits.hits) {
    const pubs = (hit && hit._source && hit._source.publications) || [];
    for (const p of pubs) {
      const d = p.editionReleaseDate || 0;
      if (d <= now && d > maxDate) {
        maxDate = d;
        pub = p;
      }
    }
  }
  return pub;
}

// Release date as a full date: "November 13, 2026" / "13 novembre 2026".
function releaseDate(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString(getLang() === 'fr' ? 'fr' : 'en', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Default-screen banner (Android parity, search_last_extension + snackbar_show,
// enriched): set symbol + clickable edition name, a muted meta line (newest set
// · release date · total cards). Clicking the edition runs the search with the
// Set facet = newest edition. No cards are listed on this screen.
function renderLatestEdition(data) {
  els.results.textContent = '';
  const pub = newestPublication(data);
  if (!pub || !pub.edition) return; // nothing derivable; leave the results area empty

  const banner = document.createElement('div');
  banner.className = 'latest-banner';

  const head = document.createElement('div');
  head.className = 'latest-head';
  const icon = setSymbolImg(pub.stdEditionCode);
  if (icon) head.appendChild(icon);
  // Edition name is clickable: it applies the Set facet via the same handler as
  // the detail-dialog edition link (handleSearchEdition), so the default banner
  // and the detail dialog behave coherently.
  const edition = document.createElement('button');
  edition.type = 'button';
  edition.className = 'latest-edition';
  edition.textContent = pub.edition;
  edition.title = t('searchEdition');
  edition.addEventListener('click', () => {
    els.input.blur(); // close the virtual keyboard on mobile
    handleSearchEdition(pub.edition);
  });
  head.appendChild(edition);
  banner.appendChild(head);

  const metaParts = [t('newestSet')];
  const date = releaseDate(pub.editionReleaseDate);
  if (date) metaParts.push(date);
  const meta = document.createElement('div');
  meta.className = 'latest-meta';
  meta.textContent = metaParts.join(' · ');
  banner.appendChild(meta);

  els.results.appendChild(banner);
}

// Append the next batch when scrolled to the bottom (infinite scroll, app parity:
// from = number of cards already loaded, facets are not re-rendered on append).
async function loadMore() {
  if (isStartSearch()) return; // the default screen shows no cards to page through
  if (state.loading || state.cards.length >= state.total) return;
  const myGen = gen;
  state.loading = true;
  showProgress();
  try {
    const data = await searchCards({
      text: state.text,
      filters: state.filters,
      from: state.cards.length,
      size: PAGE_SIZE,
      facetSizes: state.facetSizes,
    });
    if (myGen !== gen) return; // a new search superseded this batch; discard it
    const hits = data.hits.hits;
    state.cards = state.cards.concat(hits);
    state.total = data.hits.total.value;
    renderResults(els.results, hits, {
      onOpenGallery: handleOpenGallerySlideshow,
      onOpenDetails: handleOpenDetails,
      append: true,
      editions: selectedEditions(),
      artists: selectedArtists(),
    });
  } catch (e) {
    if (myGen === gen) els.loadMore.textContent = `${t('error')} (${e.message})`;
  } finally {
    state.loading = false;
    if (myGen !== gen) {
      els.loadMore.textContent = ''; // superseded by a new search
    } else {
      hideProgress();
      recheckSentinel(); // sentinel may still be in view after appending
    }
  }
}

function renderFacetsAndResults() {
  const aggregations = lastData.aggregations || {};
  renderFacets(els.facets, {
    aggregations,
    filters: state.filters,
    facetDefs: FACETS,
    sizes: state.facetSizes,
    onToggle: toggleFilter,
    onMore: expandFacet,
  });
  if (isStartSearch()) {
    // Default screen: keep the newest-edition banner (re-rendered in the new
    // language); the total count is rendered by renderFilterBar.
    renderLatestEdition(lastData);
  } else {
    renderResults(els.results, state.cards, {
      onOpenGallery: handleOpenGallerySlideshow,
      onOpenDetails: handleOpenDetails,
      editions: selectedEditions(),
      artists: selectedArtists(),
    });
  }
}

// The publication carrying an edition name, taken from the result cards.
function publicationForEdition(name) {
  for (const hit of state.cards) {
    const pubs = (hit && hit._source && hit._source.publications) || [];
    for (const p of pubs) {
      if (p.edition === name) return p;
    }
  }
  return null;
}

function renderFilterBar() {
  els.filterBar.textContent = '';
  let hasFilters = false;
  for (const [field, values] of state.filters) {
    const facet = FACET_BY_FIELD.get(field);
    for (const value of values) {
      hasFilters = true;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'filter-chip';
      if (field === 'editions.exact') {
        const pub = publicationForEdition(value);
        const img = setSymbolImg(pub && pub.stdEditionCode, pub && pub.rarityCode);
        if (img) chip.appendChild(img);
      }
      const label = document.createElement('span');
      // Numeric values are ambiguous alone; prefix them with the facet name.
      label.textContent =
        facet && /^\d+(\.\d+)?$/.test(value) ? `${facetLabel(facet)} ${value}` : value;
      chip.appendChild(label);
      const x = document.createElement('span');
      x.className = 'filter-chip-x';
      x.textContent = ' ×';
      chip.appendChild(x);
      chip.title = field;
      chip.addEventListener('click', () => toggleFilter(field, value));
      els.filterBar.appendChild(chip);
    }
  }
  if (hasFilters) {
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'filter-clear';
    clear.textContent = t('clear');
    clear.addEventListener('click', clearFilters);
    els.filterBar.appendChild(clear);
  }
  // Result count, right-aligned in the same sticky bar: the start screen shows
  // the total card count, a search shows the result count.
  const count = document.createElement('span');
  count.className = 'filter-count';
  count.textContent = isStartSearch()
    ? `${formatCount(state.total)} ${t('latestCards')}`
    : `${formatCount(state.total)} ${state.total === 1 ? t('result') : t('results')}`;
  els.filterBar.appendChild(count);
}

document.addEventListener('DOMContentLoaded', init);
