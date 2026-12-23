import { desc } from "drizzle-orm";
import { getDb } from "@/server/db";
import { auditLogs } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { errorResponse } from "@/server/http";

export async function GET() {
  try {
    await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const rows = await getDb()
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(200);
    return Response.json({ logs: rows });
  } catch (error) {
    return errorResponse(error);
  }
}
