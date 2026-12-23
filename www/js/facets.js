// Facet sidebar: renders filter groups with dynamic counts and handles selection.
// Groups are collapsed by default; open/closed state is remembered across re-renders.
import { t, facetLabel } from './i18n.js';
import { aggKey } from './es.js';

const openState = new Map(); // field -> boolean
// Facets expanded on first render despite the collapsed default.
const DEFAULT_OPEN = new Set(['colors.exact']);

// Text typed in the facet-filter input. Kept at module level so it survives
// re-renders (every search rebuilds the panel). Empty string = no filtering.
let facetFilterText = '';

// Fold every facet group closed, overriding the default-open ones. Used when
// the filters are cleared so the panel returns to a tidy, collapsed state.
export function collapseFacets(facetDefs) {
  for (const f of facetDefs) openState.set(f.field, false);
}

// Apply the facet-filter text to the rendered groups: hide non-matching
// values, hide groups with no match, and force-open groups that have matches.
// With empty text, restore each group to its remembered open/closed state.
// Filtering runs entirely in memory over the aggregations already on the page.
function applyFacetFilter(container) {
  const text = facetFilterText.trim().toLowerCase();
  const hint = container.querySelector('.facet-filter-empty');
  let anyMatch = false;

  for (const group of container.querySelectorAll('.facet-group')) {
    const field = group.dataset.field;
    const values = group.querySelectorAll('.facet-value');

    if (!text) {
      group.hidden = false;
      const open = openState.has(field) ? openState.get(field) : DEFAULT_OPEN.has(field);
      group.classList.toggle('open', open);
      group.querySelector('.facet-header').setAttribute('aria-expanded', String(open));
      group.querySelector('.facet-body').hidden = !open;
      for (const v of values) v.hidden = false;
      continue;
    }

    let matches = 0;
    for (const v of values) {
      const hit = v.querySelector('.facet-value-name').textContent.toLowerCase().includes(text);
      v.hidden = !hit;
      if (hit) matches++;
    }
    if (matches) {
      anyMatch = true;
      group.hidden = false;
      group.classList.add('open');
      group.querySelector('.facet-header').setAttribute('aria-expanded', 'true');
      group.querySelector('.facet-body').hidden = false;
    } else {
      group.hidden = true;
    }
  }
  if (hint) hint.hidden = anyMatch || !text;
}

export function renderFacets(container, opts) {
  const { aggregations, filters, facetDefs, sizes, onToggle, onMore } = opts;
  container.textContent = '';

  // Heading row: the "Filters" label on the left, a filter input on the right.
  // Typing lists only the facet values whose name contains the text.
  const head = document.createElement('div');
  head.className = 'facets-head';

  const heading = document.createElement('h2');
  heading.className = 'facets-heading';
  heading.textContent = t('facets');
  head.appendChild(heading);

  const filterInput = document.createElement('input');
  filterInput.type = 'text';
  filterInput.className = 'facet-filter';
  filterInput.placeholder = t('facetsFilter');
  filterInput.value = facetFilterText;
  filterInput.addEventListener('input', () => {
    facetFilterText = filterInput.value;
    applyFacetFilter(container);
  });
  filterInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      filterInput.value = '';
      facetFilterText = '';
      applyFacetFilter(container);
    }
  });
  head.appendChild(filterInput);
  container.appendChild(head);

  // Shown only when the filter text matches no facet value.
  const noMatch = document.createElement('div');
  noMatch.className = 'facet-filter-empty';
  noMatch.textContent = t('noFacetMatch');
  noMatch.hidden = true;
  container.appendChild(noMatch);

  for (const facet of facetDefs) {
    const key = aggKey(facet.field);
    const agg = aggregations[key];
    const buckets = agg ? agg.buckets : [];
    const selected = filters.get(facet.field) || new Set();
    const isOpen = openState.has(facet.field) ? openState.get(facet.field) : DEFAULT_OPEN.has(facet.field);

    const group = document.createElement('section');
    group.className = 'facet-group' + (isOpen ? ' open' : '');
    group.dataset.field = facet.field;

    const header = document.createElement('button');
    header.className = 'facet-header';
    header.type = 'button';
    header.setAttribute('aria-expanded', String(isOpen));
    const label = document.createElement('span');
    label.className = 'facet-header-label';
    label.textContent = facetLabel(facet);
    header.appendChild(label);
    if (selected.size) {
      const badge = document.createElement('span');
      badge.className = 'facet-badge';
      badge.textContent = String(selected.size);
      header.appendChild(badge);
    }
    header.addEventListener('click', () => {
      const now = !openState.get(facet.field);
      openState.set(facet.field, now);
      group.classList.toggle('open', now);
      header.setAttribute('aria-expanded', String(now));
      body.hidden = !now;
    });
    group.appendChild(header);

    const body = document.createElement('div');
    body.className = 'facet-body';
    body.hidden = !isOpen;

    if (!buckets.length) {
      const empty = document.createElement('div');
      empty.className = 'facet-empty';
      empty.textContent = '—';
      body.appendChild(empty);
    }

    for (const bucket of buckets) {
      const value = String(bucket.key);
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'facet-value' + (selected.has(value) ? ' selected' : '');
      const name = document.createElement('span');
      name.className = 'facet-value-name';
      name.textContent = value;
      const count = document.createElement('span');
      count.className = 'facet-value-count';
      count.textContent = String(bucket.doc_count);
      item.appendChild(name);
      item.appendChild(count);
      item.addEventListener('click', () => onToggle(facet.field, value));
      body.appendChild(item);
    }

    if (agg && agg.sum_other_doc_count > 0) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'facet-more';
      more.textContent = t('showMore');
      more.addEventListener('click', () => onMore(facet.field));
      body.appendChild(more);
    }

    group.appendChild(body);
    container.appendChild(group);
  }

  // Re-apply any active filter text to the freshly built groups.
  applyFacetFilter(container);
}