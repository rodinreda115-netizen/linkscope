import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { dailyClicks, ownerTotals } from "@/lib/stats";
import { ActivityChart } from "@/components/activity-chart";
import { IconInbox, IconPlus } from "@/components/icons";

export const metadata = { title: "Dashboard — LinkScope" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");

  const [totals, points, recent] = await Promise.all([
    ownerTotals(user.id),
    dailyClicks(user.id, 14),
    prisma.link.findMany({
      where: { ownerId: user.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, slug: true, title: true, domain: true, clickCount: true, isActive: true },
    }),
  ]);

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <h1>Hello, {user.name}</h1>
          <p>Here is what your links did in the last two weeks.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link className="btn btn-ghost" href="/dashboard/links">
            View all links
          </Link>
          <Link className="btn btn-primary" href="/dashboard/links">
            <IconPlus />
            New link
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Total links</span>
          <span className="stat-value">{totals.links}</span>
          <span className="stat-note">
            {totals.active} active · {totals.disabled} disabled
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total clicks</span>
          <span className="stat-value">{totals.clicks}</span>
          <span className="stat-note">bots excluded from the counter</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Clicks, 7 days</span>
          <span className="stat-value">{totals.clicksLastWeek}</span>
          <span className="stat-note">real visits only</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Visitors, 7 days</span>
          <span className="stat-value">{totals.visitorsLastWeek}</span>
          <span className="stat-note">distinct visitors, not clicks</span>
        </div>
      </div>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <h2 className="card-title">Activity</h2>
            <span className="hint">clicks per day · last 14 days</span>
          </div>
          <div className="panel-body">
            <ActivityChart points={points.map(({ label, value }) => ({ label, value }))} />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="card-title">Newest links</h2>
            <Link href="/dashboard/links" className="hint">
              All links
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="empty" style={{ padding: "var(--sp-8) var(--sp-5)" }}>
              <span className="empty-icon">
                <IconInbox />
              </span>
              <h3>No links yet</h3>
              <p>Your newest short links show up here with their click count.</p>
              <Link className="btn btn-primary btn-sm" href="/dashboard/links">
                Create the first link
              </Link>
            </div>
          ) : (
            <div className="list">
              {recent.map((item) => (
                <div key={item.id} className="list-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="list-title">{item.title ?? item.domain ?? "Untitled link"}</div>
                    <div className="list-sub">
                      /r/{item.slug}
                      {item.isActive ? "" : " · disabled"}
                    </div>
                  </div>
                  <span className="count-pill">{item.clickCount} clicks</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: "var(--sp-4)" }}>
        <div className="panel-head">
          <h2 className="card-title">Account</h2>
          <span className={user.role === "ADMIN" ? "badge badge-admin" : "badge"}>{user.role}</span>
        </div>
        <div className="panel-body">
          <dl className="kv-inline">
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Session</dt>
              <dd>30 days, revocable</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
