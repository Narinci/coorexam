import { desc, eq } from "drizzle-orm";
import { blockTargetSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { blockedTargets } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

export async function GET() {
  try {
    await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const rows = await getDb().select().from(blockedTargets).orderBy(desc(blockedTargets.createdAt));
    return Response.json({ rules: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const parsed = blockTargetSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest(parsed.error.issues[0]?.message ?? "Invalid block rule");

    const normalized = parsed.data.value.trim().toLowerCase();
    const [rule] = await getDb()
      .insert(blockedTargets)
      .values({
        type: parsed.data.type,
        value: normalized,
        reason: parsed.data.reason,
        blockedBy: principal.userId,
      })
      .onConflictDoNothing()
      .returning();

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      severity: "warning",
      action: "security.block",
      targetType: parsed.data.type,
      targetId: normalized,
      metadata: { reason: parsed.data.reason },
    });

    return Response.json({ rule: rule ?? null }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return badRequest("Missing id");

    const [removed] = await getDb().delete(blockedTargets).where(eq(blockedTargets.id, id)).returning();
    if (removed) {
      await recordAuditLog({
        request,
        actorId: principal.userId,
        actorRole: principal.role,
        severity: "info",
        action: "security.unblock",
        targetType: removed.type,
        targetId: removed.value,
      });
    }
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
