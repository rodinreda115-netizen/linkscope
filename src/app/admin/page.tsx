import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export const metadata = { title: "Admin — LinkScope" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");

  // Role is checked on the server, not hidden in the UI. A USER who types the
  // URL gets this card, not the data.
  if (user.role !== "ADMIN") {
    return (
      <main className="container page narrow">
        <h1>403</h1>
        <div className="card">
          <p className="card-title">Admins only</p>
          <p className="card-hint">
            Your account role is <strong>{user.role}</strong>. Ask an admin to promote you to ADMIN.
          </p>
        </div>
      </main>
    );
  }

  const [userCount, sessionCount, recentAudit] = await Promise.all([
    prisma.user.count(),
    prisma.session.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, action: true, targetType: true, createdAt: true },
    }),
  ]);

  return (
    <main className="container page">
      <h1>Admin</h1>
      <div className="grid-3">
        <div className="card">
          <p className="card-title">{userCount}</p>
          <p className="card-hint">registered users</p>
        </div>
        <div className="card">
          <p className="card-title">{sessionCount}</p>
          <p className="card-hint">active sessions</p>
        </div>
        <div className="card">
          <p className="card-title">Audit trail</p>
          <p className="card-hint">newest {recentAudit.length} events</p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <p className="card-title">Recent audit events</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, marginTop: 10 }}>
          <thead>
            <tr style={{ textAlign: "left", color: "var(--ink-soft)" }}>
              <th style={{ padding: "8px 6px", borderBottom: "1px solid var(--line)" }}>Action</th>
              <th style={{ padding: "8px 6px", borderBottom: "1px solid var(--line)" }}>Target</th>
              <th style={{ padding: "8px 6px", borderBottom: "1px solid var(--line)" }}>When</th>
            </tr>
          </thead>
          <tbody>
            {recentAudit.map((row) => (
              <tr key={row.id.toString()}>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid var(--line)" }}>
                  {row.action}
                </td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid var(--line)" }}>
                  {row.targetType ?? "—"}
                </td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid var(--line)" }}>
                  {row.createdAt.toISOString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
