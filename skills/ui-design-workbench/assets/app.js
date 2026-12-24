'use strict';
const model = JSON.parse(document.getElementById('model').textContent);
const items = UIDesign.index(model);
let draft = new Map();
let selected = model.items[0].id;
const get = id => document.getElementById(id);
const value = (id, name) => UIDesign.valueOf(items.get(id), name, draft);
function notify(message) { get('notice').textContent = message; setTimeout(() => { get('notice').textContent = ''; }, 5000); }
function draw() {
  get('layers').replaceChildren();
  model.levels.forEach((name, level) => {
    const heading = document.createElement('h3'); heading.textContent = `L${level} · ${name}`; get('layers').append(heading);
    model.items.filter(item => item.level === level).forEach(item => {
      const button = document.createElement('button'); button.textContent = item.label; button.setAttribute('aria-current', String(item.id === selected));
      button.onclick = () => { selected = item.id; draw(); }; get('layers').append(button);
    });
  });
  const item = items.get(selected); get('title').textContent = item.label; get('properties').replaceChildren();
  Object.entries(item.properties || {}).forEach(([name, spec]) => {
    const row = document.createElement('label'); row.className = 'field'; row.textContent = spec.label;
    const input = document.createElement(spec.type === 'choice' ? 'select' : 'input');
    if (spec.type === 'choice') Object.entries(spec.options).forEach(([id, label]) => input.add(new Option(label, id)));
    else input.type = spec.type;
    if (spec.min !== undefined) input.min = spec.min;
    if (spec.max !== undefined) input.max = spec.max;
    input.value = value(item.id, name);
    input.onchange = () => {
      const next = spec.type === 'number' ? Number(input.value) : input.value;
      if (!UIDesign.validValue(spec, next)) { notify('Enter a valid value.'); draw(); return; }
      const key = UIDesign.key(item.id, name);
      if (next === spec.value) draft.delete(key); else draft.set(key, next);
      draw();
    };
    row.append(input); get('properties').append(row);
  });
  const changes = UIDesign.changes(model, draft);
  get('changes').textContent = changes.length ? changes.map(c => `${c.id}.${c.property}: ${c.before} → ${c.after}`).join(' · ') : 'No draft edits';
  for (const id of ['phone', 'desktop']) {
    const preview = get(id); preview.replaceChildren();
    model.items.forEach(part => Object.entries(part.properties || {}).forEach(([name, spec]) => {
      if (spec.css) preview.style.setProperty(spec.css, spec.type === 'number' ? `${value(part.id, name)}px` : value(part.id, name));
    }));
    const card = document.createElement('div'); card.className = 'card';
    const heading = document.createElement('h2'); heading.textContent = value('home', 'heading');
    const text = document.createElement('p'); text.textContent = 'A starting point for your project.';
    const button = document.createElement('button'); button.className = 'sample-button'; button.textContent = 'Continue'; button.onclick = () => notify('Example interaction');
    card.append(heading, text, button); preview.append(card);
  }
}
function download(name, content, type) { const url = URL.createObjectURL(new Blob([content], {type})); const link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
get('export').onclick = () => { const revision = UIDesign.createRevision(model, draft); if (!revision.changes.length) return notify('Make an edit first.'); download('design-revision.json', JSON.stringify(revision, null, 2), 'application/json'); };
get('import').onclick = () => get('file').click();
get('file').onchange = async event => { const file = event.target.files[0]; event.target.value = ''; if (!file) return; try { const next = UIDesign.readRevision(model, JSON.parse(await file.text())); if (draft.size && !confirm('Replace the current draft?')) return; draft = next; draw(); notify('Revision imported.'); } catch (error) { notify(error.message); } };
function updatePrompt() { get('output').value = UIDesign.buildPrompt(model, draft, items.get(selected), get('scope').value, 'all'); }
get('prompt').onclick = () => { updatePrompt(); get('dialog').showModal(); };
get('scope').onchange = updatePrompt;
get('close').onclick = () => get('dialog').close();
get('copy').onclick = async () => { try { await navigator.clipboard.writeText(get('output').value); notify('Prompt copied.'); } catch { get('output').select(); notify('Use your keyboard to copy the selected prompt.'); } };
draw();
