import { webSessions } from "@/server/auth";

export async function POST(request: Request) {
  const token = webSessions.readCookie(request.headers.get("cookie"));
  if (token) await webSessions.revoke(token);
  return Response.json({ ok: true }, { headers: { "Set-Cookie": webSessions.clearCookie() } });
}
