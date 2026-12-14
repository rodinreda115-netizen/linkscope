import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "Dashboard — LinkScope" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");

  return (
    <main className="container page">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ marginBottom: 6 }}>Hello, {user.name}</h1>
          <p className="hint">This page only renders for a valid session.</p>
        </div>
        <LogoutButton />
      </div>

      <div className="grid-3" style={{ marginTop: 22 }}>
        <div className="card">
          <p className="card-title">Your account</p>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>Name</dt>
            <dd>{user.name}</dd>
            <dt>Email</dt>
            <dd>{user.email}</dd>
            <dt>Role</dt>
            <dd>
              <span className={user.role === "ADMIN" ? "badge badge-admin" : "badge"}>
                {user.role}
              </span>
            </dd>
          </dl>
        </div>
        <div className="card">
          <p className="card-title">Session</p>
          <p className="card-hint">
            A 30-day session row in the database, keyed by the SHA-256 of the cookie value. Logging
            out deletes that row immediately.
          </p>
          <p className="card-hint" style={{ marginTop: 10 }}>
            Next up on Day 3: adding links, the <code>/r/[slug]</code> redirect and click
            recording.
          </p>
        </div>
        <div className="card">
          <p className="card-title">Admin area</p>
          <p className="card-hint">
            {user.role === "ADMIN"
              ? "You have access to the admin area."
              : "Only accounts with the ADMIN role get in. Ask an admin to promote you."}
          </p>
          {user.role === "ADMIN" ? (
            <p style={{ marginTop: 10 }}>
              <Link href="/admin">Open admin</Link>
            </p>
          ) : null}
        </div>
      </div>
    </main>
  );
}
