import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Poll: a question with answers. Choosing an answer shows that answer's own result, and the
 * back button returns to the answers. Nothing is stored or sent.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  const answers = rows.filter((row) => row.children.length > 1);
  const [question, image, backLabel] = rows.filter((row) => row.children.length < 2);

  const intro = document.createElement('div');
  intro.className = 'poll-intro';
  if (question?.textContent.trim()) intro.append(question);
  if (image?.querySelector('picture')) intro.append(image);

  const options = document.createElement('div');
  options.className = 'poll-options';
  options.setAttribute('role', 'group');
  const label = question?.textContent.trim();
  if (label) options.setAttribute('aria-label', label);

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'poll-back';
  back.textContent = backLabel?.textContent.trim() || 'Back';
  back.hidden = true;

  let chosen;
  const results = answers.map((row) => {
    const [option, result] = row.children;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'poll-option';
    button.textContent = option.textContent.trim();
    options.append(button);

    const panel = document.createElement('div');
    panel.className = 'poll-result';
    panel.tabIndex = -1;
    panel.hidden = true;
    moveInstrumentation(row, panel);
    panel.append(result);

    button.addEventListener('click', () => {
      chosen = { button, panel };
      options.hidden = true;
      panel.hidden = false;
      back.hidden = false;
      panel.focus();
    });
    return panel;
  });

  back.addEventListener('click', () => {
    chosen.panel.hidden = true;
    back.hidden = true;
    options.hidden = false;
    chosen.button.focus();
  });

  const main = document.createElement('div');
  main.className = 'poll-main';
  main.append(options, ...results, back);
  block.replaceChildren(...(intro.children.length ? [intro] : []), main);
}
