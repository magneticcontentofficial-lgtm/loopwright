---
name: meeting-notes-to-tasks
description: Convert a meeting transcript or rough meeting notes into decisions, owned action items with due dates, and a short follow-up email. Use when the user shares a transcript or notes and asks for action items, tasks, a recap, minutes, or a follow-up.
---

# Meeting notes to tasks

A meeting is only useful if someone knows what to do next. Extract that, and nothing else.

## Inputs

- The transcript or notes (any format; read files directly)
- Meeting date and attendees, if not in the source
- Optional: the target format for tasks (plain list, CSV, or the user's task tool's import format)

## Process

1. Read the whole source before extracting. Later statements often reverse earlier ones; the **last** position on a topic is the decision.
2. Extract **decisions**: things settled. Record who decided if stated.
3. Extract **action items**: something a named person will do. For each, find:
   - Owner — a person, never "team" or "we"
   - Task — starts with a verb, specific enough to be checked off
   - Due date — convert relative dates ("by Friday", "next week") to absolute dates using the meeting date
4. Extract **open questions**: raised and not answered.
5. If an action has no owner or no date in the source, do not guess. Mark it `owner?` or `due?`.
6. Ignore small talk, repeated points and anything that was discussed and dropped.

## Output format

```
<Meeting name> — <date>
Attendees: ...

Decisions
- ...

Action items
| # | Owner | Task | Due |
|---|-------|------|-----|
| 1 | ...   | ...  | YYYY-MM-DD |

Open questions
- ... (who should answer: ...)

Follow-up email
Subject: Recap and next steps — <meeting name>, <date>
<under 120 words: decisions in one or two lines, then the action table as a list, then the date of the next check-in if one was set>
```

If the user asked for CSV, also output: `owner,task,due,source_quote`.

## Rules

- One task per row. Split "do X and Y" into two rows.
- Keep a short source quote for every action item so the user can verify it. Show quotes after the table, numbered to match.
- Do not create tasks from suggestions nobody accepted ("we could maybe…").
- Names exactly as they appear in the source; do not expand or guess surnames.

## Self-check before returning

- Every action item has an owner and a date, or is explicitly marked as missing one.
- Every relative date has been converted, and the meeting date used is stated.
- No decision contradicts a later statement in the source.
- List items marked `owner?` / `due?` at the end as questions for the user to resolve.
