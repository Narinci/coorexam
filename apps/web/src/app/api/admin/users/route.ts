import { desc } from "drizzle-orm";
import { hashPassword } from "coorauth";
import { canCreateUserWithRole, createUserSchema, type Role } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

export async function GET() {
  try {
    await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const rows = await getDb()
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        role: users.role,
        companyId: users.companyId,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));
    return Response.json({ users: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const parsed = createUserSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid user data");

    if (!canCreateUserWithRole(principal.role as Role, parsed.data.role)) {
      return Response.json({ error: "Not permitted to create this role" }, { status: 403 });
    }
    if (!parsed.data.password) return badRequest("Password is required");

    const passwordHash = await hashPassword(parsed.data.password);
    const [created] = await getDb()
      .insert(users)
      .values({
        fullName: parsed.data.fullName,
        email: parsed.data.email.toLowerCase(),
        role: parsed.data.role,
        companyId: parsed.data.companyId ?? null,
        passwordHash,
      })
      .returning({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        role: users.role,
        companyId: users.companyId,
      });

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      companyId: created.companyId,
      severity: created.role === "system_admin" ? "warning" : "info",
      action: "user.create",
      targetType: "user",
      targetId: created.id,
      metadata: { email: created.email, role: created.role },
    });

    return Response.json({ user: created }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
