import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Accordion: one row per item, with an optional icon, a title and the content it opens.
 * Based on https://www.aem.live/developer/block-collection/accordion
 * @param {Element} block The block element
 */
export default function decorate(block) {
  [...block.children].forEach((row) => {
    // read from the end: the icon is optional
    const [body, title, icon] = [...row.children].reverse();
    if (!title) return;

    const summary = document.createElement('summary');
    const img = icon?.querySelector('img');
    if (img) {
      const picture = createOptimizedPicture(img.src, img.alt, false, [{ width: '80' }]);
      moveInstrumentation(img, picture.querySelector('img'));
      img.closest('picture').replaceWith(picture);
      icon.className = 'accordion-icon';
      summary.append(icon);
    }
    title.className = 'accordion-title';
    body.className = 'accordion-body';
    summary.append(title);

    const details = document.createElement('details');
    moveInstrumentation(row, details);
    details.append(summary, body);
    row.replaceWith(details);
  });
}
