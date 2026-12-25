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
      button.onclick = () => {
        chooseItem(item.id, activeDevice, true, item.id === selected ? selectedInstance : undefined);
        get('layers').querySelector('[aria-current=true]')?.focus();
      };
      get('layers').append(button);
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
  canvas.style.setProperty('--canvas-dot', value('canvas-color', 'dot'));
  const changes = UIDesign.changes(model, draft);
  get('changes').textContent = changes.length ? changes.map(c => `${c.id}.${c.property}: ${c.before} → ${c.after}`).join(' · ') : 'No draft edits';
  for (const id of ['phone', 'tablet', 'desktop', 'wide']) {
    const preview = get(id);
    model.items.forEach(part => Object.entries(part.properties || {}).forEach(([name, spec]) => {
      if (spec.css) preview.style.setProperty(spec.css, spec.type === 'number' ? `${value(part.id, name)}px` : value(part.id, name));
    }));
    if (!preview.firstElementChild) {
      const card = document.createElement('div'); card.className = 'card'; card.dataset.instance = 'sample-card'; card.dataset.instanceName = 'Example card';
      const heading = document.createElement('h2');
      const text = document.createElement('p'); text.textContent = 'A starting point for your project.';
      const button = document.createElement('button'); button.className = 'sample-button'; button.dataset.instance = 'sample-action'; button.dataset.instanceName = 'Example action'; button.textContent = 'Continue'; button.onclick = () => notify('Example interaction');
      card.append(heading, text, button); preview.append(card);
    }
    preview.querySelector('h2').textContent = value('home', 'heading');
  }
  updateSelection();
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

// Pan the preview canvas without intercepting the forms inside its frames.
const previewFrames = document.querySelector('.previews');
const canvas = document.createElement('div');
canvas.className = 'preview-canvas';
canvas.tabIndex = 0;
canvas.setAttribute('role', 'group');
canvas.setAttribute('aria-label', 'Preview canvas');
const toolbar = document.createElement('div');
toolbar.className = 'canvas-toolbar';
const reset = document.createElement('button');
reset.type = 'button';
reset.textContent = 'Reset view';
toolbar.setAttribute('role', 'group');
toolbar.setAttribute('aria-label', 'Canvas controls');
const viewMenu = document.createElement('details');
viewMenu.className = 'workbench-view-menu';
const viewSummary = document.createElement('summary');
viewSummary.textContent = 'View';
viewMenu.append(viewSummary, toolbar);
document.querySelector('body > header').append(viewMenu);
toolbar.append(reset);
previewFrames.before(canvas);
canvas.append(previewFrames);

let offsetX = 0;
let offsetY = 0;
let zoom = 1;
let drag;
function positionCanvas(x, y) {
  offsetX = x;
  offsetY = y;
  canvas.style.setProperty('--pan-x', x + 'px');
  canvas.style.setProperty('--pan-y', y + 'px');
}
const zoomControls = document.createElement('div');
zoomControls.className = 'canvas-zoom-controls';
const zoomLevel = document.createElement('output');
zoomLevel.setAttribute('aria-label', 'Canvas zoom');
zoomLevel.hidden = true;
zoomLevel.textContent = '100%';

function changeZoom(nextZoom, clientX, clientY) {
  const next = Math.min(3, Math.max(0.015, nextZoom));
  const frame = previewFrames.getBoundingClientRect();
  const x = clientX - frame.left;
  const y = clientY - frame.top;
  positionCanvas(offsetX + x * (1 - next / zoom), offsetY + y * (1 - next / zoom));
  zoom = next;
  updateZoom();
}

function zoomButton(text, label, factor) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', () => {
    const bounds = canvas.getBoundingClientRect();
    changeZoom(zoom * factor, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
  });
  return button;
}

zoomControls.append(zoomButton('−', 'Zoom out', 1 / 1.2), zoomLevel, zoomButton('+', 'Zoom in', 1.2));
document.body.append(zoomControls);
canvas.addEventListener('wheel', event => {
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
  changeZoom(zoom * Math.exp(-event.deltaY * unit * 0.002), event.clientX, event.clientY);
}, { passive: false });

function resetCanvas() {
  zoom = 1;
  updateZoom();
  positionCanvas(0, 0);
}
reset.addEventListener('click', resetCanvas);

function fitCanvas(targets = visibleArtboards()) {
  const bounds = canvas.getBoundingClientRect();
  const origin = previewFrames.getBoundingClientRect();
  const frames = targets.map(frame => frame.getBoundingClientRect());
  const left = Math.min(...frames.map(frame => frame.left));
  const top = Math.min(...frames.map(frame => frame.top));
  const width = (Math.max(...frames.map(frame => frame.right)) - left) / zoom;
  const height = (Math.max(...frames.map(frame => frame.bottom)) - top) / zoom;
  if (!width || !height || bounds.width <= 40 || bounds.height <= 40) return;
  const next = Math.min(1, (bounds.width - 40) / width, (bounds.height - 40) / height);
  const x = offsetX + bounds.left + (bounds.width - width * next) / 2 - origin.left - (left - origin.left) * next / zoom;
  const y = offsetY + bounds.top + (bounds.height - height * next) / 2 - origin.top - (top - origin.top) * next / zoom;
  zoom = next;
  updateZoom();
  positionCanvas(x, y);
}

const fit = document.createElement('button');
fit.type = 'button';
fit.textContent = 'Fit';
fit.setAttribute('aria-label', 'Fit visible previews');
fit.addEventListener('click', () => fitCanvas());
toolbar.insertBefore(fit, reset);

const layout = document.querySelector('main');
const viewControls = document.createElement('div');
viewControls.className = 'canvas-view-controls';
toolbar.append(viewControls);

function addViewToggle(label, active, onToggle) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-pressed', String(active));
  button.addEventListener('click', () => {
    const next = button.getAttribute('aria-pressed') !== 'true';
    onToggle(next);
    button.setAttribute('aria-pressed', String(next));
  });
  viewControls.append(button);
  return button;
}

const layersToggle = addViewToggle('Layers', true, visible => {
  layout.classList.toggle('hide-layers', !visible);
});
const propertiesToggle = addViewToggle('Properties', true, visible => {
  layout.classList.toggle('hide-properties', !visible);
});

const devices = ['phone', 'tablet', 'desktop', 'wide'].map(id => ({
  id,
  frame: document.getElementById(id).closest('article'),
}));
for (const device of devices) {
  const label = device.frame.querySelector('.artboard-label');
  device.toggle = addViewToggle(label.firstChild.textContent.trim(), true, visible => {
    device.frame.hidden = !visible;
    if (device === activeDevice && !visible) activeDevice = devices.find(other => !other.frame.hidden);
    updateSelection();
    for (const { frame, toggle } of devices) {
      toggle.disabled = !frame.hidden && devices.every(other => other.frame === frame || other.frame.hidden);
    }
    fitSelection();
  });
}

const focusToggle = addViewToggle('Focus canvas', false, focused => {
  document.body.classList.toggle('canvas-focused', focused);
  focusToggle.textContent = focused ? 'Exit focus' : 'Focus canvas';
  layersToggle.disabled = focused;
  propertiesToggle.disabled = focused;
  fitSelection();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('canvas-focused')) {
    focusToggle.click();
    focusToggle.focus();
  }
});

canvas.addEventListener('pointerdown', event => {
  const background = !event.target.closest('.previews article');
  if (drag || (event.button !== 1 && (event.button !== 0 || !background))) return;
  event.preventDefault();
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX - offsetX, y: event.clientY - offsetY };
  canvas.classList.add('is-panning');
});
canvas.addEventListener('pointermove', event => {
  if (drag?.id === event.pointerId) positionCanvas(event.clientX - drag.x, event.clientY - drag.y);
});
canvas.addEventListener('lostpointercapture', event => {
  if (drag?.id !== event.pointerId) return;
  drag = undefined;
  canvas.classList.remove('is-panning');
});
canvas.addEventListener('keydown', event => {
  if (event.target !== canvas) return;
  const step = event.shiftKey ? 120 : 30;
  const directions = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  const direction = directions[event.key];
  if (!Array.isArray(direction)) return;
  event.preventDefault();
  positionCanvas(offsetX + direction[0], offsetY + direction[1]);
});

const screen = model.preview[0];
document.querySelector('.screen-column-label').textContent = screen.label;
let activeDevice = devices[0];
let selectedInstance;
let inspecting = true;
let overview = false;
const breadcrumb = document.createElement('span');
breadcrumb.className = 'canvas-breadcrumb';
breadcrumb.setAttribute('aria-live', 'polite');
document.querySelector('main > aside').prepend(breadcrumb);
const detail = document.createElement('p');
detail.className = 'selection-detail';
get('title').after(detail);

const fitItem = document.createElement('button');
fitItem.type = 'button';
fitItem.textContent = 'Fit selection';
fitItem.addEventListener('click', fitSelection);
fit.after(fitItem);

function visibleArtboards() {
  return [document.querySelector('.screen-column')];
}

function selectedComponent() {
  if (selectedInstance) return [...activeDevice.frame.querySelectorAll('[data-instance]')].find(element => element.dataset.instance === selectedInstance);
  const selector = {
    button: '.login-submit, .sample-button',
    field: '.login-field',
    card: '.card',
    'login-form': '.login-card',
  }[selected];
  return selector ? activeDevice.frame.querySelector(selector) : null;
}

function fitSelection() {
  fitCanvas([selectedComponent() ?? activeDevice.frame]);
}

function chooseItem(id, device, jump = false, instance) {
  selected = id;
  selectedInstance = instance;
  activeDevice = device;
  draw();
  if (jump) fitSelection();
}

function updateSelection() {
  const item = items.get(selected);
  const label = activeDevice.frame.querySelector('.artboard-label');
  const deviceName = label.firstChild.textContent.trim();
  breadcrumb.textContent = screen.label + ' / ' + deviceName + (selected === screen.id ? '' : ' / ' + item.label);
  const component = selectedComponent();
  if (component?.dataset.instanceName && selectedInstance) {
    const bounds = component.getBoundingClientRect();
    const name = component.dataset.instanceName;
    breadcrumb.textContent += ' / ' + name;
    detail.textContent = name + ' · ' + Math.round(bounds.width / zoom) + ' × ' + Math.round(bounds.height / zoom) + ' px';
  } else {
    detail.textContent = model.levels[item.level] + ' · ' + label.textContent.trim();
  }
  for (const { frame } of devices) {
    frame.querySelector('.artboard-label').setAttribute('aria-pressed', String(frame === activeDevice.frame));
    frame.querySelector('.selected-component')?.classList.remove('selected-component');
  }
  selectedComponent()?.classList.toggle('selected-component', inspecting);
  syncInteraction();
}

function syncInteraction() {
  canvas.classList.toggle('is-inspecting', inspecting);
  canvas.classList.toggle('is-overview', overview);
  canvas.querySelectorAll('.preview').forEach(frame => {
    frame.inert = inspecting || overview;
  });
  previewFrames.inert = overview;
}

function updateZoom() {
  canvas.style.setProperty('--canvas-zoom', zoom);
  const level = Math.ceil(Math.log2(1 / zoom));
  canvas.style.setProperty('--dot-spacing', 18 * zoom * 2 ** level + 'px');
  if (zoom <= 0.08) overview = true;
  if (zoom > 0.10) overview = false;
  zoomLevel.textContent = Math.round(zoom * 100) + '%';
  syncInteraction();
}

const designControls = document.createElement('div');
designControls.className = 'header-design-controls';
designControls.setAttribute('role', 'group');
designControls.setAttribute('aria-label', 'Design preview appearance');
viewMenu.before(designControls);

function addDesignSwitch(label, initiallyOn, onLabel, offLabel, apply) {
  const button = addViewToggle(label, initiallyOn, on => {
    apply(on);
    state.textContent = on ? onLabel : offLabel;
  });
  button.setAttribute('aria-label', label === 'Theme' ? 'Dark design' : 'RTL design');
  const state = document.createElement('span');
  state.className = 'design-switch-state';
  state.setAttribute('aria-hidden', 'true');
  state.textContent = initiallyOn ? onLabel : offLabel;
  button.append(state);
  designControls.append(button);
}

addDesignSwitch('Theme', true, 'Dark', 'Light', dark => {
  previewFrames.classList.toggle('light-design', !dark);
});
addDesignSwitch('RTL', false, 'On', 'Off', rtl => {
  for (const { frame } of devices) frame.querySelector('.preview').dir = rtl ? 'rtl' : 'ltr';
});

const mode = addViewToggle('Inspect', true, active => {
  inspecting = active;
  mode.textContent = active ? 'Inspect' : 'Interact';
  updateSelection();
});

for (const device of devices) {
  device.frame.querySelector('.artboard-label').addEventListener('click', () => {
    chooseItem(screen.id, device);
  });
  const hit = document.createElement('button');
  hit.type = 'button';
  hit.className = 'inspect-target';
  hit.setAttribute('aria-label', 'Inspect ' + device.frame.querySelector('.artboard-label').textContent.trim());
  device.frame.append(hit);
  hit.addEventListener('click', event => {
    let match = screen.id;
    let instance;
    for (const [selector, id] of [
      ['.login-submit, .sample-button', 'button'], ['.login-field', 'field'],
      ['.login-card', 'login-form'], ['.card', 'card'],
    ]) {
      if (!items.has(id)) continue;
      const hitComponent = [...device.frame.querySelectorAll(selector)].find(element => {
        const rect = element.getBoundingClientRect();
        return event.clientX >= rect.left && event.clientX <= rect.right &&
          event.clientY >= rect.top && event.clientY <= rect.bottom;
      });
      if (event.detail && hitComponent) {
        match = id;
        instance = hitComponent.dataset.instance;
        break;
      }
    }
    chooseItem(match, device, false, instance);
  });
}

function installDrawer(panel, side, toggle) {
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.className = 'drawer-handle ' + side;
  handle.setAttribute('aria-label', 'Toggle or resize ' + panel);
  const drawer = layout.querySelector(side === 'left' ? 'nav' : 'aside');
  drawer.id ||= 'properties-drawer';
  handle.setAttribute('aria-controls', drawer.id);
  handle.setAttribute('aria-expanded', toggle.getAttribute('aria-pressed'));
  toggle.setAttribute('aria-controls', drawer.id);
  toggle.addEventListener('click', () => handle.setAttribute('aria-expanded', toggle.getAttribute('aria-pressed')));
  function closeDrawer(event) {
    if (event.key !== 'Escape' || toggle.getAttribute('aria-pressed') !== 'true' || toggle.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    toggle.click();
    handle.focus();
  }
  drawer.addEventListener('keydown', closeDrawer);
  handle.addEventListener('keydown', closeDrawer);
  handle.textContent = '⋮';
  canvas.before(handle);
  let width = side === 'left' ? 184 : 248;
  let start;
  let moved = false;
  const direction = side === 'left' ? 1 : -1;
  function resize(next) {
    if (next < 125) {
      if (toggle.getAttribute('aria-pressed') === 'true') toggle.click();
      return;
    }
    width = Math.min(360, Math.max(140, next));
    layout.style.setProperty('--drawer-' + side, width + 'px');
    if (toggle.getAttribute('aria-pressed') === 'false') toggle.click();
  }
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    start = { x: event.clientX, width: toggle.getAttribute('aria-pressed') === 'true' ? width : 85 };
    moved = false;
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', event => {
    if (!start) return;
    const distance = (event.clientX - start.x) * direction;
    if (Math.abs(distance) < 5 && !moved) return;
    moved = true;
    resize(start.width + distance);
  });
  handle.addEventListener('lostpointercapture', () => { start = undefined; });
  handle.addEventListener('click', event => {
    if (!moved || event.detail === 0) toggle.click();
    moved = false;
  });
  handle.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    resize(width + (event.key === 'ArrowRight' ? 20 : -20) * direction);
  });
}

installDrawer('Layers', 'left', layersToggle);
installDrawer('Properties', 'right', propertiesToggle);

function draftValue(item, name, next) {
  const spec = item.properties[name];
  if (!UIDesign.validValue(spec, next)) return false;
  const key = UIDesign.key(item.id, name);
  if (next === spec.value) draft.delete(key); else draft.set(key, next);
  draw();
  return true;
}
initDesignLibrary({ model, value, draftValue, renderComponent(host) {
  const example = get('phone').firstElementChild.cloneNode(true);
  example.querySelector('button').addEventListener('click', () => notify('Example interaction'));
  host.append(example);
} });

draw();
requestAnimationFrame(() => fitSelection());
