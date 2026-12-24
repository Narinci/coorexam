import { and, desc, eq } from "drizzle-orm";
import { generateAccessCode, hashToken } from "coorauth";
import { bulkCandidatesSchema, canCreateUserWithRole, type Role } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { organizations, users } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

export async function GET(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin", "company_admin"] });
    const url = new URL(request.url);
    const slug = url.searchParams.get("companySlug");
    const db = getDb();

    let companyId = principal.tenantId;
    if (slug && (principal.role === "superadmin" || principal.role === "system_admin")) {
      const [org] = await db.select().from(organizations).where(eq(organizations.slug, slug)).limit(1);
      companyId = org?.id ?? null;
    }
    if (!companyId) return Response.json({ candidates: [] });

    const rows = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(eq(users.companyId, companyId), eq(users.role, "candidate")))
      .orderBy(desc(users.createdAt));

    return Response.json({ candidates: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin", "company_admin"] });
    if (!canCreateUserWithRole(principal.role as Role, "candidate")) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const parsed = bulkCandidatesSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid candidate data");

    const db = getDb();
    let companyId = principal.tenantId;
    if (principal.role === "superadmin" || principal.role === "system_admin") {
      const [org] = await db
        .select()
        .from(organizations)
        .where(eq(organizations.slug, parsed.data.companySlug))
        .limit(1);
      if (!org) return Response.json({ error: "Company not found" }, { status: 404 });
      companyId = org.id;
    }
    if (!companyId) return badRequest("Missing company");

    const created: Array<{ id: string; fullName: string; email: string; accessCode: string }> = [];
    for (const item of parsed.data.candidates) {
      const accessCode = generateAccessCode(8);
      const email = item.email.trim().toLowerCase();
      try {
        const [row] = await db
          .insert(users)
          .values({
            companyId,
            fullName: item.fullName.trim(),
            email,
            role: "candidate",
            accessCodeHash: hashToken(accessCode),
          })
          .returning({ id: users.id, fullName: users.fullName, email: users.email });
        created.push({ ...row, accessCode });
      } catch {
      }
    }

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      companyId,
      severity: "info",
      action: "candidate.create",
      targetType: "organization",
      targetId: companyId,
      metadata: { count: created.length },
    });

    return Response.json({ candidates: created }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
