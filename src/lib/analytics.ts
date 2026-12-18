import { prisma } from "@/lib/db";
import { dailyClicks, type DailyPoint } from "@/lib/stats";

// Analytics for one account. Every query is scoped by ownerId through the links
// table, and every one of them ignores rows flagged isBot, so the numbers on
// this screen match the click counters the dashboard already shows.

export type Breakdown = { label: string; value: number; share: number };

export type Dimension = "device" | "browser" | "referrer" | "country" | "botReason";

export type TopLink = {
  id: string;
  slug: string;
  title: string | null;
  domain: string | null;
  clickCount: number;
  isActive: boolean;
};

export type AnalyticsOverview = {
  days: number;
  clicks: number;
  visitors: number;
  bots: number;
  links: number;
  points: DailyPoint[];
  busiest: { label: string; value: number } | null;
  devices: Breakdown[];
  browsers: Breakdown[];
  referrers: Breakdown[];
  countries: Breakdown[];
  botReasons: Breakdown[];
  topLinks: TopLink[];
};

function startOfRange(days: number): Date {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return start;
}

function toBreakdown(
  rows: Array<{ label: string | null; count: bigint }>,
  fallback: string,
): Breakdown[] {
  const total = rows.reduce((sum, row) => sum + Number(row.count), 0);
  return rows.map((row) => {
    const value = Number(row.count);
    return {
      label: row.label && row.label.trim() !== "" ? row.label : fallback,
      value,
      share: total > 0 ? Math.round((value / total) * 100) : 0,
    };
  });
}

// The column is chosen in TypeScript, never built from user input, so each
// branch below is its own static query. No string concatenation reaches SQL.
async function breakdown(
  ownerId: string,
  dimension: Dimension,
  days: number,
  fallback: string,
): Promise<Breakdown[]> {
  const start = startOfRange(days);

  if (dimension === "botReason") {
    const rows = await prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
      SELECT c."botReason" AS label, COUNT(*)::bigint AS count
      FROM "clicks" c
      JOIN "links" l ON l.id = c."linkId"
      WHERE l."ownerId" = ${ownerId}
        AND c."isBot" = true
        AND c."clickedAt" >= ${start}
      GROUP BY 1
      ORDER BY 2 DESC
      LIMIT 5
    `;
    return toBreakdown(rows, fallback);
  }

  const rows =
    dimension === "device"
      ? await prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
          SELECT c."deviceType" AS label, COUNT(*)::bigint AS count
          FROM "clicks" c
          JOIN "links" l ON l.id = c."linkId"
          WHERE l."ownerId" = ${ownerId} AND c."isBot" = false AND c."clickedAt" >= ${start}
          GROUP BY 1 ORDER BY 2 DESC LIMIT 5
        `
      : dimension === "browser"
        ? await prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
            SELECT c."browser" AS label, COUNT(*)::bigint AS count
            FROM "clicks" c
            JOIN "links" l ON l.id = c."linkId"
            WHERE l."ownerId" = ${ownerId} AND c."isBot" = false AND c."clickedAt" >= ${start}
            GROUP BY 1 ORDER BY 2 DESC LIMIT 5
          `
        : dimension === "referrer"
          ? await prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
              SELECT c."referrerHost" AS label, COUNT(*)::bigint AS count
              FROM "clicks" c
              JOIN "links" l ON l.id = c."linkId"
              WHERE l."ownerId" = ${ownerId} AND c."isBot" = false AND c."clickedAt" >= ${start}
              GROUP BY 1 ORDER BY 2 DESC LIMIT 5
            `
          : await prisma.$queryRaw<Array<{ label: string | null; count: bigint }>>`
              SELECT c."country" AS label, COUNT(*)::bigint AS count
              FROM "clicks" c
              JOIN "links" l ON l.id = c."linkId"
              WHERE l."ownerId" = ${ownerId} AND c."isBot" = false AND c."clickedAt" >= ${start}
              GROUP BY 1 ORDER BY 2 DESC LIMIT 5
            `;

  return toBreakdown(rows, fallback);
}

export async function analyticsOverview(ownerId: string, days = 30): Promise<AnalyticsOverview> {
  const start = startOfRange(days);

  const [totals, botTotal, links, points, devices, browsers, referrers, countries, botReasons, topLinks] =
    await Promise.all([
      prisma.$queryRaw<Array<{ clicks: bigint; visitors: bigint }>>`
        SELECT COUNT(*)::bigint AS clicks, COUNT(DISTINCT c."ipHash")::bigint AS visitors
        FROM "clicks" c
        JOIN "links" l ON l.id = c."linkId"
        WHERE l."ownerId" = ${ownerId}
          AND c."isBot" = false
          AND c."clickedAt" >= ${start}
      `,
      prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT COUNT(*)::bigint AS count
        FROM "clicks" c
        JOIN "links" l ON l.id = c."linkId"
        WHERE l."ownerId" = ${ownerId}
          AND c."isBot" = true
          AND c."clickedAt" >= ${start}
      `,
      prisma.link.count({ where: { ownerId, deletedAt: null } }),
      dailyClicks(ownerId, days),
      breakdown(ownerId, "device", days, "Unknown device"),
      breakdown(ownerId, "browser", days, "Unknown browser"),
      breakdown(ownerId, "referrer", days, "Direct / no referrer"),
      breakdown(ownerId, "country", days, "Unknown country"),
      breakdown(ownerId, "botReason", days, "Unspecified"),
      prisma.link.findMany({
        where: { ownerId, deletedAt: null },
        orderBy: [{ clickCount: "desc" }, { createdAt: "desc" }],
        take: 6,
        select: { id: true, slug: true, title: true, domain: true, clickCount: true, isActive: true },
      }),
    ]);

  const clicks = Number(totals[0]?.clicks ?? 0);
  const visitors = Number(totals[0]?.visitors ?? 0);
  const bots = Number(botTotal[0]?.count ?? 0);

  const busiestPoint = points.reduce<DailyPoint | null>(
    (best, point) => (point.value > 0 && (best === null || point.value > best.value) ? point : best),
    null,
  );

  return {
    days,
    clicks,
    visitors,
    bots,
    links,
    points,
    busiest: busiestPoint ? { label: busiestPoint.label, value: busiestPoint.value } : null,
    devices,
    browsers,
    referrers,
    countries,
    botReasons,
    topLinks,
  };
}
