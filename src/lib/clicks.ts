import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { detectBot, parseUserAgent } from "@/lib/ua";
import { ipHashFrom } from "@/lib/request-meta";

// The same visitor reloading a page three times is one visit, not three clicks.
const DEDUPE_WINDOW_MS = 30_000;

export type ClickOutcome = "recorded" | "duplicate" | "bot";

function hashOf(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function referrerHostOf(request: Request): string | null {
  const referrer = request.headers.get("referer");
  if (!referrer) return null;
  try {
    return new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export async function recordClick(
  request: Request,
  linkId: string,
  source: "REDIRECT" | "QR" | "API" = "REDIRECT",
): Promise<ClickOutcome> {
  const userAgent = request.headers.get("user-agent");
  const { isBot, reason } = detectBot(userAgent);
  const ipHash = ipHashFrom(request);
  const uaHash = userAgent ? hashOf(userAgent) : null;
  const { browser, os, deviceType } = parseUserAgent(userAgent);

  if (isBot) {
    // Kept, not thrown away: the analytics screen can show what was filtered and
    // why, which is the honest version of "we removed bots".
    await prisma.click.create({
      data: {
        linkId,
        source,
        isBot: true,
        botReason: reason,
        ipHash,
        uaHash,
        browser,
        os,
        deviceType,
        referrerHost: referrerHostOf(request),
      },
    });
    return "bot";
  }

  if (ipHash && uaHash) {
    const recent = await prisma.click.findFirst({
      where: {
        linkId,
        ipHash,
        uaHash,
        isBot: false,
        clickedAt: { gte: new Date(Date.now() - DEDUPE_WINDOW_MS) },
      },
      select: { id: true },
    });
    if (recent) return "duplicate";
  }

  // One transaction: the click row and the counter move together or not at all.
  await prisma.$transaction([
    prisma.click.create({
      data: {
        linkId,
        source,
        ipHash,
        uaHash,
        browser,
        os,
        deviceType,
        referrerHost: referrerHostOf(request),
      },
    }),
    prisma.link.update({ where: { id: linkId }, data: { clickCount: { increment: 1 } } }),
  ]);

  return "recorded";
}
