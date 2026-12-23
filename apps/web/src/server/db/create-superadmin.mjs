import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createClient } from "@libsql/client";
import { hashPassword } from "coorauth";

const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error("TURSO_DATABASE_URL is not configured");

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const existing = await client.execute("SELECT email FROM users WHERE role = 'superadmin' LIMIT 1");
if (existing.rows.length > 0) {
  console.error(`Super Admin already exists (${existing.rows[0].email}). Only one Super Admin is allowed.`);
  process.exit(1);
}

const rl = createInterface({ input, output });
try {
  const fullName = (await rl.question("Full name: ")).trim();
  const email = (await rl.question("Email: ")).trim().toLowerCase();
  const password = (await rl.question("Password (min 8 chars): ")).trim();

  if (!fullName || !email.includes("@") || password.length < 8) {
    console.error("Invalid input. Provide a valid name, email, and password of at least 8 characters.");
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  await client.execute({
    sql: "INSERT INTO users (id, company_id, email, full_name, role, password_hash, created_at) VALUES (?, NULL, ?, ?, 'superadmin', ?, ?)",
    args: [randomUUID(), email, fullName, passwordHash, Date.now()],
  });

  console.log(`Super Admin created: ${email}`);
} finally {
  rl.close();
}
