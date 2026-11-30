#!/usr/bin/env node
// doc-chaser-mcp — an MCP server that lets Claude (or any MCP client) run a bookkeeping
// firm's month-end document chase: who still owes what, draft the reminder, record what arrived.
// Data lives in one JSON file you own. Nothing is sent anywhere; reminders are returned as drafts.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const DATA = resolve(process.env.DOC_CHASER_DATA || join(here, "clients.json"));
if (!existsSync(DATA)) copyFileSync(join(here, "clients.example.json"), DATA);

const load = () => JSON.parse(readFileSync(DATA, "utf8"));
const save = (db) => writeFileSync(DATA, JSON.stringify(db, null, 2) + "\n");
const missing = (c) => c.documents.filter((d) => !d.received_on).map((d) => d.name);
const find = (db, name) => {
  const q = name.trim().toLowerCase();
  const hits = db.clients.filter((c) => c.name.toLowerCase().includes(q));
  if (hits.length !== 1) throw new Error(hits.length ? `"${name}" matches ${hits.length} clients: ${hits.map((c) => c.name).join(", ")}` : `No client matches "${name}".`);
  return hits[0];
};
const daysLate = (c, today) => Math.round((Date.parse(today) - Date.parse(c.due_date)) / 86400000);
const status = (c, db, today) => {
  const m = missing(c);
  if (!m.length) return "complete";
  if (c.reminders_sent >= db.firm.max_reminders) return "needs_a_person";
  const late = daysLate(c, today);
  return late > 0 ? `overdue_${late}_days` : `due_in_${-late}_days`;
};
const text = (obj) => ({ content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }] });
const fail = (e) => ({ isError: true, content: [{ type: "text", text: e.message }] });
const todayArg = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Today's date as YYYY-MM-DD. Defaults to the system date.");
const now = (t) => t || new Date().toISOString().slice(0, 10);

const server = new McpServer({ name: "doc-chaser", version: "0.1.0" });

server.registerTool("list_clients", {
  description: "List every client for the current period with status (complete, due, overdue, needs_a_person), reminders sent and missing documents.",
  inputSchema: { today: todayArg },
}, async ({ today }) => {
  try {
    const db = load(), t = now(today);
    return text({ period: db.firm.period, clients: db.clients.map((c) => ({ name: c.name, contact: c.contact, status: status(c, db, t), reminders_sent: c.reminders_sent, missing: missing(c) })) });
  } catch (e) { return fail(e); }
});

server.registerTool("draft_reminder", {
  description: "Draft (never send) the next reminder email for one client. Lists only documents still missing; the tone follows how many reminders were already sent. Refuses when the client is complete or has reached the firm's reminder limit.",
  inputSchema: { client: z.string().describe("Client name or a unique part of it") },
}, async ({ client }) => {
  try {
    const db = load(), c = find(db, client), m = missing(c);
    if (!m.length) return text(`${c.name} is complete for ${db.firm.period}. No reminder needed.`);
    if (c.reminders_sent >= db.firm.max_reminders) return text(`${c.name} already had ${c.reminders_sent} reminders. Do not email again — a person should call. Still missing: ${m.join(", ")}.`);
    const n = c.reminders_sent + 1, list = m.map((d) => `  - ${d}`).join("\n");
    const open = n === 1 ? `To close ${db.firm.period} for ${c.name} we still need:`
      : n === 2 ? `A quick follow-up — thank you for what you have sent so far. We are only missing:`
      : `We cannot finish ${db.firm.period} for ${c.name} without the items below, and your reports will be late if we do not have them this week:`;
    return text({
      to: c.email, reminder_number: n,
      subject: `${n > 1 ? `Reminder ${n - 1}: ` : ""}${m.length} document${m.length > 1 ? "s" : ""} needed to close ${db.firm.period} — ${c.name}`,
      body: `Hi ${c.contact},\n\n${open}\n\n${list}\n\nYou can reply to this email with the files attached.\n\nThank you,\n${db.firm.name}`,
      note: "Draft only. Call record_reminder_sent after a person has sent it.",
    });
  } catch (e) { return fail(e); }
});

server.registerTool("record_reminder_sent", {
  description: "Record that a reminder was actually sent to a client (increments the counter used for tone and for the hand-over-to-a-person rule).",
  inputSchema: { client: z.string() },
}, async ({ client }) => {
  try {
    const db = load(), c = find(db, client);
    if (!missing(c).length) return text(`${c.name} is complete; nothing recorded.`);
    c.reminders_sent += 1; save(db);
    return text(`${c.name}: reminders sent = ${c.reminders_sent} of ${db.firm.max_reminders}.`);
  } catch (e) { return fail(e); }
});

server.registerTool("mark_received", {
  description: "Record that a document arrived from a client. Returns the suggested file name and what is still missing.",
  inputSchema: { client: z.string(), document: z.string().describe("Document name or a unique part of it"), today: todayArg },
}, async ({ client, document, today }) => {
  try {
    const db = load(), c = find(db, client), q = document.trim().toLowerCase();
    const hits = c.documents.filter((d) => d.name.toLowerCase().includes(q));
    if (hits.length !== 1) throw new Error(hits.length ? `"${document}" matches ${hits.length} documents for ${c.name}.` : `${c.name} has no document matching "${document}". Expected: ${c.documents.map((d) => d.name).join(", ")}.`);
    const d = hits[0];
    if (d.received_on) return text(`${d.name} was already received on ${d.received_on}.`);
    d.received_on = now(today); save(db);
    const slug = (s) => s.replace(/\(.*?\)/g, "").replace(/[^A-Za-z0-9]+/g, "");
    return text({ filed_as: `${db.firm.period_code}_${slug(c.name)}_${slug(d.name)}`, still_missing: missing(c), client_complete: !missing(c).length });
  } catch (e) { return fail(e); }
});

server.registerTool("close_summary", {
  description: "One-paragraph status of the period: how many clients are complete, how many documents are missing, and which clients need a personal call.",
  inputSchema: { today: todayArg },
}, async ({ today }) => {
  try {
    const db = load(), t = now(today), st = db.clients.map((c) => [c, status(c, db, t)]);
    return text({
      period: db.firm.period, clients: db.clients.length,
      complete: st.filter(([, s]) => s === "complete").length,
      documents_missing: db.clients.reduce((n, c) => n + missing(c).length, 0),
      needs_a_person: st.filter(([, s]) => s === "needs_a_person").map(([c]) => c.name),
      overdue: st.filter(([, s]) => s.startsWith("overdue")).map(([c, s]) => `${c.name} (${s.split("_")[1]} days)`),
    });
  } catch (e) { return fail(e); }
});

await server.connect(new StdioServerTransport());
