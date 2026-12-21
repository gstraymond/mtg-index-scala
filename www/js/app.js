// App orchestrator: owns state, wires the UI, runs searches.
import { FACETS, PAGE_SIZE, FACET_SIZE } from './config.js';
import { setLang, getLang, t } from './i18n.js';
import { searchCards } from './es.js';
import { renderFacets } from './facets.js';
import { renderResults } from './results.js';
import { openDetails } from './detail.js';
import { openGallery } from './lightbox.js';
import { openHelp } from './help.js';
import { attachAutocomplete } from './autocomplete.js';

const state = {
  text: '',
  filters: new Map(), // field -> Set<value>
  from: 0,
  lang: 'en',
  facetSizes: new Map(),
};
for (const f of FACETS) state.facetSizes.set(f.field, FACET_SIZE);

const els = {};
let lastData = null;

function $(id) {
  return document.getElementById(id);
}

function init() {
  state.lang = (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  setLang(state.lang);

  els.title = $('site-title');
  els.tagline = $('site-tagline');
  els.input = $('search-input');
  els.searchBtn = $('search-btn');
  els.clearBtn = $('clear-btn');
  els.facetsToggle = $('facets-toggle');
  els.helpBtn = $('help-btn');
  els.langBtn = $('lang-btn');
  els.filterBar = $('filter-bar');
  els.facets = $('facets');
  els.results = $('results');
  els.pagination = $('pagination');
  els.status = $('status');
  els.disclaimer = $('disclaimer');

  applyChromeText();
  attachAutocomplete(els.input, commitText);

  els.searchBtn.addEventListener('click', () => commitText(els.input.value));
  els.clearBtn.addEventListener('click', () => {
    els.input.value = '';
    state.text = '';
    state.from = 0;
    search();
  });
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

  els.helpBtn.addEventListener('click', openHelp);
  els.langBtn.addEventListener('click', toggleLang);

  search();
}

function applyChromeText() {
  els.title.textContent = t('siteTitle');
  els.tagline.textContent = t('tagline');
  els.input.placeholder = t('searchPlaceholder');
  els.searchBtn.textContent = t('search');
  els.clearBtn.textContent = t('clear');
  els.helpBtn.textContent = t('help');
  // Language toggle: both flags stay visible, the inactive one is greyed out.
  els.langBtn.title = t('language');
  els.langBtn.setAttribute('aria-label', t('language'));
  for (const flag of els.langBtn.querySelectorAll('.lang-flag')) {
    flag.classList.toggle('active', flag.dataset.lang === state.lang);
  }
  els.disclaimer.textContent = t('disclaimer');
}

function toggleLang() {
  state.lang = state.lang === 'fr' ? 'en' : 'fr';
  setLang(state.lang);
  applyChromeText();
  if (lastData) renderFacetsAndResults();
  renderFilterBar();
}

function commitText(value) {
  state.text = value;
  state.from = 0;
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
  state.from = 0;
  search();
}

function expandFacet(field) {
  const current = state.facetSizes.get(field) || FACET_SIZE;
  state.facetSizes.set(field, current + 25);
  search();
}

function clearFilters() {
  state.filters.clear();
  state.from = 0;
  search();
}

function goTo(from) {
  state.from = Math.max(0, from);
  search();
}

async function search() {
  els.status.textContent = t('loading');
  els.status.className = 'status';
  try {
    const data = await searchCards({
      text: state.text,
      filters: state.filters,
      from: state.from,
      size: PAGE_SIZE,
      facetSizes: state.facetSizes,
    });
    lastData = data;
    els.status.textContent = '';
    renderFacetsAndResults();
    renderFilterBar();
    renderPagination(data);
  } catch (e) {
    els.status.textContent = `${t('error')} (${e.message})`;
    els.status.className = 'status error';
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
  renderResults(els.results, lastData.hits.hits, {
    onOpenGallery: openGallery,
    onOpenDetails: openDetails,
  });
}

function renderFilterBar() {
  els.filterBar.textContent = '';
  let hasFilters = false;
  for (const [field, values] of state.filters) {
    for (const value of values) {
      hasFilters = true;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'filter-chip';
      const label = document.createElement('span');
      label.textContent = value;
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
}

function renderPagination(data) {
  els.pagination.textContent = '';
  const total = data.hits.total.value;
  const size = PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.floor(state.from / size) + 1;

  const info = document.createElement('span');
  info.className = 'page-info';
  info.textContent = `${total} ${total === 1 ? t('result') : t('results')}`;
  els.pagination.appendChild(info);

  if (pages > 1) {
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'page-btn';
    prev.textContent = t('prev');
    prev.disabled = state.from <= 0;
    prev.addEventListener('click', () => goTo(state.from - size));
    els.pagination.appendChild(prev);

    const label = document.createElement('span');
    label.className = 'page-label';
    label.textContent = `${t('page')} ${page} ${t('of')} ${pages}`;
    els.pagination.appendChild(label);

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'page-btn';
    next.textContent = t('next');
    next.disabled = state.from + size >= total;
    next.addEventListener('click', () => goTo(state.from + size));
    els.pagination.appendChild(next);
  }
}

document.addEventListener('DOMContentLoaded', init);
