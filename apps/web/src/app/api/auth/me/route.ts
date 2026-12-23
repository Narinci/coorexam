import { eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { users } from "@/server/db/schema";
import { getWebPrincipal } from "@/server/auth";

export async function GET() {
  const principal = await getWebPrincipal();
  if (!principal) return Response.json({ user: null }, { status: 401 });
  const [user] = await getDb()
    .select({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      companyId: users.companyId,
    })
    .from(users)
    .where(eq(users.id, principal.userId))
    .limit(1);
  if (!user) return Response.json({ user: null }, { status: 401 });
  return Response.json({ user });
}
