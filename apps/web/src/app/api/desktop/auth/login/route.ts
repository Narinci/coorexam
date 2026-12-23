import { eq } from "drizzle-orm";
import { verifyPassword, verifyTokenHash } from "coorauth";
import { loginSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { organizations, users } from "@/server/db/schema";
import { getDesktopTokens } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest("Invalid credentials payload");

    const db = getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email.toLowerCase()))
      .limit(1);

    if (!user || user.role !== "candidate" || !user.companyId) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const passwordOk = user.passwordHash ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
    const codeOk = user.accessCodeHash ? verifyTokenHash(parsed.data.password, user.accessCodeHash) : false;
    if (!passwordOk && !codeOk) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const [org] = await db.select().from(organizations).where(eq(organizations.id, user.companyId)).limit(1);
    const pair = await getDesktopTokens().issue({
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
      severity: "info",
      action: "desktop.login",
      targetType: "user",
      targetId: user.id,
    });

    return Response.json({
      ...pair,
      candidate: { id: user.id, fullName: user.fullName, email: user.email },
      organization: org ? { id: org.id, name: org.name, slug: org.slug, logoUrl: org.logoUrl } : null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
