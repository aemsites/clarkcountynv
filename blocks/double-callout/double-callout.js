export default function decorate(block) {
  [...block.children].forEach((row) => {
    row.classList.add('double-callout-row');
    [...row.children].forEach((cell) => {
      cell.classList.add('double-callout-panel');
    });
  });
}
