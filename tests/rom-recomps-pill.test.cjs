const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = fs.readFileSync(path.join(__dirname, '../ui/app.js'), 'utf8');
const fn = (name) => app.match(new RegExp(`^(?:async )?function ${name}\\([^]*?^}`, 'm'))[0];

// The ROM Manager's recomps pill and what pressing it does, from the real file. The game's
// versions (verGroup) and the one you'd play (leadOf) are the real ones too.
function ctx({ library = {} } = {}) {
  const c = vm.createContext({
    S: { library },
    t: (s) => s, esc: (s) => String(s),
    tn: (n, one, many) => (n === 1 ? one : many.replace('{n}', n)),
    devOf: (a) => (a.dev ? { name: a.dev } : null),
    CSS: { escape: (s) => s },
    setTimeout,
  });
  c.groups = new Map();
  c.verGroup = (a) => c.groups.get(a.title) || null;
  vm.runInContext(`${fn('leadOf')}\n${fn('romRecompsPill')}\n${fn('openRomRecomps')}`, c);
  return c;
}
const A = { id: 'gow-a', name: 'God of War', title: 'gow', dev: 'Team A' };
const B = { id: 'gow-b', name: 'God of War', title: 'gow', author: 'someone' };

test('several recomps show as one pill with how many, not their names', () => {
  const c = ctx();
  c.groups.set('gow', { id: 'gow', pick: 'gow-b', list: [A, B] });
  const html = c.romRecompsPill([A, B]);
  assert.match(html, />2 recomps<\/button>$/);
  assert.match(html, /title="God of War · Team A\nGod of War · someone"/);
});

test('the pill opens the recommended version when none is installed', () => {
  const c = ctx();
  c.groups.set('gow', { id: 'gow', pick: 'gow-b', list: [A, B] });
  assert.match(c.romRecompsPill([A, B]), /data-id="gow-b" data-n="2"/);
});

test('the pill opens the version you have installed over the recommended one', () => {
  const c = ctx({ library: { 'gow-a': { last_played: 5 } } });
  c.groups.set('gow', { id: 'gow', pick: 'gow-b', list: [A, B] });
  assert.match(c.romRecompsPill([A, B]), /data-id="gow-a"/);
});

test('one recomp says 1 recomp and opens it', () => {
  const c = ctx();
  assert.match(c.romRecompsPill([A]), /data-id="gow-a" data-n="1"[^>]*>1 recomp<\/button>$/);
});

test('no recomp says so', () => {
  assert.match(ctx().romRecompsPill([]), /No recomp found/);
});

test('with several recomps, pressing it opens the game page with the versions menu', async () => {
  const c = ctx();
  const went = [], menus = [];
  c.go = (view, id) => went.push([view, id]);
  c.verMenu = (el) => menus.push(el);
  const pill = { id: 'pill' };
  c.document = { querySelector: (q) => (q.includes('data-id="gow-b"') ? pill : null) };
  await c.openRomRecomps('gow-b', 2);
  assert.deepEqual(went, [['game', 'gow-b']]);
  assert.deepEqual(menus, [pill]);
});

test('with one recomp, pressing it opens its page and no menu', async () => {
  const c = ctx();
  const menus = [];
  c.go = () => {};
  c.verMenu = (el) => menus.push(el);
  c.document = { querySelector: () => ({}) };
  await c.openRomRecomps('gow-a', 1);
  assert.deepEqual(menus, []);
});
