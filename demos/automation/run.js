// Demo automation: invoice export (CSV) -> overdue report + staged reminder drafts.
// Zero dependencies. Usage: node run.js [--today=YYYY-MM-DD] [--in=invoices.csv] [--out=out]
'use strict';
const fs = require('node:fs');
const path = require('node:path');

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(v => v.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some(v => v.trim() !== '')) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  return rows.slice(1).map((r, i) => Object.assign({ _line: i + 2 }, Object.fromEntries(head.map((h, j) => [h, (r[j] || '').trim()]))));
}

function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return (d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]) ? d : null;
}
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const fmt = d => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);

// Stage rules: tone escalates with lateness.
function stageFor(daysOverdue) {
  if (daysOverdue < -3) return null;                 // not due soon
  if (daysOverdue <= 0) return { n: 0, name: 'Heads-up', next: 4 };
  if (daysOverdue <= 7) return { n: 1, name: 'Nudge', next: 7 };
  if (daysOverdue <= 21) return { n: 2, name: 'Reminder', next: 7 };
  if (daysOverdue <= 45) return { n: 3, name: 'Firm', next: 10 };
  return { n: 4, name: 'Final', next: 7 };
}

function validate(r) {
  const errs = [];
  for (const f of ['invoice', 'client', 'contact', 'amount', 'currency', 'due_date', 'status']) if (!r[f]) errs.push(`missing ${f}`);
  const amount = Number(r.amount);
  if (r.amount && !(amount > 0)) errs.push(`invalid amount "${r.amount}"`);
  const due = parseDate(r.due_date);
  if (r.due_date && !due) errs.push(`invalid due_date "${r.due_date}" (expected YYYY-MM-DD)`);
  if (r.status && !['paid', 'unpaid'].includes(r.status.toLowerCase())) errs.push(`unknown status "${r.status}"`);
  return { errs, amount, due };
}

function draft(inv, today) {
  const money = `${inv.amount.toFixed(2)} ${inv.currency}`;
  const by = fmt(addDays(today, 5));
  const subject = `Invoice ${inv.invoice} — ${money}`;
  const bodies = {
    0: `Hi ${inv.contact},\n\nA quick heads-up that invoice ${inv.invoice} for ${money} is due on ${fmt(inv.due)}.\n\nPayment details are on the invoice. Let me know if you need anything from me to process it.\n\nThanks,`,
    1: `Hi ${inv.contact},\n\nInvoice ${inv.invoice} for ${money} was due on ${fmt(inv.due)} and I don't see the payment yet. It may simply have been missed.\n\nCould you let me know when it will be paid? Payment details are on the invoice.\n\nThanks,`,
    2: `Hi ${inv.contact},\n\nInvoice ${inv.invoice} for ${money} is now ${inv.daysOverdue} days overdue (due ${fmt(inv.due)}).\n\nPlease arrange payment by ${by}, or reply with the date it will be paid.\n\nThanks,`,
    3: `Dear ${inv.contact},\n\nInvoice ${inv.invoice} for ${money} is ${inv.daysOverdue} days overdue (due ${fmt(inv.due)}).\n\nPlease pay by ${by}. If there is a problem with the invoice, tell me now so we can resolve it.\n\nRegards,`,
    4: `Dear ${inv.contact},\n\nThis is a final notice for invoice ${inv.invoice} for ${money}, ${inv.daysOverdue} days overdue (due ${fmt(inv.due)}).\n\nPlease pay in full by ${by}. If I don't hear from you by then, I will decide on next steps.\n\nRegards,`,
  };
  return `Subject: ${subject}\nTo: ${inv.contact} (${inv.client})\n\n${bodies[inv.stage.n]}\n`;
}

function process(csvText, today) {
  const rows = parseCsv(csvText);
  const actions = [], errors = [], skipped = [];
  const seen = new Set();
  for (const r of rows) {
    const { errs, amount, due } = validate(r);
    if (r.invoice && seen.has(r.invoice)) errs.push(`duplicate invoice ${r.invoice}`);
    if (errs.length) { errors.push({ line: r._line, invoice: r.invoice || '(none)', errs }); continue; }
    seen.add(r.invoice);
    if (r.status.toLowerCase() === 'paid') { skipped.push({ invoice: r.invoice, why: 'paid' }); continue; }
    const daysOverdue = daysBetween(due, today);
    const stage = stageFor(daysOverdue);
    if (!stage) { skipped.push({ invoice: r.invoice, why: `not due for ${-daysOverdue} days` }); continue; }
    const inv = { invoice: r.invoice, client: r.client, contact: r.contact, amount, currency: r.currency.toUpperCase(), due, daysOverdue, stage };
    inv.nextFollowUp = fmt(addDays(today, stage.next));
    inv.message = draft(inv, today);
    actions.push(inv);
  }
  actions.sort((a, b) => b.daysOverdue - a.daysOverdue);
  return { actions, errors, skipped, total: rows.length };
}

function report(res, today) {
  const totals = {};
  for (const a of res.actions) if (a.daysOverdue > 0) totals[a.currency] = (totals[a.currency] || 0) + a.amount;
  const totalStr = Object.entries(totals).map(([c, v]) => `${v.toFixed(2)} ${c}`).join(', ') || 'none';
  let md = `# Invoice follow-up report — ${fmt(today)}\n\n`;
  md += `Rows read: ${res.total} · Reminders drafted: ${res.actions.length} · Skipped: ${res.skipped.length} · Rows with errors: ${res.errors.length}\n\n`;
  md += `Total overdue: ${totalStr}\n\n`;
  md += `| Invoice | Client | Amount | Due | Days overdue | Stage | Next follow-up |\n|---|---|---|---|---|---|---|\n`;
  for (const a of res.actions) md += `| ${a.invoice} | ${a.client} | ${a.amount.toFixed(2)} ${a.currency} | ${fmt(a.due)} | ${a.daysOverdue} | ${a.stage.n} — ${a.stage.name} | ${a.nextFollowUp} |\n`;
  if (res.errors.length) {
    md += `\n## Needs your attention\n\nThese rows were not processed. Nothing was guessed.\n\n`;
    for (const e of res.errors) md += `- Line ${e.line} (${e.invoice}): ${e.errs.join('; ')}\n`;
  }
  md += `\nDrafts are in \`reminders/\`. They are drafts only; nothing was sent.\n`;
  return md;
}

function main() {
  const arg = k => (process_argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
  const today = arg('today') ? parseDate(arg('today')) : parseDate(new Date().toISOString().slice(0, 10));
  if (!today) { console.error('Invalid --today, expected YYYY-MM-DD'); process_exit(2); return; }
  const inFile = path.resolve(__dirname, arg('in') || 'invoices.csv');
  const outDir = path.resolve(__dirname, arg('out') || 'out');
  let text;
  try { text = fs.readFileSync(inFile, 'utf8'); }
  catch (e) { console.error(`Cannot read ${inFile}: ${e.message}`); process_exit(1); return; }
  const res = process(text, today);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'reminders'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'report.md'), report(res, today));
  for (const a of res.actions) fs.writeFileSync(path.join(outDir, 'reminders', `${a.invoice.replace(/[^\w-]/g, '_')}.txt`), a.message);
  console.log(`Read ${res.total} rows: ${res.actions.length} reminders drafted, ${res.skipped.length} skipped, ${res.errors.length} with errors.`);
  console.log(`Report: ${path.join(outDir, 'report.md')}`);
  if (res.errors.length) process_exit(3); // non-zero so a scheduler can alert the owner
}

const process_argv = globalThis.process.argv.slice(2);
const process_exit = c => { globalThis.process.exitCode = c; };
module.exports = { parseCsv, parseDate, stageFor, process, report };
if (require.main === module) main();
