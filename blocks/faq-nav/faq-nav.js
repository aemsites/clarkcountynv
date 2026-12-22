function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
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
  answer.classList.add('faq-nav-answer');
  details.append(summary, answer);
  return details;
}

export default function decorate(block) {
  const rows = [...block.children];
  if (rows.some((row) => row.children.length < 3
    || !row.children[0].textContent.trim()
    || !row.children[2].textContent.trim())) {
    // eslint-disable-next-line no-console
    console.error('FAQ navigation: each row requires a question, answer, and topic.');
    return;
  }

  const groups = new Map();
  rows.forEach((row) => {
    const [question, answer, topic] = row.children;
    const name = topic.textContent.trim();
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push({ question: question.textContent.trim(), answer });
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
  const searchLabel = createElement('label', 'faq-nav-search-label', 'Search questions');
  const search = createElement('input', 'faq-nav-search');
  search.type = 'search';
  search.placeholder = 'Search questions and answers';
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
  const empty = createElement('p', 'faq-nav-empty', 'No matching questions. Try a different search or topic.');
  empty.hidden = true;
  area.append(searchLabel, toolbar, empty);

  const sections = [...groups].map(([name, questions]) => {
    const section = createElement('section', 'faq-nav-section');
    const header = createElement('div', 'faq-nav-section-head');
    const heading = createElement('h2', 'faq-nav-section-title', name);
    const count = createElement('span', 'faq-nav-section-count');
    header.append(heading, count);
    const answers = createElement('div', 'faq-nav-answers');
    const items = questions.map(({ question, answer }) => {
      const searchText = `${question} ${answer.textContent}`.toLowerCase();
      const details = createQuestion(question, answer);
      answers.append(details);
      return { details, searchText };
    });
    section.append(header, answers);
    area.append(section);
    return { section, count, items };
  });

  const topicNames = ['All Questions', ...groups.keys()];
  const topicButtons = topicNames.map((name, index) => {
    const topic = createElement('button', 'faq-nav-topic', name);
    topic.type = 'button';
    topic.setAttribute('aria-pressed', 'false');
    topics.append(topic);
    const option = createElement('option', '', name);
    option.value = String(index);
    select.append(option);
    return topic;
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
      count.textContent = `${sectionCount} ${sectionCount === 1 ? 'question' : 'questions'}`;
    });
    const noun = total === 1 ? 'question' : 'questions';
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
    topic.addEventListener('click', () => selectTopic(index));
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
