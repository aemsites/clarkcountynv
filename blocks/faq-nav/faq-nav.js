function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function appendTopicLabel(element, topic) {
  const text = topic.textContent;
  const start = text.length - text.trimStart().length;
  const end = text.trimEnd().length;
  const nodes = document.createTreeWalker(topic, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let node = nodes.nextNode();
  while (node) {
    const value = node.textContent.slice(Math.max(0, start - offset), Math.max(0, end - offset));
    if (value) {
      if (node.parentElement.closest('strong, b')) {
        element.append(createElement('strong', '', value));
      } else {
        element.append(value);
      }
    }
    offset += node.textContent.length;
    node = nodes.nextNode();
  }
}

function alignAnswerText(element) {
  const marker = element.textContent.match(/[ \t\u00a0]*\[\[(center|right)\]\]\s*$/i);
  if (!marker) return;

  let offset = 0;
  const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = nodes.nextNode();
  while (node) {
    const { length } = node.textContent;
    if (offset + length > marker.index) {
      node.textContent = node.textContent.slice(0, Math.max(0, marker.index - offset));
    }
    offset += length;
    node = nodes.nextNode();
  }
  element.classList.add(`faq-nav-align-${marker[1].toLowerCase()}`);
}

function createQuestion(question, answer) {
  const details = createElement('details', 'faq-nav-question');
  const summary = createElement('summary', 'faq-nav-summary');
  const text = createElement('span', 'faq-nav-question-text', question);
  const indicator = createElement('span', 'faq-nav-indicator');
  indicator.setAttribute('aria-hidden', 'true');
  summary.append(text, indicator);

  answer.querySelectorAll('p').forEach((paragraph) => {
    if (!paragraph.children.length && paragraph.textContent.trim() === '---') {
      paragraph.replaceWith(document.createElement('hr'));
    }
  });
  answer.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach(alignAnswerText);
  if (!answer.querySelector('p, h1, h2, h3, h4, h5, h6, ul, ol, table, blockquote, pre, div, hr')) {
    alignAnswerText(answer);
  }
  answer.classList.add('faq-nav-answer');
  details.append(summary, answer);
  return details;
}

export default function decorate(block) {
  const rows = [...block.children];
  const isDivider = (row) => {
    const [, question, answer] = row.children;
    return !question?.textContent.trim()
      && !answer?.textContent.trim()
      && !answer?.querySelector('img, picture, svg, video, audio, iframe, table, hr');
  };
  if (rows.some((row) => !row.children[0]?.textContent.trim()
    || (!isDivider(row) && (row.children.length < 3 || !row.children[1].textContent.trim())))) {
    // eslint-disable-next-line no-console
    console.error('FAQ navigation: each row requires a topic and either a question and answer or no other content.');
    return;
  }

  const groups = new Map();
  const navigation = [];
  rows.forEach((row) => {
    const [topic, question, answer] = row.children;
    const name = topic.textContent.trim();
    if (isDivider(row)) {
      navigation.push({ name, topic, divider: true });
      return;
    }
    if (!groups.has(name)) {
      groups.set(name, { topic, questions: [] });
      navigation.push({ name, topic, divider: false });
    }
    groups.get(name).questions.push({ question: question.textContent.trim(), answer });
  });

  const nav = createElement('nav', 'faq-nav-sidebar');
  nav.setAttribute('aria-label', 'Browse by topic');
  nav.append(createElement('h2', 'faq-nav-side-title', 'Browse by topic'));
  const topics = createElement('div', 'faq-nav-topics');
  const mobileLabel = createElement('label', 'faq-nav-mobile-topics', 'Browse by topic');
  const select = createElement('select', 'faq-nav-select');
  mobileLabel.append(select);
  nav.append(topics, mobileLabel);

  const area = createElement('div', 'faq-nav-area');
  const searchLabel = createElement('label', 'faq-nav-search-label', 'Search items');
  const search = createElement('input', 'faq-nav-search');
  search.type = 'search';
  search.placeholder = 'Enter a keyword';
  searchLabel.append(search);
  const toolbar = createElement('div', 'faq-nav-toolbar');
  const status = createElement('p', 'faq-nav-status');
  status.setAttribute('aria-live', 'polite');
  const actions = createElement('div', 'faq-nav-actions');
  const expand = createElement('button', 'faq-nav-action', 'Expand all');
  const collapse = createElement('button', 'faq-nav-action', 'Collapse all');
  expand.type = 'button';
  collapse.type = 'button';
  actions.append(expand, collapse);
  toolbar.append(status, actions);
  const empty = createElement('p', 'faq-nav-empty', 'No matching items. Try a different search or topic.');
  empty.hidden = true;
  area.append(searchLabel, toolbar, empty);

  const sections = [...groups.values()].map(({ topic, questions }) => {
    const section = createElement('section', 'faq-nav-section');
    const header = createElement('div', 'faq-nav-section-head');
    const heading = createElement('h2', 'faq-nav-section-title');
    appendTopicLabel(heading, topic);
    const count = createElement('span', 'faq-nav-section-count');
    header.append(heading, count);
    const answers = createElement('div', 'faq-nav-answers');
    const items = questions.map(({ question, answer }) => {
      const details = createQuestion(question, answer);
      const searchText = `${question} ${answer.textContent}`.toLowerCase();
      answers.append(details);
      return { details, searchText };
    });
    section.append(header, answers);
    area.append(section);
    return { section, count, items };
  });

  const topicButtons = [];
  let mobileGroup = select;
  [{ name: 'All Items', divider: false }, ...navigation].forEach(({ name, topic: authoredTopic, divider }) => {
    if (divider) {
      const label = createElement('div', 'faq-nav-divider');
      appendTopicLabel(label, authoredTopic);
      topics.append(label);
      mobileGroup = document.createElement('optgroup');
      mobileGroup.label = name;
      select.append(mobileGroup);
      return;
    }
    const index = topicButtons.length;
    const topic = createElement('button', 'faq-nav-topic');
    if (authoredTopic) appendTopicLabel(topic, authoredTopic);
    else topic.textContent = name;
    topic.type = 'button';
    topic.setAttribute('aria-pressed', 'false');
    topics.append(topic);
    const option = createElement('option', '', name);
    option.value = String(index);
    mobileGroup.append(option);
    topicButtons.push(topic);
  });

  let selectedTopic = 0;
  const render = () => {
    const query = search.value.trim();
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    let total = 0;
    sections.forEach(({ section, count, items }, sectionIndex) => {
      const inTopic = selectedTopic === 0 || selectedTopic === sectionIndex + 1;
      let sectionCount = 0;
      items.forEach(({ details, searchText }) => {
        const matches = terms.every((term) => searchText.includes(term));
        details.hidden = !matches;
        if (matches) sectionCount += 1;
      });
      section.hidden = !inTopic || sectionCount === 0;
      if (!section.hidden) total += sectionCount;
      count.textContent = `${sectionCount} ${sectionCount === 1 ? 'item' : 'items'}`;
    });
    const noun = total === 1 ? 'item' : 'items';
    const scope = selectedTopic === 0 ? 'in total' : 'in this topic';
    status.textContent = query
      ? `${total} ${noun} matching “${query}”`
      : `${total} ${noun} ${scope}`;
    empty.hidden = total > 0;
    expand.disabled = total === 0;
    collapse.disabled = total === 0;
  };

  const selectTopic = (index) => {
    selectedTopic = index;
    topicButtons.forEach((topic, topicIndex) => {
      topic.setAttribute('aria-pressed', String(topicIndex === index));
    });
    select.value = String(index);
    render();
  };

  search.addEventListener('input', render);
  topicButtons.forEach((topic, index) => {
    topic.addEventListener('click', () => {
      selectTopic(index);
      area.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      });
    });
  });
  select.addEventListener('change', () => selectTopic(Number(select.value)));

  const setOpen = (open) => {
    sections.filter(({ section }) => !section.hidden).forEach(({ section }) => {
      section.querySelectorAll('.faq-nav-question:not([hidden])').forEach((details) => {
        details.open = open;
      });
    });
  };
  expand.addEventListener('click', () => setOpen(true));
  collapse.addEventListener('click', () => setOpen(false));

  block.replaceChildren(nav, area);
  selectTopic(0);
}
