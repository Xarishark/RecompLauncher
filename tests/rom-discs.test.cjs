const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = fs.readFileSync(path.join(__dirname, '../ui/app.js'), 'utf8');
const fn = (src, name) => src.match(new RegExp(`^function ${name}\\([^]*?^}`, 'm'))[0];

function ctx() {
  const c = vm.createContext({
    tf: (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]),
  });
  vm.runInContext(fn(app, 'discRange'), c);
  return c;
}

test('a whole set of discs reads as its range', () => {
  assert.equal(ctx().discRange([1, 2, 3, 4], 4), 'Discs 1–4');
});

test('a set missing its last disc says how many it has', () => {
  assert.equal(ctx().discRange([1, 2, 3], 4), 'Discs 1–3 of 4');
});

test('a set missing a disc in the middle lists the ones found', () => {
  assert.equal(ctx().discRange([1, 3], 3), 'Discs 1, 3 of 3');
});

test('discs whose names give no count read as their range', () => {
  assert.equal(ctx().discRange([1, 2], 0), 'Discs 1–2');
});

test('one disc of a set says how many it has', () => {
  assert.equal(ctx().discRange([2], 3), 'Disc 2 of 3');
});

test('one disc whose name gives no count claims no set', () => {
  assert.equal(ctx().discRange([2], 0), 'Disc 2');
});
