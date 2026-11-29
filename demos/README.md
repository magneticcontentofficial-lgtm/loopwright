# Portfolio demos

One working demo per offer. No paid services, no API keys, no dependencies.

| Demo | Offer it sells | How to run |
|---|---|---|
| [assistant/](assistant/index.html) | Website AI assistant | Open `assistant/index.html` in a browser |
| [automation/](automation/run.js) | Workflow automation | `node run.js --today=2026-11-29`, tests: `node --test test.js` |
| [webtool/](webtool/index.html) | Small web tool or MVP | Serve the folder or host it; saving needs http(s), not a `file:` preview |

## What each one shows a client

**assistant** — a chat widget for a fictional dental clinic. It answers only from the clinic's content, cites the source page, and refuses to guess when the content doesn't cover the question, offering a contact form instead. This demo is retrieval-only (it quotes the best passage); a paid build adds an AI model that writes the answer from the same retrieved passages. The page says so in its banner.

**automation** — reads an invoice export, drafts payment reminders with tone matched to days overdue, and writes a summary report. Bad rows (missing amount, impossible date, duplicate) are reported, not guessed, and the run exits non-zero so a scheduler can alert the owner. Drafts only; it sends nothing.

**webtool** — a quote builder: line items, discount, tax, save, reopen, print to PDF. Money is calculated in integer cents. Data stays in the visitor's browser.

## Verified

- automation: 7 automated tests pass.
- assistant: 16 test questions (11 answerable, 5 not) all routed correctly, including refusals.
- webtool: totals, validation, save, list and reopen checked in a browser over http.

Not checked: mobile layouts, browsers other than the built-in one, printing.
