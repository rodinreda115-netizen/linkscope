import { NextResponse } from "next/server";
import { z } from "zod";
import { createLink, listLinks } from "@/lib/links";
import { getSessionUser } from "@/lib/session";
import { apiError, readJson } from "@/lib/api";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { ipHashFrom } from "@/lib/request-meta";
import { firstError } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  destinationUrl: z.string().trim().min(4, "Enter a destination URL").max(2048),
  title: z.string().trim().max(300).optional().nullable(),
  slug: z.string().trim().max(32).optional().nullable(),
});

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return apiError("UNAUTHORIZED", "Log in first", 401);

  const url = new URL(request.url);
  const q = url.searchParams.get("q");
  const page = Number(url.searchParams.get("page") ?? "1");

  const result = await listLinks({ ownerId: user.id, q, page: Number.isFinite(page) ? page : 1 });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return apiError("UNAUTHORIZED", "Log in first", 401);

  // 30 new links per IP per 10 minutes. A person adding links by hand never
  // gets close; a script filling the table does.
  const limit = rateLimit(clientKey(request, "links:create"), 30, 10 * 60 * 1000);
  if (!limit.ok) {
    return apiError("RATE_LIMITED", "Too many links created. Try again in a few minutes.", 429);
  }

  const parsed = createSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError("INVALID_INPUT", firstError(parsed.error), 422);
  }

  const result = await createLink({
    ownerId: user.id,
    destinationUrl: parsed.data.destinationUrl,
    title: parsed.data.title ?? null,
    slug: parsed.data.slug ?? null,
  });

  if (!result.ok) {
    return apiError(result.error.code, result.error.message, result.error.status);
  }

  await writeAuditLog({
    actorId: user.id,
    action: "LINK_CREATED",
    targetType: "link",
    targetId: result.link.id,
    metadata: { slug: result.link.slug, domain: result.link.domain },
    ipHash: ipHashFrom(request),
  });

  return NextResponse.json(
    {
      link: {
        id: result.link.id,
        slug: result.link.slug,
        title: result.link.title,
        destinationUrl: result.link.destinationUrl,
        clickCount: result.link.clickCount,
      },
    },
    { status: 201 },
  );
}
