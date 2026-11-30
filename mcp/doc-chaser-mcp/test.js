// End-to-end test: starts the server over stdio with a real MCP client and checks every tool.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import assert from "node:assert/strict";
import { copyFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "doc-chaser-"));
const data = join(dir, "clients.json");
copyFileSync(join(here, "clients.example.json"), data);

const client = new Client({ name: "test", version: "0.0.0" });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(here, "server.js")], env: { ...process.env, DOC_CHASER_DATA: data } }));
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const t = r.content[0].text;
  try { return { err: !!r.isError, v: JSON.parse(t) }; } catch { return { err: !!r.isError, v: t }; }
};
const T = "2026-12-08";
let n = 0; const ok = (label) => console.log(`ok ${++n} - ${label}`);

const tools = (await client.listTools()).tools.map((t) => t.name).sort();
assert.deepEqual(tools, ["close_summary", "draft_reminder", "list_clients", "mark_received", "record_reminder_sent"]); ok("5 tools listed");

let r = await call("list_clients", { today: T });
const by = Object.fromEntries(r.v.clients.map((c) => [c.name, c]));
assert.equal(by["Northgate Bakery"].status, "overdue_3_days");
assert.equal(by["Halden Landscaping"].status, "due_in_1_days");
assert.equal(by["Oak & Iron Furniture"].status, "needs_a_person");
assert.equal(by["Juniper Yoga Studio"].status, "complete"); ok("statuses");

r = await call("draft_reminder", { client: "northgate" });
assert.equal(r.v.reminder_number, 3);
assert.match(r.v.body, /Credit card statement/); assert.match(r.v.body, /Payroll summary/);
assert.doesNotMatch(r.v.body, /Bank statement/); ok("draft lists only missing documents");

r = await call("draft_reminder", { client: "oak" });
assert.match(r.v, /Do not email again/); ok("no draft after the reminder limit");
r = await call("draft_reminder", { client: "juniper" });
assert.match(r.v, /complete/); ok("no draft for a complete client");

r = await call("mark_received", { client: "northgate", document: "credit card", today: T });
assert.equal(r.v.filed_as, "2026-11_NorthgateBakery_Creditcardstatement");
assert.deepEqual(r.v.still_missing, ["Payroll summary"]); ok("mark_received files and updates");
r = await call("mark_received", { client: "northgate", document: "credit card", today: T });
assert.match(r.v, /already received/); ok("second receipt is not double-counted");

r = await call("record_reminder_sent", { client: "northgate" });
assert.match(r.v, /3 of 3/);
r = await call("draft_reminder", { client: "northgate" });
assert.match(r.v, /Do not email again/); ok("hand-over to a person after the third reminder");

r = await call("mark_received", { client: "nobody", document: "x" });
assert.equal(r.err, true); assert.match(r.v, /No client matches/); ok("unknown client is an error, not a guess");
r = await call("mark_received", { client: "halden", document: "statement" });
assert.equal(r.err, true); assert.match(r.v, /matches 2 documents/); ok("ambiguous document is an error, not a guess");
r = await call("list_clients", { today: "08/12/2026" });
assert.equal(r.err, true); ok("bad date is rejected");

r = await call("close_summary", { today: T });
assert.equal(r.v.complete, 1); assert.equal(r.v.documents_missing, 4);
assert.deepEqual(r.v.needs_a_person, ["Northgate Bakery", "Oak & Iron Furniture"]); ok("close summary");

await client.close(); rmSync(dir, { recursive: true, force: true });
console.log(`\n${n} checks passed`);
