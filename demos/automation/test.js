'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseCsv, parseDate, stageFor, process: run, report } = require('./run.js');

const today = parseDate('2026-11-29');
const csv = fs.readFileSync(path.join(__dirname, 'invoices.csv'), 'utf8');

test('CSV: quoted field containing a comma stays one cell', () => {
  const rows = parseCsv(csv);
  assert.equal(rows.find(r => r.invoice === 'INV-1003').client, 'Olive & Thread, Ltd.');
});

test('dates: impossible dates are rejected', () => {
  assert.equal(parseDate('2026-13-45'), null);
  assert.equal(parseDate('2026-02-30'), null);
  assert.ok(parseDate('2026-02-28'));
});

test('stages follow days overdue', () => {
  assert.equal(stageFor(-10), null);
  assert.equal(stageFor(-2).n, 0);
  assert.equal(stageFor(4).n, 1);
  assert.equal(stageFor(17).n, 2);
  assert.equal(stageFor(32).n, 3);
  assert.equal(stageFor(60).n, 4);
});

test('sample file: 10 rows give 5 drafts, 2 skipped, 3 errors', () => {
  const res = run(csv, today);
  assert.equal(res.total, 10);
  assert.deepEqual(res.actions.map(a => [a.invoice, a.daysOverdue, a.stage.n]), [
    ['INV-1005', 60, 4], ['INV-1004', 32, 3], ['INV-1003', 17, 2], ['INV-1002', 4, 1], ['INV-1001', -2, 0],
  ]);
  assert.deepEqual(res.skipped.map(s => s.invoice).sort(), ['INV-1006', 'INV-1007']);
  assert.equal(res.errors.length, 3);
});

test('bad rows are reported, never guessed', () => {
  const res = run(csv, today);
  const byInv = Object.fromEntries(res.errors.map(e => [e.invoice + ':' + e.line, e.errs.join(';')]));
  assert.match(byInv['INV-1008:9'], /missing amount/);
  assert.match(byInv['INV-1009:10'], /invalid due_date/);
  assert.match(byInv['INV-1002:11'], /duplicate/);
});

test('drafts carry the exact amount and invoice number, and one dated ask', () => {
  const res = run(csv, today);
  const m = res.actions.find(a => a.invoice === 'INV-1003').message;
  assert.match(m, /INV-1003/);
  assert.match(m, /2300\.00 EUR/);
  assert.match(m, /17 days overdue/);
  assert.match(m, /by 2026-12-04/);
});

test('report totals overdue per currency and excludes not-yet-due', () => {
  const md = report(run(csv, today), today);
  assert.match(md, /1580\.50 USD/);   // 150 + 980 + 450.50; INV-1001 is not overdue yet
  assert.match(md, /2300\.00 EUR/);
});
