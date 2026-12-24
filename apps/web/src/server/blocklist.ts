import { and, eq, or } from "drizzle-orm";
import { parseDeviceInfo } from "@coreexam/shared";
import { getDb } from "./db";
import { blockedTargets } from "./db/schema";

export async function isRequestBlocked(request: Request, email?: string): Promise<boolean> {
  const { ipAddress } = parseDeviceInfo(request.headers);
  const conditions = [and(eq(blockedTargets.type, "ip"), eq(blockedTargets.value, ipAddress))];
  if (email) {
    conditions.push(and(eq(blockedTargets.type, "email"), eq(blockedTargets.value, email.trim().toLowerCase())));
  }
  const [match] = await getDb()
    .select({ id: blockedTargets.id })
    .from(blockedTargets)
    .where(or(...conditions))
    .limit(1);
  return Boolean(match);
}
