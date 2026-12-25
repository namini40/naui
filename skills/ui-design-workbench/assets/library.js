'use strict';

function initDesignLibrary({ model, value, draftValue, renderComponent }) {
  const panel = document.getElementById('library-view');
  const pages = [...document.querySelectorAll('[data-library]')];
  const workspace = document.querySelector('main');
  const names = ['Tokens', 'Elements', 'Components'];

  function element(tag, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function showDependencies(article, item) {
    const dependencies = (item.uses ?? []).map(id => model.items.find(candidate => candidate.id === id).label);
    if (dependencies.length) article.append(element('p', 'Uses ' + dependencies.join(' · '), 'library-uses'));
  }

  function tokenCard(item) {
    const card = element('article', '', 'library-card');
    card.append(element('h3', item.label));
    for (const [name, spec] of Object.entries(item.properties ?? {})) {
      if (!['color', 'number'].includes(spec.type)) continue;
      const label = element('label', spec.label, 'token-value');
      const input = element('input');
      input.type = spec.type;
      input.value = value(item.id, name);
      if (spec.type === 'number') {
        input.min = spec.min;
        input.max = spec.max;
      }
      const code = element('code', input.value);
      function updateSwatch() {
        code.textContent = input.value;
        if (spec.type === 'color') label.style.setProperty('--swatch', input.value);
      }
      updateSwatch();
      input.addEventListener('change', () => {
        if (!draftValue(item, name, spec.type === 'number' ? input.valueAsNumber : input.value)) {
          input.value = value(item.id, name);
        }
        updateSwatch();
      });
      label.append(input, code);
      card.append(label);
    }
    const uses = model.items.filter(candidate => candidate.uses?.includes(item.id)).map(candidate => candidate.label);
    card.append(element('p', 'Used in ' + (uses.join(' · ') || item.usage || 'the workbench canvas'), 'library-uses'));
    return card;
  }

  function fieldSpecimens(container) {
    for (const [state, example] of [
      ['Empty', ''], ['Filled', 'hello@example.com'], ['Focused', ''], ['Invalid', 'hello@'],
    ]) {
      const row = element('div', '', 'library-specimen');
      const label = element('label', state);
      const input = element('input');
      input.type = 'email';
      input.placeholder = 'you@example.com';
      input.value = example;
      input.dir = 'ltr';
      input.className = state === 'Focused' ? 'specimen-focus' : '';
      label.append(input);
      if (state === 'Invalid') {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', 'specimen-email-error');
        const error = element('span', 'Enter a valid email address.', 'specimen-error');
        error.id = 'specimen-email-error';
        label.append(error);
      }
      row.append(label);
      container.append(row);
    }
  }

  function renderGroup(level) {
    panel.replaceChildren();
    panel.append(element('h2', names[level]));
    const grid = element('div', '', 'library-grid');
    for (const item of model.items.filter(candidate => candidate.level === level)) {
      if (level === 0) {
        grid.append(tokenCard(item));
        continue;
      }
      const article = element('article', '', 'library-card');
      article.append(element('h3', item.label));
      const specimen = element('div', '', 'library-preview');
      for (const token of model.items) {
        for (const [name, spec] of Object.entries(token.properties ?? {})) {
          if (spec.css) specimen.style.setProperty(spec.css, value(token.id, name));
        }
      }
      if (level === 1 && item.id === 'field') fieldSpecimens(specimen);
      if (level === 1 && ['button', 'sign-out'].includes(item.id)) {
        for (const state of ['Default', 'Focused', 'Disabled']) {
          const row = element('div', '', 'library-specimen');
          const button = element('button', item.properties?.label ? value(item.id, 'label') : item.label, 'specimen-button');
          button.type = 'button';
          button.disabled = state === 'Disabled';
          if (state === 'Focused') button.classList.add('specimen-focus');
          row.append(element('span', state), button);
          specimen.append(row);
        }
      }
      if (level === 2) renderComponent(specimen, item);
      article.append(specimen);
      showDependencies(article, item);
      grid.append(article);
    }
    panel.append(grid);
  }

  function show(level) {
    workspace.hidden = level !== 3;
    panel.hidden = level === 3;
    document.body.classList.toggle('show-library', level !== 3);
    for (const page of pages) {
      if (Number(page.dataset.library) === level) page.setAttribute('aria-current', 'page');
      else page.removeAttribute('aria-current');
    }
    if (level !== 3) renderGroup(level);
  }

  pages.forEach(page => page.addEventListener('click', () => show(Number(page.dataset.library))));
}
