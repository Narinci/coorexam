import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import {
  assertAccess,
  createSessionManager,
  createTokenManager,
  type AccessPolicy,
  type Principal,
  type RefreshTokenAdapter,
  type SessionAdapter,
} from "coorauth";
import type { Role } from "@coreexam/shared";
import { getDb } from "./db";
import { refreshTokens, sessions } from "./db/schema";

const SESSION_COOKIE = "coreexam_session";

const sessionAdapter: SessionAdapter = {
  async createSession(record) {
    await getDb().insert(sessions).values({
      id: record.id,
      tokenHash: record.tokenHash,
      userId: record.userId,
      tenantId: record.tenantId,
      role: record.role as Role,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
    });
  },
  async findSessionByTokenHash(tokenHash) {
    const [row] = await getDb().select().from(sessions).where(eq(sessions.tokenHash, tokenHash)).limit(1);
    return row ?? null;
  },
  async deleteSessionByTokenHash(tokenHash) {
    await getDb().delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  },
  async deleteSessionsByUserId(userId) {
    await getDb().delete(sessions).where(eq(sessions.userId, userId));
  },
};

const refreshAdapter: RefreshTokenAdapter = {
  async createRefreshToken(record) {
    await getDb().insert(refreshTokens).values({
      id: record.id,
      familyId: record.familyId,
      tokenHash: record.tokenHash,
      userId: record.userId,
      tenantId: record.tenantId,
      role: record.role as Role,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      revokedAt: record.revokedAt,
    });
  },
  async findRefreshTokenByHash(tokenHash) {
    const [row] = await getDb().select().from(refreshTokens).where(eq(refreshTokens.tokenHash, tokenHash)).limit(1);
    return row ?? null;
  },
  async revokeRefreshToken(tokenHash, revokedAt) {
    await getDb().update(refreshTokens).set({ revokedAt }).where(eq(refreshTokens.tokenHash, tokenHash));
  },
  async revokeRefreshTokenFamily(familyId, revokedAt) {
    await getDb().update(refreshTokens).set({ revokedAt }).where(eq(refreshTokens.familyId, familyId));
  },
};

export const webSessions = createSessionManager({
  adapter: sessionAdapter,
  cookieName: SESSION_COOKIE,
  secure: process.env.NODE_ENV === "production",
});

export function getDesktopTokens() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return createTokenManager({
    adapter: refreshAdapter,
    secret,
    issuer: "coreexam",
  });
}

export async function getWebPrincipal(): Promise<Principal | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  return webSessions.verify(raw);
}

export async function requireWebAccess(policy?: AccessPolicy): Promise<Principal> {
  const principal = await getWebPrincipal();
  return assertAccess(principal, policy);
}

export function requireDesktopAccess(request: Request, policy?: AccessPolicy): Principal {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const principal = token ? getDesktopTokens().verifyAccess(token) : null;
  return assertAccess(principal, policy);
}
