import { and, eq, lte } from "drizzle-orm";
import { getDb } from "@/server/db";
import { examSessions } from "@/server/db/schema";
import { errorResponse } from "@/server/http";

export async function GET(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const expired = await getDb()
      .update(examSessions)
      .set({ status: "expired", submittedAt: now })
      .where(and(eq(examSessions.status, "in_progress"), lte(examSessions.endsAt, now)))
      .returning({ id: examSessions.id });

    return Response.json({ expiredCount: expired.length });
  } catch (error) {
    return errorResponse(error);
  }
}
