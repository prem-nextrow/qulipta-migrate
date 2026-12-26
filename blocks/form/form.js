import { toClassName } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const INPUT_TYPES = ['text', 'email', 'tel', 'date'];
let fieldCount = 0;

/**
 * The address the answers go to. They can be personal, so only https (or this same site) will do.
 * @param {Element} [row] The row with the address, as text or as a link
 * @returns {string|null}
 */
function sendAddress(row) {
  const address = row?.querySelector('a')?.href || row?.textContent.trim() || '';
  if (!/^(https:\/)?\//.test(address)) return null; // words are not an address
  try {
    const url = new URL(address, window.location);
    return url.protocol === 'https:' || url.origin === window.location.origin ? url.href : null;
  } catch {
    return null;
  }
}

/** The choices the author wrote, one per line, paragraph or list item. */
function readChoices(cell) {
  let lines = [...cell.querySelectorAll('li')];
  if (!lines.length) lines = [...cell.querySelectorAll('p')];
  const texts = lines.length ? lines.map((line) => line.textContent) : cell.textContent.split('\n');
  return texts.map((text) => text.trim()).filter(Boolean);
}

function createSelect(choices) {
  const select = document.createElement('select');
  choices.forEach((choice) => {
    // "- Select -" is a prompt, not an answer
    const value = /^-.*-$/.test(choice) ? '' : choice;
    select.append(new Option(choice, value));
  });
  return select;
}

function createControl(type, choices) {
  if (type === 'select') return createSelect(choices);
  if (type === 'textarea') return document.createElement('textarea');
  const input = document.createElement('input');
  input.type = type === 'checkbox' || INPUT_TYPES.includes(type) ? type : 'text';
  if (type === 'checkbox') input.value = 'yes';
  if (type === 'email' || type === 'tel') input.autocomplete = type;
  return input;
}

/** Radio buttons, or checkboxes where several may be chosen. */
function createGroup(type, label, choices, name, required) {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.append(...label.childNodes);
  group.append(legend);
  const inputs = choices.map((choice) => {
    const input = document.createElement('input');
    Object.assign(input, {
      type, name, value: choice, required,
    });
    const line = document.createElement('label');
    line.className = 'form-choice';
    line.append(input, choice);
    group.append(line);
    return input;
  });
  if (type === 'checkbox' && required) {
    // the browser checks boxes one by one: once one is ticked, the others may stay empty
    group.addEventListener('change', () => {
      const answered = inputs.some((input) => input.checked);
      inputs.forEach((input) => { input.required = !answered; });
    });
  }
  return group;
}

function createField(row) {
  const [label, typeCell, choiceCell, help, requiredCell, nameCell] = row.children;
  const type = typeCell?.textContent.trim() || 'text';
  const required = requiredCell?.textContent.trim() === 'true';
  const choices = choiceCell ? readChoices(choiceCell) : [];
  fieldCount += 1;
  const id = `form-field-${fieldCount}`;
  const name = nameCell?.textContent.trim()
    || toClassName(label.textContent.trim()).slice(0, 60)
    || id;

  const field = document.createElement('div');
  field.className = `form-field form-field-${toClassName(type)}`;
  moveInstrumentation(row, field);

  let control;
  if (type === 'note') {
    field.append(label);
  } else if (type === 'radio' || (type === 'checkbox' && choices.length)) {
    control = createGroup(type, label, choices, name, required);
    field.append(control);
  } else {
    control = createControl(type, choices);
    Object.assign(control, { id, name, required });
    const caption = document.createElement('label');
    caption.htmlFor = id;
    caption.append(...label.childNodes);
    field.append(...(type === 'checkbox' ? [control, caption] : [caption, control]));
  }
  if (help?.textContent.trim()) {
    help.className = 'form-help';
    help.id = `${id}-help`;
    control?.setAttribute('aria-describedby', help.id);
    field.append(help);
  }
  return field;
}

/**
 * Form: shows its fields and lets the browser check and send them (POST) to the author's address.
 * Until there is an address the send button is off, so no answer is lost or sent to a wrong place.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  const [address, intro, submitLabel] = rows.filter((row) => row.children.length < 2);

  const form = document.createElement('form');
  form.method = 'post';
  if (intro?.textContent.trim()) {
    intro.className = 'form-intro';
    form.append(intro);
  }
  form.append(...rows.filter((row) => row.children.length > 1).map(createField));

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'button primary';
  submit.textContent = submitLabel?.textContent.trim() || 'Submit';
  form.append(submit);

  const action = sendAddress(address);
  if (action) {
    form.action = action;
  } else {
    submit.disabled = true;
    // eslint-disable-next-line no-console
    console.warn('Form block: no https address for the answers, so the form cannot be sent');
  }
  block.replaceChildren(form);
}
