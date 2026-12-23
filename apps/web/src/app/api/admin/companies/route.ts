import { desc, isNull } from "drizzle-orm";
import { organizationSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { organizations } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

export async function GET() {
  try {
    await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const rows = await getDb()
      .select()
      .from(organizations)
      .where(isNull(organizations.deletedAt))
      .orderBy(desc(organizations.createdAt));
    return Response.json({ companies: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const parsed = organizationSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid company data");

    const [created] = await getDb()
      .insert(organizations)
      .values({
        name: parsed.data.name,
        slug: parsed.data.slug,
        logoUrl: parsed.data.logoUrl ?? null,
        accentColor: parsed.data.accentColor,
        loginHeadline: parsed.data.loginHeadline,
        loginMessage: parsed.data.loginMessage,
      })
      .returning();

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      companyId: created.id,
      severity: "info",
      action: "company.create",
      targetType: "organization",
      targetId: created.id,
      metadata: { name: created.name, slug: created.slug },
    });

    return Response.json({ company: created }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
