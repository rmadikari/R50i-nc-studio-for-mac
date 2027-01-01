import { createViewer } from './bud3d.js';

const api = window.api, $ = s => document.querySelector(s);
const viewer = createViewer($('#stage'));
const MODE_COLORS = { NoiseCanceling: '#7c5cff', Transparency: '#008f8a', Normal: '#d9620b' };
const MAIN = ['ambientSoundMode', 'noiseCancelingMode', 'manualNoiseCanceling', 'manualTransparency', 'presetEqualizerProfile', 'volumeAdjustments'];

let models = [], index = 0, address = null, settings = {}, values = {}, ticket = 0, busy = false;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const words = s => String(s).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
const label = (id, option) => {
  const s = settings[id].setting, i = s.options.indexOf(option);
  return s.localizedOptions?.[i] ?? words(option);
};
const status = text => { $('#status').textContent = text; };
const percent = v => { const [a, b] = String(v).split('/').map(Number); return b ? `${Math.round(a / b * 100)}%` : v; };

function segmented(box, names, selected, pick) {
  box.className = 'seg';
  const pill = el('i');
  const buttons = names.map((name, i) => el('button', { textContent: name, onclick: () => pick(i) }));
  box.replaceChildren(pill, ...buttons);
  const move = i => {
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    pill.hidden = i < 0;
    pill.style.width = `calc((100% - 4px)/${names.length})`;
    pill.style.transform = `translateX(${Math.max(i, 0) * 100}%)`;
  };
  move(selected);
  return move;
}

async function apply(id, value) {
  if (busy) { render(); return; }
  busy = true;
  const mine = ticket, before = values[id];
  values[id] = value;
  render();
  try {
    const fresh = await api.set(id, value);
    if (mine === ticket) Object.assign(values, fresh);
  } catch (error) {
    if (mine === ticket) { values[id] = before; status(`Could not change that: ${error.message}`); }
  }
  busy = false;
  if (mine === ticket) render();
}

function toggleControl(id) {
  const button = el('button', { textContent: values[id] ? 'On' : 'Off', onclick: () => apply(id, !values[id]) });
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-checked', !!values[id]);
  button.setAttribute('aria-label', words(id));
  return button;
}

function selectControl(id) {
  const optional = settings[id].type !== 'select';
  const select = el('select', { onchange: () => apply(id, select.value) },
    ...(optional ? [el('option', { value: '', textContent: 'Choose' })] : []),
    ...settings[id].setting.options.map(o => el('option', { value: o, textContent: label(id, o) })));
  select.value = values[id] ?? '';
  select.setAttribute('aria-label', words(id));
  return select;
}

function rangeControl(id) {
  const { start, end, step } = settings[id].setting;
  const out = el('b', { textContent: values[id] ?? start });
  const input = el('input', { type: 'range', min: start, max: end, step, value: values[id] ?? start,
    oninput: () => { out.textContent = input.value; }, onchange: () => apply(id, Number(input.value)) });
  input.setAttribute('aria-label', words(id));
  return el('div', { className: 'row' }, input, out);
}

function listeningCard() {
  if (!settings.ambientSoundMode) return null;
  const stack = el('div', { className: 'stack' }, el('h2', { textContent: 'Listening mode' }));
  const add = id => {
    if (!settings[id]) return;
    const options = settings[id].setting.options, box = el('div');
    segmented(box, options.map(o => label(id, o)), options.indexOf(values[id]), i => apply(id, options[i]));
    stack.append(box);
  };
  add('ambientSoundMode');
  const mode = values.ambientSoundMode;
  if (mode === 'NoiseCanceling') {
    add('noiseCancelingMode');
    if (settings.manualNoiseCanceling && !['Adaptive', 'MultiScene'].includes(values.noiseCancelingMode)) {
      stack.append(el('h2', { textContent: 'Strength' }),
        settings.manualNoiseCanceling.type === 'i32Range' ? rangeControl('manualNoiseCanceling') : selectControl('manualNoiseCanceling'));
    }
  }
  if (mode === 'Transparency' && settings.manualTransparency?.type === 'i32Range')
    stack.append(el('h2', { textContent: 'Transparency level' }), rangeControl('manualTransparency'));
  return el('section', { className: 'card' }, stack);
}

function equalizerCard() {
  const eq = settings.volumeAdjustments?.setting;
  if (!eq) return null;
  const stack = el('div', { className: 'stack' }, el('h2', { textContent: 'Equalizer' }));
  if (settings.presetEqualizerProfile) stack.append(selectControl('presetEqualizerProfile'));
  const scale = 10 ** eq.fractionDigits;
  const bands = [...(values.volumeAdjustments ?? eq.bandHz.map(() => 0))];
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.id = 'curve'; svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true'); path.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(path);
  const draw = () => {
    const n = bands.length;
    const points = bands.map((v, i) => [(i + 0.5) * 100 / n, 100 - (v - eq.min) / (eq.max - eq.min) * 100]);
    path.setAttribute('d', points.map((p, i) => {
      if (!i) return `M${p}`;
      const mid = (points[i - 1][0] + p[0]) / 2;
      return `C${mid},${points[i - 1][1]} ${mid},${p[1]} ${p}`;
    }).join(' '));
  };
  const sliders = el('div', { className: 'eq' });
  sliders.style.setProperty('--n', bands.length);
  eq.bandHz.forEach((hz, i) => {
    const input = el('input', { type: 'range', min: eq.min, max: eq.max, step: 1, value: bands[i],
      oninput: () => { bands[i] = Number(input.value); input.title = (bands[i] / scale) + ' dB'; draw(); },
      onchange: () => apply('volumeAdjustments', bands) });
    input.setAttribute('aria-label', `${hz} hertz`);
    sliders.append(el('label', {}, input, hz >= 1000 ? `${hz / 1000}k` : String(hz)));
  });
  draw();
  stack.append(svg, sliders);
  return el('section', { className: 'card' }, stack);
}

function moreCard() {
  const controls = { toggle: toggleControl, select: selectControl, optionalSelect: selectControl, i32Range: rangeControl };
  const rows = Object.keys(settings)
    .filter(id => !MAIN.includes(id) && controls[settings[id].type])
    .map(id => el('div', { className: 'row' }, el('span', { textContent: words(id) }), controls[settings[id].type](id)));
  if (!rows.length) return null;
  const open = $('#more')?.open ?? false;
  return el('section', { className: 'card' },
    el('details', { id: 'more', open }, el('summary', { textContent: 'More settings' }), el('div', { className: 'stack' }, ...rows)));
}

function render() {
  const color = MODE_COLORS[values.ambientSoundMode] ?? '#7c5cff';
  if (document.body.style.getPropertyValue('--m') !== color) {
    document.body.style.setProperty('--m', color);
    viewer.color(color);
    const ripple = $('#ripple');
    ripple.classList.remove('go'); ripple.getBoundingClientRect(); ripple.classList.add('go');
  }
  const batteries = [['batteryLevel', 'Battery'], ['batteryLevelLeft', 'Left'], ['batteryLevelRight', 'Right'], ['caseBatteryLevel', 'Case']]
    .filter(([id]) => values[id] != null)
    .map(([id, name]) => el('span', { textContent: `${name} ${percent(values[id])}` }));
  $('#battery').replaceChildren(...batteries);
  const scroll = scrollY;
  $('#controls').replaceChildren(...[listeningCard(), equalizerCard(), moreCard()].filter(Boolean));
  scrollTo(0, scroll);
}

async function load(i) {
  const mine = ++ticket;
  index = i; settings = {}; values = {};
  const [name, , style] = models[i];
  $('#name').textContent = name;
  [...$('#models').children].forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.i) === i));
  viewer.show(style);
  render();
  status(address ? 'Connecting' : 'Loading demo');
  try {
    const device = await api.connect(i, address);
    if (mine !== ticket) return;
    ({ settings, values } = device);
    status(device.demo ? 'Demo mode: this is not your device' : 'Connected');
    render();
  } catch (error) {
    if (mine === ticket) status(`Could not connect: ${error.message}`);
  }
}

function showKind(kind) {
  const list = models.map((m, i) => [m, i]).filter(([m]) => m[3] === kind);
  $('#models').replaceChildren(...list.map(([m, i]) => {
    const button = el('button', { textContent: m[0], onclick: () => { address = null; load(i); } });
    button.dataset.i = i;
    return button;
  }));
  address = null;
  load(list[0][1]);
}

$('#connect').onclick = async () => {
  const picker = $('#picker'), list = $('#devices');
  picker.hidden = !picker.hidden;
  if (picker.hidden) return;
  list.textContent = 'Looking for paired devices';
  try {
    const devices = await api.bluetooth();
    if (!devices.length) { list.textContent = `Pair your ${models[index][0]} in Bluetooth settings first.`; return; }
    list.replaceChildren(el('p', { textContent: `Which one is your ${models[index][0]}?` }),
      ...devices.map(d => el('button', { textContent: d.name, onclick: () => { picker.hidden = true; address = d.address; load(index); } })));
  } catch (error) {
    list.textContent = `Could not list devices: ${error.message}`;
  }
};

models = await api.models();
const kinds = ['Earbuds', 'Headphones'];
const moveKind = segmented($('#kind'), kinds, 0, i => { moveKind(i); showKind(kinds[i]); });
showKind('Earbuds');
