import { NextResponse } from "next/server";
import { destroySession, getSessionUser } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { ipHashFrom } from "@/lib/request-meta";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getSessionUser();
  await destroySession();

  if (user) {
    await writeAuditLog({
      actorId: user.id,
      action: "USER_LOGOUT",
      targetType: "user",
      targetId: user.id,
      ipHash: ipHashFrom(request),
    });
  }

  return NextResponse.json({ ok: true });
}
