import { refreshTokenSchema } from "@coreexam/shared";
import { getDesktopTokens } from "@/server/auth";
import { badRequest, errorResponse } from "@/server/http";

export async function POST(request: Request) {
  try {
    const parsed = refreshTokenSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest("Missing refreshToken");
    const pair = await getDesktopTokens().refresh(parsed.data.refreshToken);
    if (!pair) return Response.json({ error: "Invalid or revoked refresh token" }, { status: 401 });
    return Response.json(pair);
  } catch (error) {
    return errorResponse(error);
  }
}
