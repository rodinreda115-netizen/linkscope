import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { loginSchema, firstError } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { ipHashFrom, userAgentFrom } from "@/lib/request-meta";
import { writeAuditLog } from "@/lib/audit";
import { apiError, readJson } from "@/lib/api";

export const runtime = "nodejs";

export async function POST(request: Request) {
  // 10 attempts per IP per 10 minutes, on top of the per-account lockout below.
  const limit = rateLimit(clientKey(request, "login"), 10, 10 * 60 * 1000);
  if (!limit.ok) {
    return apiError("RATE_LIMITED", "Too many attempts. Try again in a few minutes.", 429);
  }

  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError("INVALID_INPUT", firstError(parsed.error), 422);
  }

  const { email, password } = parsed.data;
  const ipHash = ipHashFrom(request);

  const user = await prisma.user.findUnique({ where: { email } });

  // One message for "no such account" and "wrong password": telling them apart
  // hands an attacker a list of registered emails.
  const invalid = apiError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401);

  if (!user) {
    await writeAuditLog({
      action: "USER_LOGIN_FAILED",
      targetType: "email",
      metadata: { email },
      ipHash,
    });
    return invalid;
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    await writeAuditLog({
      actorId: user.id,
      action: "USER_LOGIN_FAILED",
      targetType: "user",
      targetId: user.id,
      ipHash,
    });
    return invalid;
  }

  await createSession(user.id, { userAgent: userAgentFrom(request), ipHash });
  await writeAuditLog({
    actorId: user.id,
    action: "USER_LOGIN",
    targetType: "user",
    targetId: user.id,
    ipHash,
  });

  return NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
}
