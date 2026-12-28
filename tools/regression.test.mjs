import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const calc = createRequire(import.meta.url)('../calc.js');

test('January take-home must reach target, including PIT rounding', () => {
  const solve=amountGrosze=>calc.calculatePayroll({direction:'netto',amountGrosze});
  const r=solve(578391);
  assert.equal(r.monthly.brutto,800000);
  assert.equal(calc.calculatePayroll({amountGrosze:r.monthly.brutto}).monthly.netto,578391);
  const max=calc.calculatePayroll({amountGrosze:50000000}).monthly.netto;
  assert.ok(solve(max).monthly.netto>=max);
  for(const n of [max+1,50000000]) assert.equal(solve(n).unreachable,true);
});
