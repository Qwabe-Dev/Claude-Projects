const test = require('node:test'), assert = require('node:assert');
const { waitChance, plan, agentsFor } = require('./erlang.js');

// Direct factorial form of Erlang C, as an independent check.
function direct(n, a) {
  let term = 1, sum = 1;
  for (let k = 1; k < n; k++) { term *= a / k; sum += term; }
  const top = term * a / n * n / (n - a);
  return top / (sum + top);
}
test('matches the direct formula', () => {
  for (const [n, a] of [[1, .5], [7, 5.37], [14, 10], [40, 33]]) assert.ok(Math.abs(waitChance(n, a) - direct(n, a)) < 1e-10);
});
test('one agent: chance of waiting equals how busy they are', () => assert.ok(Math.abs(waitChance(1, .6) - .6) < 1e-12));
test('too few agents is never stable', () => assert.equal(plan(120, 161, 5, 60).stable, false));
test('agentsFor returns the smallest team that meets the target', () => {
  const n = agentsFor(120, 161, 60, .97);
  assert.ok(plan(120, 161, n, 60).level >= .97 && plan(120, 161, n - 1, 60).level < .97);
});
test('agrees with a simulated queue', () => {
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, ex = m => -Math.log(rnd()) * m;
  const free = Array(7).fill(0); let t = 0, ok = 0; const N = 400000;
  for (let i = 0; i < N; i++) { t += ex(30); const k = free.indexOf(Math.min(...free)), start = Math.max(t, free[k]); if (start - t <= 60) ok++; free[k] = start + ex(161); }
  assert.ok(Math.abs(ok / N - plan(120, 161, 7, 60).level) < .01);
});
