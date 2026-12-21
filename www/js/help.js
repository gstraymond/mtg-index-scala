// Help dialog explaining search syntax and facets.
import { t } from './i18n.js';
import { openModal, closeModal } from './modal.js';
import { FACETS } from './config.js';
import { facetLabel } from './i18n.js';

export function openHelp() {
  const panel = document.createElement('div');
  panel.className = 'help';

  const header = document.createElement('div');
  header.className = 'detail-header';
  const h2 = document.createElement('h2');
  h2.textContent = t('helpTitle');
  header.appendChild(h2);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn-close';
  close.textContent = t('close');
  close.addEventListener('click', closeModal);
  header.appendChild(close);
  panel.appendChild(header);

  const intro = document.createElement('ul');
  intro.className = 'help-body';
  for (const line of t('helpBody')) {
    const li = document.createElement('li');
    li.textContent = line;
    intro.appendChild(li);
  }
  panel.appendChild(intro);

  const facets = document.createElement('div');
  facets.className = 'help-facets';
  const h3 = document.createElement('h3');
  h3.textContent = t('facets');
  facets.appendChild(h3);
  const grid = document.createElement('div');
  grid.className = 'help-facet-grid';
  for (const facet of FACETS) {
    const item = document.createElement('div');
    item.className = 'help-facet';
    const name = document.createElement('strong');
    name.textContent = facetLabel(facet);
    item.appendChild(name);
    grid.appendChild(item);
  }
  facets.appendChild(grid);
  panel.appendChild(facets);

  openModal(panel);
}
