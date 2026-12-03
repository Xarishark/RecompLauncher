const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const beta = fs.readFileSync(path.join(__dirname, '../ui/beta.js'), 'utf8');

// Settings → Report a Problem, loaded from the real file with only what it draws with stubbed.
function ctx() {
  const c = vm.createContext({
    S: { library: {} },
    t: (s) => s, tf: (s) => s, N_: (s) => s, esc: (s) => String(s),
    document: { addEventListener: () => {} },
  });
  c.window = c;
  vm.runInContext(beta, c);
  return c;
}
const group = (title, body) => body;

test('the ROM Manager\'s Report a Bug opens the form about the ROM Manager', () => {
  const c = ctx();
  c.S.reportArea = 'ROM Manager';
  c.window.reportSection(group);
  assert.equal(c.S.betaFb.area, 'ROM Manager');
});

test('the form opened from the ROM Manager has no game picked', () => {
  const c = ctx();
  c.S.betaFb = { kind: 'idea', area: 'Settings', game: 'zelda', sent: true };
  c.S.reportArea = 'ROM Manager';
  c.window.reportSection(group);
  assert.equal(c.S.betaFb.game, '');
});

test('the ROM Manager is a place the form can be about', () => {
  const c = ctx();
  c.S.reportArea = 'ROM Manager';
  const html = c.window.reportSection(group);
  assert.match(html, /<option value="ROM Manager" selected>/);
});
