import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { signupSchema, firstError } from "@/lib/validators";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { ipHashFrom, userAgentFrom } from "@/lib/request-meta";
import { writeAuditLog } from "@/lib/audit";
import { apiError, readJson } from "@/lib/api";

export const runtime = "nodejs";

export async function POST(request: Request) {
  // 5 signups per IP per 10 minutes: a real person never needs more.
  const limit = rateLimit(clientKey(request, "signup"), 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return apiError("RATE_LIMITED", "Too many attempts. Try again in a few minutes.", 429);
  }

  const parsed = signupSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError("INVALID_INPUT", firstError(parsed.error), 422);
  }

  const { name, email, password } = parsed.data;
  const ipHash = ipHashFrom(request);

  try {
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true, email: true, name: true, role: true },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "USER_SIGNUP",
      targetType: "user",
      targetId: user.id,
      ipHash,
    });
    await createSession(user.id, { userAgent: userAgentFrom(request), ipHash });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    // The unique index on users.email is the real guard; two requests can pass
    // the "does this email exist?" check at the same moment.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return apiError("EMAIL_TAKEN", "This email is already registered.", 409);
    }
    console.error("signup failed", error);
    return apiError("INTERNAL", "Something went wrong. Try again.", 500);
  }
}
