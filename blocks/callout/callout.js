export default function decorate(block) {
  const cell = block.querySelector(':scope > div > div');
  const content = document.createElement('div');
  content.className = 'callout-content';
  if (cell) content.append(...cell.childNodes);

  block.replaceChildren(content);
  block.setAttribute('role', 'note');
}
