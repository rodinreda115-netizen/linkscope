import { Prisma, type Link } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { checkCustomSlug, randomSlug } from "@/lib/slug";
import { checkDestination } from "@/lib/security/ssrf";

export const PAGE_SIZE = 20;

export type LinkError = { code: string; message: string; status: number };

const SLUG_ATTEMPTS = 5;

function domainOf(url: URL): string {
  return url.hostname.replace(/^www\./, "").toLowerCase();
}

export type CreateLinkInput = {
  ownerId: string;
  destinationUrl: string;
  title?: string | null;
  slug?: string | null;
};

export async function createLink(
  input: CreateLinkInput,
): Promise<{ ok: true; link: Link } | { ok: false; error: LinkError }> {
  const destination = await checkDestination(input.destinationUrl);
  if (!destination.ok) {
    return { ok: false, error: { code: "BAD_DESTINATION", message: destination.reason, status: 422 } };
  }

  let slug = input.slug?.trim() ?? "";

  if (slug) {
    const problem = checkCustomSlug(slug);
    if (problem) {
      return { ok: false, error: { code: "BAD_SLUG", message: problem, status: 422 } };
    }
    const taken = await prisma.link.findUnique({ where: { slug }, select: { id: true } });
    if (taken) {
      return { ok: false, error: { code: "SLUG_TAKEN", message: "That short code is already in use", status: 409 } };
    }
  }

  // A random slug can collide. The unique index is the real guard, so retry a
  // few times instead of checking first and hoping nobody else is writing.
  const attempts = slug ? 1 : SLUG_ATTEMPTS;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    if (!slug) slug = randomSlug();
    try {
      const link = await prisma.link.create({
        data: {
          ownerId: input.ownerId,
          slug,
          destinationUrl: destination.url.href,
          title: input.title?.trim() || null,
          domain: domainOf(destination.url),
        },
      });
      return { ok: true, link };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        if (input.slug) {
          return { ok: false, error: { code: "SLUG_TAKEN", message: "That short code is already in use", status: 409 } };
        }
        slug = "";
        continue;
      }
      throw error;
    }
  }

  return { ok: false, error: { code: "SLUG_RETRY", message: "Could not create a short code, try again", status: 500 } };
}

export type ListLinksInput = {
  ownerId: string;
  q?: string | null;
  page?: number;
  status?: "all" | "active" | "disabled";
};

export async function listLinks(input: ListLinksInput) {
  const q = input.q?.trim() ?? "";
  const page = Math.max(1, Math.floor(input.page ?? 1));

  const where: Prisma.LinkWhereInput = {
    ownerId: input.ownerId,
    deletedAt: null,
    ...(input.status === "active" ? { isActive: true } : {}),
    ...(input.status === "disabled" ? { isActive: false } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { destinationUrl: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { domain: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [links, total, totals] = await Promise.all([
    prisma.link.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        title: true,
        destinationUrl: true,
        domain: true,
        clickCount: true,
        isActive: true,
        health: true,
        createdAt: true,
      },
    }),
    prisma.link.count({ where }),
    prisma.link.aggregate({
      where: { ownerId: input.ownerId, deletedAt: null },
      _sum: { clickCount: true },
      _count: { _all: true },
    }),
  ]);

  return {
    links,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    totalClicks: totals._sum.clickCount ?? 0,
    totalLinks: totals._count._all,
  };
}

export type UpdateLinkInput = {
  ownerId: string;
  id: string;
  title?: string | null;
  destinationUrl?: string;
  slug?: string;
  isActive?: boolean;
};

export async function updateLink(
  input: UpdateLinkInput,
): Promise<{ ok: true; link: Link } | { ok: false; error: LinkError }> {
  // The ownerId in the filter is the authorization check: a link that belongs
  // to somebody else is indistinguishable from a link that does not exist.
  const existing = await prisma.link.findFirst({
    where: { id: input.id, ownerId: input.ownerId, deletedAt: null },
  });
  if (!existing) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Link not found", status: 404 } };
  }

  const data: Prisma.LinkUpdateInput = {};

  if (input.title !== undefined) {
    data.title = input.title?.trim() || null;
  }

  if (input.destinationUrl !== undefined) {
    const destination = await checkDestination(input.destinationUrl);
    if (!destination.ok) {
      return { ok: false, error: { code: "BAD_DESTINATION", message: destination.reason, status: 422 } };
    }
    data.destinationUrl = destination.url.href;
    data.domain = domainOf(destination.url);
    // The destination changed, so the old health verdict says nothing about it.
    data.health = "UNKNOWN";
  }

  if (input.slug !== undefined && input.slug !== existing.slug) {
    const problem = checkCustomSlug(input.slug);
    if (problem) {
      return { ok: false, error: { code: "BAD_SLUG", message: problem, status: 422 } };
    }
    const taken = await prisma.link.findUnique({ where: { slug: input.slug }, select: { id: true } });
    if (taken) {
      return { ok: false, error: { code: "SLUG_TAKEN", message: "That short code is already in use", status: 409 } };
    }
    data.slug = input.slug;
  }

  if (input.isActive !== undefined) {
    data.isActive = input.isActive;
  }

  try {
    const link = await prisma.link.update({ where: { id: existing.id }, data });
    return { ok: true, link };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: { code: "SLUG_TAKEN", message: "That short code is already in use", status: 409 } };
    }
    throw error;
  }
}

export async function softDeleteLink(input: {
  ownerId: string;
  id: string;
}): Promise<{ ok: true } | { ok: false; error: LinkError }> {
  const existing = await prisma.link.findFirst({
    where: { id: input.id, ownerId: input.ownerId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Link not found", status: 404 } };
  }

  // Soft delete: the clicks and the history stay, the link stops resolving.
  await prisma.link.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), isActive: false },
  });
  return { ok: true };
}
