import { NextResponse } from "next/server";
import { z } from "zod";
import { softDeleteLink, updateLink } from "@/lib/links";
import { getSessionUser } from "@/lib/session";
import { apiError, readJson } from "@/lib/api";
import { writeAuditLog } from "@/lib/audit";
import { ipHashFrom } from "@/lib/request-meta";
import { firstError } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z
  .object({
    title: z.string().trim().max(300).nullable().optional(),
    destinationUrl: z.string().trim().min(4).max(2048).optional(),
    slug: z.string().trim().min(3).max(32).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: "Nothing to update" });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return apiError("UNAUTHORIZED", "Log in first", 401);

  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError("INVALID_INPUT", firstError(parsed.error), 422);
  }

  const result = await updateLink({ ownerId: user.id, id, ...parsed.data });
  if (!result.ok) {
    return apiError(result.error.code, result.error.message, result.error.status);
  }

  await writeAuditLog({
    actorId: user.id,
    action: parsed.data.isActive === false ? "LINK_DISABLED" : "LINK_UPDATED",
    targetType: "link",
    targetId: result.link.id,
    metadata: { slug: result.link.slug, fields: Object.keys(parsed.data) },
    ipHash: ipHashFrom(request),
  });

  return NextResponse.json({
    link: {
      id: result.link.id,
      slug: result.link.slug,
      title: result.link.title,
      destinationUrl: result.link.destinationUrl,
      isActive: result.link.isActive,
    },
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return apiError("UNAUTHORIZED", "Log in first", 401);

  const { id } = await context.params;
  const result = await softDeleteLink({ ownerId: user.id, id });
  if (!result.ok) {
    return apiError(result.error.code, result.error.message, result.error.status);
  }

  await writeAuditLog({
    actorId: user.id,
    action: "LINK_DELETED",
    targetType: "link",
    targetId: id,
    ipHash: ipHashFrom(request),
  });

  return NextResponse.json({ ok: true });
}
