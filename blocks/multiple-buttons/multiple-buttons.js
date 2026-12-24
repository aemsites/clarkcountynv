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
  [...block.children].forEach((row) => {
    const [iconCell, textCell, linkCell, styleCell] = row.children;
    const title = textCell?.textContent.trim();
    const authoredLink = linkCell?.querySelector('a[href]');
    const href = authoredLink?.getAttribute('href') || linkCell?.textContent.trim();

    if (!title || !href) {
      // eslint-disable-next-line no-console
      console.warn('Multiple buttons: each row needs button text and a destination.');
      return;
    }

    const link = authoredLink || document.createElement('a');
    link.href = href;
    link.classList.remove('button', 'primary', 'secondary', 'icon-only');
    link.classList.add('multiple-buttons-link');
    const style = styleCell?.textContent.trim().toLowerCase();
    if (style === 'highlighted') {
      link.classList.add('highlighted');
    } else if (style) {
      // eslint-disable-next-line no-console
      console.warn(`Multiple buttons: unrecognized style "${style}".`);
    }

    const label = document.createElement('span');
    label.className = 'multiple-buttons-label';
    label.textContent = title;

    const arrow = document.createElement('span');
    arrow.className = 'multiple-buttons-arrow';
    arrow.setAttribute('aria-hidden', 'true');

    const icon = getIcon(iconCell);
    if (icon) {
      const iconWrapper = document.createElement('span');
      iconWrapper.className = 'multiple-buttons-icon';
      iconWrapper.setAttribute('aria-hidden', 'true');
      iconWrapper.append(icon);
      link.replaceChildren(iconWrapper, label, arrow);
    } else {
      link.replaceChildren(label, arrow);
    }

    row.replaceChildren(link);
  });
}
