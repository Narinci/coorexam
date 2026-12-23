export const DEFAULT_RETENTION_HOURS = 24;

export function computeScheduledPurgeAt(deletedAt: Date, retentionHours = DEFAULT_RETENTION_HOURS): Date {
  if (!Number.isFinite(retentionHours) || retentionHours < 1) {
    throw new Error("Retention hours must be at least 1");
  }
  return new Date(deletedAt.getTime() + retentionHours * 3_600_000);
}

export function canPurgeNow(scheduledPurgeAt: Date, now: Date = new Date()): boolean {
  return now.getTime() >= scheduledPurgeAt.getTime();
}

export function formatTimeRemaining(scheduledPurgeAt: Date, now: Date = new Date()): string {
  const diffMs = scheduledPurgeAt.getTime() - now.getTime();
  if (diffMs <= 0) return "Ready to purge";
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m left`;
}
