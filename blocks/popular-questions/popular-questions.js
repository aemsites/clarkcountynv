function getIcon(cell) {
  const icon = cell.querySelector('.icon, picture, img');
  if (icon) return icon;

  const imageLink = cell.querySelector('a[href]');
  if (!imageLink) return null;

  const image = document.createElement('img');
  image.src = imageLink.getAttribute('href');
  image.alt = '';
  return image;
}

export default function decorate(block) {
  const [titleRow, ...rows] = block.children;
  const titleCell = titleRow?.firstElementChild;
  if (!titleCell) {
    // eslint-disable-next-line no-console
    console.warn('Popular questions: a title row is required.');
    return;
  }

  const content = document.createDocumentFragment();
  let list;
  const startSection = (cell) => {
    const heading = cell.querySelector('h1, h2, h3, h4, h5, h6')
      || document.createElement('h2');
    if (!heading.parentElement) heading.textContent = cell.textContent.trim();
    heading.classList.add('popular-questions-heading');

    list = document.createElement('ul');
    list.className = 'popular-questions-list';
    content.append(heading, list);
  };
  startSection(titleCell);

  const nonTextContent = 'a, img, picture, svg, video, audio, iframe, table, hr, .icon';
  const hasContent = (cell) => cell.textContent.trim() || cell.querySelector(nonTextContent);
  rows.forEach((row) => {
    const [iconCell, textCell, linkCell] = row.children;
    if (iconCell?.textContent.trim()
      && !iconCell.querySelector(nonTextContent)
      && [...row.children].slice(1).every((cell) => !hasContent(cell))) {
      startSection(iconCell);
      return;
    }

    const text = textCell?.textContent.trim();
    const authoredLink = linkCell?.querySelector('a[href]');
    const href = authoredLink?.getAttribute('href') || linkCell?.textContent.trim();
    const item = document.createElement('li');
    item.className = 'popular-questions-item';

    if (!text || !href) {
      // eslint-disable-next-line no-console
      console.warn('Popular questions: each row needs link text and a destination.');
      item.append(...row.childNodes);
      list.append(item);
      return;
    }

    const link = authoredLink || document.createElement('a');
    link.setAttribute('href', href);
    link.classList.remove('button', 'primary', 'secondary', 'icon-only');
    link.classList.add('popular-questions-link');

    const label = document.createElement('span');
    label.className = 'popular-questions-label';
    label.textContent = text;

    const icon = getIcon(iconCell);
    if (icon) {
      const wrapper = document.createElement('span');
      wrapper.className = 'popular-questions-icon';
      wrapper.setAttribute('aria-hidden', 'true');
      wrapper.append(icon);
      link.replaceChildren(wrapper, label);
    } else {
      link.replaceChildren(label);
    }
    item.append(link);
    list.append(item);
  });

  block.replaceChildren(content);
}
