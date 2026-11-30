# doc-chaser-mcp

An [MCP](https://modelcontextprotocol.io) server that lets Claude (or any MCP client) run a bookkeeping firm's month-end document chase.

Ask in plain language — "who is holding up the November close?", "draft the next reminder for Northgate", "Halden just sent the loan statement" — and the assistant works from your client list instead of guessing.

**It never sends email.** Reminders come back as drafts for a person to send. Data lives in one JSON file on your machine.

## Tools

| Tool | What it does |
|---|---|
| `list_clients` | Every client with status (`complete`, `due_in_N_days`, `overdue_N_days`, `needs_a_person`), reminders sent, missing documents |
| `draft_reminder` | Drafts the next reminder for one client. Lists only what is still missing; tone follows the reminder count. Refuses when the client is complete or has hit the firm's reminder limit |
| `record_reminder_sent` | Records that a person actually sent the reminder |
| `mark_received` | Records an arrived document, returns a suggested file name and what is still missing |
| `close_summary` | Clients complete, documents missing, who is overdue, who needs a personal call |

Design choices: an unknown or ambiguous client or document name is an error, never a guess; after `max_reminders` the server stops drafting emails and says a person should call.

## Run

Requires Node 18+.

```bash
git clone https://github.com/magneticcontentofficial-lgtm/loopwright.git
cd loopwright/mcp/doc-chaser-mcp
npm install
npm test        # 12 end-to-end checks through a real MCP client over stdio
```

Claude Desktop / Claude Code config:

```json
{
  "mcpServers": {
    "doc-chaser": {
      "command": "node",
      "args": ["/absolute/path/to/loopwright/mcp/doc-chaser-mcp/server.js"],
      "env": { "DOC_CHASER_DATA": "/absolute/path/to/your/clients.json" }
    }
  }
}
```

Without `DOC_CHASER_DATA` the server copies `clients.example.json` (fictional firm and clients) to `clients.json` next to it on first run.

## Data format

See `clients.example.json`: a `firm` block (`name`, `period`, `period_code`, `max_reminders`) and a `clients` list, each with `contact`, `email`, `due_date`, `reminders_sent` and `documents` (`name`, `received_on`).

## Limits

- Sample data only; no connection to QuickBooks, Xero or a mailbox is included. Those are the parts built per firm.
- Single JSON file, no locking: one user at a time.
- Tested on Windows with Node 26 and `@modelcontextprotocol/sdk` 1.32.

## Need one for your own system?

This is a small public example of what [Loopwright](https://magneticcontentofficial-lgtm.github.io/loopwright/) builds: MCP servers and AI integrations wired to the tools a team already uses, delivered with tests. Live demo of the same workflow as a web app: [document chaser](https://magneticcontentofficial-lgtm.github.io/loopwright/demos/doc-chaser/).

MIT licence.
