# Loopwright free skills

Five Claude skills for freelancers and small agencies. Each one turns a recurring chore into a single request, and checks its own output before handing it back.

| Skill | What it does | Say something like |
|---|---|---|
| [client-weekly-report](client-weekly-report/SKILL.md) | Weekly client update from raw notes, task lists or time logs | "Write this week's update for Acme from these notes" |
| [proposal-writer](proposal-writer/SKILL.md) | One-page proposal with scope, exclusions and priced options | "Turn this discovery call into a proposal" |
| [meeting-notes-to-tasks](meeting-notes-to-tasks/SKILL.md) | Decisions, owned action items with dates, follow-up email | "Get the action items out of this transcript" |
| [invoice-follow-up](invoice-follow-up/SKILL.md) | Payment reminders with tone matched to days overdue | "Invoice 1042 is 12 days late, draft a reminder" |
| [content-repurposer](content-repurposer/SKILL.md) | One long piece into LinkedIn, X, short-video and newsletter drafts | "Repurpose this article for LinkedIn and X" |

## What makes these different

- **They never invent facts.** Numbers, dates, prices and quotes must trace back to what you gave them. Gaps are marked, not guessed.
- **They check themselves.** Every skill ends with a self-check list it runs before returning.
- **They draft; you send.** Nothing here emails a client or posts on your behalf.

## Install

A skill is a folder containing a `SKILL.md` file.

**Claude Code** — copy the skill folders into your personal skills directory:

```
~/.claude/skills/
```

or into `.claude/skills/` inside one project to use them only there. Start a new session and ask for the task in plain words; Claude picks the skill from its description.

**Claude apps (claude.ai / desktop)** — zip a single skill folder and upload it under Settings → Capabilities → Skills. Menu names can change between versions; check Anthropic's current skills documentation if you don't see it.

## Make them yours

These are generic on purpose. They get much better when they know your business: edit the `SKILL.md` and add your rates, your report template, your tone, a past example. It is plain text.

## Want one built for your process?

We build custom skills from the way your team already works, test them on your real past cases, and set up scheduled loops that run them for you.

- Single custom skill — $300 fixed
- AI Ops Install (5 custom skills, one scheduled loop, handover) — $1,500 fixed

Contact: magneticcontentofficial@gmail.com

## License

MIT — see [LICENSE](LICENSE). Independent project; not affiliated with Anthropic. Claude is a trademark of Anthropic, PBC.
