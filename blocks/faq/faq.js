import {
  div, h2, h3, p, a, span, input, label, button,
} from '../../scripts/dom-helpers.js';

const cellText = (cell) => (cell ? cell.textContent.trim() : '');

function parseItems(block) {
  return [...block.children].map((row) => {
    const cells = [...row.children];
    const linkCell = cells[4];
    const link = linkCell ? linkCell.querySelector('a[href]') : null;
    const href = link ? link.getAttribute('href') : cellText(linkCell);
    const item = {
      title: cellText(cells[0]),
      description: cellText(cells[1]),
      type: cellText(cells[2]),
      topic: cellText(cells[3]),
      href,
    };
    item.searchText = [item.title, item.description, item.type, item.topic]
      .join(' ')
      .toLowerCase();
    return item;
  }).filter((item) => item.title);
}

const unique = (values) => [...new Set(values.filter(Boolean))];

function buildFilterGroup(heading, allLabel, values, onSelect) {
  const buttons = [allLabel, ...values].map((value, index) => button({
    type: 'button',
    class: 'faq-filter',
    'aria-pressed': index === 0 ? 'true' : 'false',
    'data-value': index === 0 ? '' : value,
  }, value));

  const group = div(
    { class: 'faq-filter-group', role: 'group', 'aria-label': heading },
    ...buttons,
  );

  group.addEventListener('click', (e) => {
    const selected = e.target.closest('.faq-filter');
    if (!selected) return;
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', btn === selected ? 'true' : 'false'));
    onSelect(selected.dataset.value);
  });

  return [h3({ class: 'faq-filter-heading' }, heading), group];
}

function buildItem(item) {
  const title = item.href
    ? a({ href: item.href }, item.title)
    : item.title;

  return div(
    { class: 'faq-item' },
    div(
      { class: 'faq-item-body' },
      h3({ class: 'faq-item-title' }, title),
      item.description ? p({ class: 'faq-item-description' }, item.description) : null,
      div(
        { class: 'faq-item-meta' },
        item.type ? span({ class: 'faq-item-type' }, item.type) : null,
        item.topic ? span(item.topic) : null,
      ),
    ),
    item.href
      ? a({
        class: 'faq-item-link',
        href: item.href,
        'aria-label': `Open ${item.title}`,
      }, 'Open')
      : null,
  );
}

export default function decorate(block) {
  const items = parseItems(block);
  const state = { query: '', type: '', topic: '' };

  const searchId = `faq-search-${Math.random().toString(36).slice(2, 8)}`;
  const count = p({ class: 'faq-count', 'aria-live': 'polite' });
  const clear = button({ type: 'button', class: 'faq-clear', hidden: '' }, 'Clear search and filters');
  const status = div({ class: 'faq-status' }, count, clear);
  const list = div({ class: 'faq-list' });
  const showAll = button({ type: 'button', class: 'faq-clear' }, 'Show all resources');
  const empty = div(
    { class: 'faq-empty', hidden: '' },
    h3('No matching resources'),
    p('Try a shorter search or choose another topic. You can also clear your search and filters to see all resources.'),
    showAll,
  );

  const elements = items.map((item) => {
    const el = buildItem(item);
    list.append(el);
    return el;
  });

  const render = () => {
    const terms = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;
    items.forEach((item, index) => {
      const show = (!state.type || item.type === state.type)
        && (!state.topic || item.topic === state.topic)
        && terms.every((term) => item.searchText.includes(term));
      elements[index].hidden = !show;
      if (show) visible += 1;
    });
    const noun = visible === 1 ? 'resource' : 'resources';
    count.textContent = state.query
      ? `${visible} ${noun} matching “${state.query}”`
      : `${visible} ${noun}`;
    empty.hidden = visible > 0;
    list.hidden = visible === 0;
    clear.hidden = !(state.query || state.type || state.topic);
  };

  const search = input({
    type: 'search',
    id: searchId,
    class: 'faq-search-input',
    placeholder: 'Homestead, cover page, DOV or tax table',
    autocomplete: 'off',
  });
  search.addEventListener('input', () => {
    state.query = search.value.trim();
    render();
  });

  const controls = div(
    { class: 'faq-controls' },
    h2({ class: 'faq-search-heading' }, label({ for: searchId }, 'Search forms and resources')),
    search,
    ...buildFilterGroup('Browse resources', 'All resources', unique(items.map((i) => i.type)), (value) => {
      state.type = value;
      render();
    }),
    ...buildFilterGroup('Browse by topic', 'All topics', unique(items.map((i) => i.topic)), (value) => {
      state.topic = value;
      render();
    }),
  );

  const clearFilters = () => {
    search.value = '';
    state.query = '';
    controls.querySelectorAll('.faq-filter[data-value=""]').forEach((btn) => btn.click());
    render();
    search.focus();
  };
  clear.addEventListener('click', clearFilters);
  showAll.addEventListener('click', clearFilters);

  block.replaceChildren(controls, status, list, empty);
  render();
}
