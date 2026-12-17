import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { recordClick } from "@/lib/clicks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The redirect is a route handler, not a page: no React render, no layout, and
// the click is written on the server before the browser is told where to go.
function messagePage(status: number, title: string, detail: string) {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta name="robots" content="noindex">
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f1e8;color:#1c1a17;
       font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  .card{max-width:420px;padding:28px 26px;background:#fffdfa;border:1px solid #e3d8c9;border-radius:10px;
        box-shadow:0 10px 28px rgba(28,26,23,.08)}
  h1{margin:0 0 8px;font-size:22px;color:#6b1f2e}
  p{margin:0;color:#6b6357;font-size:15px;line-height:1.6}
</style></head>
<body><div class="card"><h1>${title}</h1><p>${detail}</p></div></body></html>`;
  return new NextResponse(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

async function resolveLink(slug: string) {
  const link = await prisma.link.findUnique({
    where: { slug },
    select: {
      id: true,
      destinationUrl: true,
      isActive: true,
      expiresAt: true,
      deletedAt: true,
    },
  });

  if (!link || link.deletedAt) {
    return { error: messagePage(404, "Link not found", "This short link does not exist, or it was deleted.") };
  }
  if (!link.isActive) {
    return { error: messagePage(410, "Link disabled", "The owner turned this link off.") };
  }
  if (link.expiresAt && link.expiresAt.getTime() <= Date.now()) {
    return { error: messagePage(410, "Link expired", "This short link reached its expiry date.") };
  }
  return { link };
}

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const resolved = await resolveLink(slug);
  if ("error" in resolved) return resolved.error;

  // Written before the redirect goes out. A 307 keeps the method and is not
  // cached, so every visit comes back to us and gets counted.
  await recordClick(request, resolved.link.id, "REDIRECT");

  return new NextResponse(null, {
    status: 307,
    headers: {
      location: resolved.link.destinationUrl,
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

export async function HEAD(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const resolved = await resolveLink(slug);
  if ("error" in resolved) return resolved.error;

  // A HEAD request is a check, not a visit: it answers with the same headers and
  // records nothing.
  return new NextResponse(null, {
    status: 307,
    headers: {
      location: resolved.link.destinationUrl,
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}
