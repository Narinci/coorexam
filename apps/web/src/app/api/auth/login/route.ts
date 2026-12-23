import { and, eq } from "drizzle-orm";
import { verifyPassword } from "coorauth";
import { loginSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { organizations, users } from "@/server/db/schema";
import { webSessions } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

const roleRedirects: Record<string, string> = {
  superadmin: "/admin/super",
  system_admin: "/admin/system",
  company_admin: "/admin/company",
};

export async function POST(request: Request) {
  try {
    if (!process.env.TURSO_DATABASE_URL) {
      return Response.json(
        { error: "Database is not connected yet. Use the UI preview shortcuts below." },
        { status: 503 },
      );
    }

    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest("Invalid email or password");

    const db = getDb();
    let companyId: string | null = null;
    if (parsed.data.organizationSlug) {
      const [org] = await db
        .select()
        .from(organizations)
        .where(eq(organizations.slug, parsed.data.organizationSlug))
        .limit(1);
      if (!org || org.deletedAt) return Response.json({ error: "Organization not found" }, { status: 404 });
      companyId = org.id;
    }

    const whereClause = companyId
      ? and(eq(users.email, parsed.data.email.toLowerCase()), eq(users.companyId, companyId))
      : eq(users.email, parsed.data.email.toLowerCase());

    const [user] = await db.select().from(users).where(whereClause).limit(1);
    if (!user || !user.passwordHash || user.role === "candidate") {
      await recordAuditLog({
        request,
        actorEmail: parsed.data.email.toLowerCase(),
        actorRole: "anonymous",
        severity: "warning",
        action: "auth.login_failed",
        targetType: "session",
        targetId: parsed.data.email.toLowerCase(),
      });
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      await recordAuditLog({
        request,
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        companyId: user.companyId,
        severity: user.role === "superadmin" ? "critical" : "warning",
        action: "auth.login_failed",
        targetType: "user",
        targetId: user.id,
      });
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const { token, session } = await webSessions.create({
      userId: user.id,
      tenantId: user.companyId,
      role: user.role,
    });

    await recordAuditLog({
      request,
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      companyId: user.companyId,
      severity: user.role === "superadmin" ? "warning" : "info",
      action: "auth.login",
      targetType: "session",
      targetId: session.id,
    });

    return Response.json(
      { redirectTo: roleRedirects[user.role] ?? "/admin/company", role: user.role },
      { headers: { "Set-Cookie": webSessions.serializeCookie(token, session.expiresAt) } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
