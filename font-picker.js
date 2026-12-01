/* Editable font combobox: use the same suggestions and keyboard behavior in every browser. */
'use strict';
window.createFontPicker = function createFontPicker(input) {
  const limit = 30;
  const wrapper = document.createElement('div');
  wrapper.className = 'font-picker';
  input.before(wrapper);
  wrapper.append(input);
  const popup = document.createElement('div');
  popup.className = 'font-picker-popup';
  popup.hidden = true;
  const list = document.createElement('ul');
  list.id = `${input.id}-suggestions`;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', `${input.id === 'headingFont' ? 'Heading' : 'Body'} font suggestions`);
  const status = document.createElement('div');
  status.className = 'font-picker-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  popup.append(list, status);
  wrapper.append(popup);
  input.removeAttribute('list');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('autocapitalize', 'none');
  input.setAttribute('spellcheck', 'false');
  let matches = [];
  let active = -1;
  let committing = false;

  function close() {
    popup.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function highlight(index) {
    active = index;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === active)));
    if (active < 0) input.removeAttribute('aria-activedescendant');
    else {
      const option = list.children[active];
      input.setAttribute('aria-activedescendant', option.id);
      option.scrollIntoView({ block: 'nearest' });
    }
  }
  function render() {
    const query = input.value.trim().toLocaleLowerCase();
    const fonts = (window.fontCatalog || []).filter((font) => font.toLocaleLowerCase().includes(query));
    // Prefix matches come first, followed by matches elsewhere in the name.
    fonts.sort((a, b) => Number(!a.toLocaleLowerCase().startsWith(query)) - Number(!b.toLocaleLowerCase().startsWith(query)) || a.localeCompare(b));
    matches = fonts.slice(0, limit);
    list.replaceChildren(...matches.map((font, index) => {
      const option = document.createElement('li');
      option.id = `${list.id}-${index}`;
      option.dataset.index = String(index);
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.textContent = font;
      return option;
    }));
    active = -1;
    input.removeAttribute('aria-activedescendant');
    status.textContent = fonts.length === 0 ? 'No matching fonts. Try another name.'
      : fonts.length > limit ? `Showing ${limit} of ${fonts.length} matches. Keep typing to narrow the list.`
      : `${fonts.length} matching font${fonts.length === 1 ? '' : 's'}.`;
    popup.hidden = false;
    list.scrollTop = 0;
    input.setAttribute('aria-expanded', 'true');
  }
  function choose(index) {
    if (!matches[index]) return;
    input.value = matches[index];
    committing = true;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    committing = false;
    close();
    input.focus();
  }
  input.addEventListener('input', (event) => {
    if (!committing && !event.isComposing) render();
  });
  input.addEventListener('compositionend', render);
  input.addEventListener('focus', render);
  input.addEventListener('click', () => { if (popup.hidden) render(); });
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (popup.hidden) render();
      if (matches.length) highlight(event.key === 'ArrowDown' ? (active + 1) % matches.length : (active < 0 ? matches.length - 1 : (active - 1 + matches.length) % matches.length));
    } else if (event.key === 'Enter' && !popup.hidden && active >= 0) {
      event.preventDefault();
      choose(active);
    } else if (event.key === 'Escape' && !popup.hidden) {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') close();
  });
  // Keep focus on the input until a pointer selection has been committed.
  list.addEventListener('pointerdown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    const option = event.target.closest('[data-index]');
    if (option) choose(Number(option.dataset.index));
  });
  document.addEventListener('pointerdown', (event) => { if (!wrapper.contains(event.target)) close(); });
  return { refresh() { if (document.activeElement === input) render(); else close(); }, close };
};
