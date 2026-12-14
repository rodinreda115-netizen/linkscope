import Link from "next/link";

export default function HomePage() {
  return (
    <main className="container page">
      <section className="hero">
        <span className="badge">Day 2 · auth is live</span>
        <h1 style={{ marginTop: 14 }}>Every link, one place, fully measured.</h1>
        <p>
          LinkScope shortens links, reads their metadata, counts real clicks and tells you when a
          destination stops working. This build has the project scaffold, the database layer and a
          complete authentication flow.
        </p>
        <div className="row" style={{ marginTop: 18 }}>
          <Link className="btn btn-primary" href="/register">
            Create an account
          </Link>
          <Link className="btn btn-ghost" href="/login">
            Log in
          </Link>
          <Link className="btn btn-ghost" href="/api/health">
            Health check
          </Link>
        </div>
      </section>

      <hr className="divider" />

      <div className="grid-3">
        <div className="card">
          <p className="card-title">Sessions, not just passwords</p>
          <p className="card-hint">
            The browser holds a random token; the database keeps only its SHA-256. Logging out
            deletes the row, so the cookie is dead everywhere at once.
          </p>
        </div>
        <div className="card">
          <p className="card-title">Protected routes</p>
          <p className="card-hint">
            <code>proxy.ts</code> blocks unauthenticated requests before the page renders, and every
            server page checks the session again. Two locks, one door.
          </p>
        </div>
        <div className="card">
          <p className="card-title">Everything is audited</p>
          <p className="card-hint">
            Signup, login, failed login and logout each write a row to <code>audit_logs</code> with a
            hashed IP and no raw personal data.
          </p>
        </div>
      </div>
    </main>
  );
}
