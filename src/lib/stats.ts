import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export type DailyPoint = { date: string; label: string; value: number };

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function labelOf(date: Date): string {
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

function startOfRange(days: number): Date {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return start;
}

// Clicks per day for the whole account. Raw SQL because the ORM cannot group by
// a truncated date; the join still uses the (linkId, clickedAt) index.
export async function dailyClicks(ownerId: string, days = 14): Promise<DailyPoint[]> {
  const start = startOfRange(days);
  const rows = await prisma.$queryRaw<Array<{ day: Date; count: bigint }>>`
    SELECT date_trunc('day', c."clickedAt") AS day, COUNT(*)::bigint AS count
    FROM "clicks" c
    JOIN "links" l ON l.id = c."linkId"
    WHERE l."ownerId" = ${ownerId}
      AND c."isBot" = false
      AND c."clickedAt" >= ${start}
    GROUP BY 1
    ORDER BY 1
  `;

  const byDay = new Map(rows.map((row) => [dayKey(new Date(row.day)), Number(row.count)]));
  const points: DailyPoint[] = [];
  for (let index = 0; index < days; index += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = dayKey(date);
    points.push({ date: key, label: labelOf(date), value: byDay.get(key) ?? 0 });
  }
  return points;
}

// One query for the sparkline of every row on the page, not one query per row.
export async function linkSparklines(linkIds: string[], days = 7): Promise<Record<string, number[]>> {
  if (linkIds.length === 0) return {};
  const start = startOfRange(days);

  const rows = await prisma.$queryRaw<Array<{ linkId: string; day: Date; count: bigint }>>`
    SELECT c."linkId" AS "linkId", date_trunc('day', c."clickedAt") AS day, COUNT(*)::bigint AS count
    FROM "clicks" c
    WHERE c."linkId" IN (${Prisma.join(linkIds)})
      AND c."isBot" = false
      AND c."clickedAt" >= ${start}
    GROUP BY 1, 2
    ORDER BY 2
  `;

  const map: Record<string, number[]> = {};
  for (const id of linkIds) map[id] = new Array(days).fill(0);

  for (const row of rows) {
    const day = new Date(row.day);
    const index = Math.round(
      (Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()) - start.getTime()) / 86_400_000,
    );
    if (index >= 0 && index < days) map[row.linkId][index] = Number(row.count);
  }
  return map;
}

export async function ownerTotals(ownerId: string) {
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);

  const [links, active, clickSum, clicksLastWeek, visitors] = await Promise.all([
    prisma.link.count({ where: { ownerId, deletedAt: null } }),
    prisma.link.count({ where: { ownerId, deletedAt: null, isActive: true } }),
    prisma.link.aggregate({ where: { ownerId, deletedAt: null }, _sum: { clickCount: true } }),
    prisma.click.count({
      where: { link: { ownerId }, isBot: false, clickedAt: { gte: sevenDaysAgo } },
    }),
    // Distinct hashed visitors, not clicks: one person opening three links is
    // one visitor and three clicks, and a dashboard that mixes them up lies.
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(DISTINCT c."ipHash")::bigint AS count
      FROM "clicks" c
      JOIN "links" l ON l.id = c."linkId"
      WHERE l."ownerId" = ${ownerId}
        AND c."isBot" = false
        AND c."clickedAt" >= ${sevenDaysAgo}
    `,
  ]);

  return {
    links,
    active,
    disabled: links - active,
    clicks: clickSum._sum.clickCount ?? 0,
    clicksLastWeek,
    visitorsLastWeek: Number(visitors[0]?.count ?? 0),
  };
}
