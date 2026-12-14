const assert = require('node:assert/strict');

const ids = [...require('node:fs').readFileSync(require('node:path').join(__dirname, '../dist/index.html'), 'utf8').matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
const elements = new Map();
const classList = () => ({ add() {}, remove() {}, toggle() {} });
const element = (id) => ({
  id, classList: classList(), style: {}, textContent: '', innerHTML: '', value: 'AAA',
  disabled: false, volume: 1, src: '', onclick: null, onchange: null, onsubmit: null,
  addEventListener() {}, focus() {}, select() {}, play() { return Promise.resolve(); }, pause() {},
  requestFullscreen() { return Promise.resolve(); }
});
for (const id of ids) elements.set(id, element(id));

const gradient = { addColorStop() {} };
const context = new Proxy({ createLinearGradient: () => gradient }, { get(target, key) { return key in target ? target[key] : () => {}; }, set(target, key, value) { target[key] = value; return true; } });
elements.get('game').getContext = () => context;

global.innerWidth = 1280;
global.innerHeight = 720;
global.devicePixelRatio = 1;
global.addEventListener = () => {};
global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = () => {};
global.document = {
  fullscreenElement: null,
  querySelector(selector) { return elements.get(selector.replace(/^#/, '')) || null; },
  addEventListener() {},
  exitFullscreen() { return Promise.resolve(); }
};
global.localStorage = { getItem() { return null; }, setItem() {} };
global.window = global;

require('../dist/game.js');

for (const required of ['game', 'startButton', 'objectiveFill', 'rankTitle', 'statAccuracy', 'fameList']) {
  assert.ok(elements.has(required), `Missing required element: ${required}`);
}
assert.match(elements.get('fameList').innerHTML, /AJM/);
console.log('Browser bootstrap smoke test passed.');
