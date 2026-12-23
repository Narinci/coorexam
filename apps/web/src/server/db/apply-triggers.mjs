import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error("TURSO_DATABASE_URL is not configured");

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

await client.executeMultiple(readFileSync("drizzle/0001_immutable_audit_logs.sql", "utf8"));

const tables = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name");
const triggers = await client.execute("SELECT name FROM sqlite_master WHERE type = 'trigger' ORDER BY name");

console.log("Tables:", tables.rows.map((r) => r.name).join(", "));
console.log("Triggers:", triggers.rows.map((r) => r.name).join(", "));
