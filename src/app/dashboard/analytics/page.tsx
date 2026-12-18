import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { analyticsOverview, type Breakdown } from "@/lib/analytics";
import { ActivityChart } from "@/components/activity-chart";
import { IconInbox } from "@/components/icons";

export const metadata = { title: "Analytics — LinkScope" };
export const dynamic = "force-dynamic";

function BreakdownList({ rows, empty }: { rows: Breakdown[]; empty: string }) {
  if (rows.length === 0) {
    return (
      <p className="hint" style={{ padding: "var(--sp-5)" }}>
        {empty}
      </p>
    );
  }

  return (
    <div className="list">
      {rows.map((row) => (
        <div key={row.label} className="list-row">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="list-title">{row.label}</div>
            <div
              style={{
                marginTop: 6,
                height: 6,
                borderRadius: 999,
                background: "var(--brand-soft)",
              }}
            >
              <div
                style={{
                  width: `${Math.max(row.share, 2)}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: "var(--brand)",
                }}
              />
            </div>
          </div>
          <span className="count-pill">
            {row.value} · {row.share}%
          </span>
        </div>
      ))}
    </div>
  );
}

export default async function AnalyticsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard/analytics");

  const data = await analyticsOverview(user.id, 30);
  const windowLabel = `last ${data.days} days`;

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <h1>Analytics</h1>
          <p>Where your clicks come from, and what the bot filter kept out.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link className="btn btn-ghost" href="/dashboard">
            Back to dashboard
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Clicks</span>
          <span className="stat-value">{data.clicks}</span>
          <span className="stat-note">{windowLabel} · bots excluded</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Unique visitors</span>
          <span className="stat-value">{data.visitors}</span>
          <span className="stat-note">hashed, never stored raw</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Filtered as bots</span>
          <span className="stat-value">{data.bots}</span>
          <span className="stat-note">kept for review, not counted</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Busiest day</span>
          <span className="stat-value">{data.busiest ? data.busiest.value : 0}</span>
          <span className="stat-note">
            {data.busiest ? `${data.busiest.label} clicks in a day` : "no clicks yet"}
          </span>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2 className="card-title">Activity</h2>
          <span className="hint">clicks per day · {windowLabel}</span>
        </div>
        <div className="panel-body">
          <ActivityChart points={data.points.map(({ label, value }) => ({ label, value }))} />
        </div>
      </section>

      <div className="grid-3" style={{ marginTop: "var(--sp-4)" }}>
        <section className="panel">
          <div className="panel-head">
            <h2 className="card-title">Devices</h2>
            <span className="hint">top {data.devices.length || 5}</span>
          </div>
          <BreakdownList rows={data.devices} empty="No device data yet." />
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="card-title">Browsers</h2>
            <span className="hint">top {data.browsers.length || 5}</span>
          </div>
          <BreakdownList rows={data.browsers} empty="No browser data yet." />
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="card-title">Referrers</h2>
            <span className="hint">where the visit started</span>
          </div>
          <BreakdownList rows={data.referrers} empty="No referrer data yet." />
        </section>
      </div>

      <div className="dash-grid" style={{ marginTop: "var(--sp-4)" }}>
        <section className="panel">
          <div className="panel-head">
            <h2 className="card-title">Top links</h2>
            <Link href="/dashboard/links" className="hint">
              All links
            </Link>
          </div>
          {data.topLinks.length === 0 ? (
            <div className="empty" style={{ padding: "var(--sp-8) var(--sp-5)" }}>
              <span className="empty-icon">
                <IconInbox />
              </span>
              <h3>No links yet</h3>
              <p>Create a link and its clicks start showing up here.</p>
              <Link className="btn btn-primary btn-sm" href="/dashboard/links">
                Create the first link
              </Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Link</th>
                    <th style={{ textAlign: "right" }}>Clicks</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topLinks.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="list-title">{item.title ?? item.domain ?? "Untitled link"}</div>
                        <div className="list-sub">
                          /r/{item.slug}
                          {item.isActive ? "" : " · disabled"}
                        </div>
                      </td>
                      <td className="num" style={{ textAlign: "right" }}>
                        {item.clickCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="card-title">Countries</h2>
            <span className="hint">from the edge headers</span>
          </div>
          <BreakdownList rows={data.countries} empty="No country data yet." />
        </section>
      </div>

      <section className="panel" style={{ marginTop: "var(--sp-4)" }}>
        <div className="panel-head">
          <h2 className="card-title">Filtered traffic</h2>
          <span className="hint">{data.bots} bot hits in the {windowLabel}</span>
        </div>
        <div className="panel-body">
          <p className="hint" style={{ marginBottom: "var(--sp-3)" }}>
            Bot hits are stored, not deleted, so the filter can be checked instead of trusted. They
            never touch a link&apos;s click counter.
          </p>
          <BreakdownList rows={data.botReasons} empty="No bot traffic in this window." />
        </div>
      </section>
    </>
  );
}
