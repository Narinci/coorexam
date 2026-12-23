import { createHash } from "node:crypto";
import { desc } from "drizzle-orm";
import { parseDeviceInfo, type AuditSeverity } from "@coreexam/shared";
import { getDb } from "./db";
import { auditLogs } from "./db/schema";

export interface RecordAuditInput {
  request: Request;
  actorId?: string | null;
  actorEmail?: string;
  actorRole?: string;
  companyId?: string | null;
  severity?: AuditSeverity;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}

export function computeAuditHash(prevHash: string, payload: string): string {
  return createHash("sha256").update(`${prevHash}|${payload}`).digest("hex");
}

export async function recordAuditLog(input: RecordAuditInput): Promise<void> {
  const db = getDb();
  const device = parseDeviceInfo(input.request.headers);
  const createdAt = new Date();
  const [latest] = await db
    .select({ entryHash: auditLogs.entryHash })
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(1);

  const prevHash = latest?.entryHash ?? "GENESIS";
  const metadata = input.metadata ?? {};
  const canonical = JSON.stringify({
    createdAt: createdAt.toISOString(),
    actorId: input.actorId ?? null,
    actorEmail: input.actorEmail ?? "unknown",
    actorRole: input.actorRole ?? "anonymous",
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    ipAddress: device.ipAddress,
    metadata,
  });
  const entryHash = computeAuditHash(prevHash, canonical);

  await db.insert(auditLogs).values({
    actorId: input.actorId ?? null,
    actorEmail: input.actorEmail ?? "unknown",
    actorRole: input.actorRole ?? "anonymous",
    companyId: input.companyId ?? null,
    severity: input.severity ?? "info",
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    ipAddress: device.ipAddress,
    userAgent: device.userAgent,
    deviceType: device.deviceType,
    os: device.os,
    browser: device.browser,
    country: device.country,
    metadata,
    prevHash,
    entryHash,
    createdAt,
  });
}
