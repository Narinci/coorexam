import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { createClient } from "@libsql/client";
import { hashPassword } from "coorauth";

const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error("TURSO_DATABASE_URL is not configured");

const resetMode = process.argv.includes("--reset");
const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const existing = await client.execute("SELECT id, email FROM users WHERE role = 'superadmin' LIMIT 1");
if (existing.rows.length > 0 && !resetMode) {
  console.error(`Super Admin already exists (${existing.rows[0].email}). Run with --reset to update password.`);
  process.exit(1);
}

const rl = createInterface({ input, output });
try {
  if (existing.rows.length > 0 && resetMode) {
    const password = (await rl.question("New password (min 8 chars): ")).trim();
    const confirm = (await rl.question("Confirm password: ")).trim();
    if (password.length < 8 || password !== confirm) {
      console.error("Passwords must match and be at least 8 characters.");
      process.exit(1);
    }
    const passwordHash = await hashPassword(password);
    await client.execute({
      sql: "UPDATE users SET password_hash = ? WHERE id = ?",
      args: [passwordHash, existing.rows[0].id],
    });
    console.log(`Super Admin password updated for ${existing.rows[0].email}`);
  } else {
    const fullName = (await rl.question("Full name: ")).trim();
    const email = (await rl.question("Email: ")).trim().toLowerCase();
    const password = (await rl.question("Password (min 8 chars): ")).trim();
    const confirm = (await rl.question("Confirm password: ")).trim();

    if (!fullName || !email.includes("@") || password.length < 8 || password !== confirm) {
      console.error("Invalid input. Provide a valid name, email, and matching passwords of at least 8 characters.");
      process.exit(1);
    }

    const passwordHash = await hashPassword(password);
    await client.execute({
      sql: "INSERT INTO users (id, company_id, email, full_name, role, password_hash, created_at) VALUES (?, NULL, ?, ?, 'superadmin', ?, ?)",
      args: [randomUUID(), email, fullName, passwordHash, Date.now()],
    });

    console.log(`Super Admin created: ${email}`);
  }
} finally {
  rl.close();
}
