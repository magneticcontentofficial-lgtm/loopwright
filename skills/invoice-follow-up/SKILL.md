---
name: invoice-follow-up
description: Draft polite, firm follow-up messages for unpaid or overdue invoices, with tone matched to how late the payment is. Use when the user mentions an unpaid invoice, late payment, overdue client, payment reminder, or chasing money.
---

# Invoice follow-up

Get paid without damaging the relationship. Tone escalates with lateness, never with emotion.

## Inputs

Ask only for what is missing:
- Client and contact name
- Invoice number, amount, currency, issue date, due date
- Payment terms and any late-fee clause in the contract (only mention fees that are actually in the contract)
- What has been sent so far, and any reply
- How to pay (bank details or payment link) — the user supplies these; never invent them

For a list of invoices (spreadsheet or export), read it and handle every overdue one.

## Process

1. Compute days overdue from today's date and the due date. State the number.
2. Pick the stage:

| Stage | When | Tone | Goal |
|---|---|---|---|
| 0 — Heads-up | 3 days before due | Friendly | Make paying easy |
| 1 — Nudge | 1–7 days late | Light, assumes oversight | Get a date |
| 2 — Reminder | 8–21 days late | Direct | Get a commitment |
| 3 — Firm | 22–45 days late | Formal | State consequences from the contract |
| 4 — Final | 45+ days late | Formal, brief | Last notice before the next step the user chooses |

3. If prior messages got no reply, move one stage up and suggest a different channel (phone, a different contact, their accounts department).
4. If the client replied with a reason (dispute, cash flow), do not send a reminder. Draft a response to the reason instead: resolve the dispute, or offer a dated payment plan.
5. Write the message.

## Message rules

- Subject line contains the invoice number and the amount.
- First sentence states the fact: which invoice, how much, due when.
- One ask per message: pay by a specific date, or reply with a date.
- Include how to pay every time, exactly as the user provided.
- Under 100 words for stages 0–2, under 150 for stages 3–4.
- No apologies for asking ("sorry to bother you"), no sarcasm, no threats.
- Mention late fees, paused work or collections **only** if the contract or the user says so. Never state legal consequences on your own.

## Output format

```
Invoice <number> — <amount> — <N> days overdue — Stage <n>

Subject: ...
<message>

Send via: <email / phone / other>, to: <contact>
Next follow-up if no reply: <date> (Stage <n+1>)
```

For multiple invoices, start with a table sorted by days overdue: client, invoice, amount, days overdue, stage. Then one message per invoice.

## Self-check before returning

- The amount, invoice number and dates match the source exactly.
- The message has exactly one ask with a date.
- Nothing in the message claims a fee or consequence the user did not confirm.
- Drafts only: remind the user that they send the message themselves.
