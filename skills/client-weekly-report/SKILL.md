---
name: client-weekly-report
description: Write a weekly client status report from raw notes, task lists, time logs or chat exports. Use when the user asks for a weekly report, client update, status email, or "what did we do for <client> this week".
---

# Client weekly report

Turn messy weekly inputs into a report a client can read in two minutes.

## Inputs

Ask only for what is missing:
- Client name and the week covered
- Raw material: notes, task list, commits, time log, chat export (any format)
- Agreed goals or scope for this period, if any

If the raw material is a file or folder, read it. Do not ask the user to summarize it.

## Process

1. Extract every concrete item from the raw material. Sort each into: **done**, **in progress**, **blocked**, **decision needed from client**.
2. Drop internal noise (tooling chatter, refactors with no client-visible effect) unless it explains a delay.
3. Rewrite each item as an outcome the client cares about, not an activity. "Checkout page now loads in 1.2s (was 3.8s)" — not "worked on performance".
4. Attach a number or a link to every item that has one in the source. Never invent a number.
5. Write next week's plan as 3–5 items, each with an owner.

## Output format

```
Subject: <Client> — weekly update, <date range>

Summary: <one or two sentences: overall status and the single most important thing>

Done this week
- ...

In progress
- ... (expected: <date>)

Blocked / needs you
- <what is needed> — <by when> — <what it unblocks>

Next week
- ...

Hours: <used> of <budget>   (only if a time log was provided)
```

## Rules

- Lead with the status the client would ask about first; bad news goes in the summary, not the bottom.
- Under 250 words unless the user asks for detail.
- Plain language. No "leveraged", "synergies", "circle back".
- If something in the source is ambiguous (done or not?), mark it "to confirm" and list it for the user after the report — do not guess.

## Self-check before returning

- Every "done" item traces to something in the raw material.
- Every "needs you" item names a specific action and a date.
- No number appears that is not in the source.
