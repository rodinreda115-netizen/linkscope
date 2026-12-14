import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "LinkScope",
  description: "Smart link intelligence platform: manage, shorten, measure and monitor links.",
};

// The header reads the session, so it must not be cached across users.
async function currentUser() {
  try {
    return await getSessionUser();
  } catch {
    // A database hiccup must not take the whole site down with it.
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();

  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/" className="brand">
              <span className="brand-mark">L</span>
              LinkScope
            </Link>
            <nav className="nav-links">
              {user ? (
                <>
                  <Link href="/dashboard">Dashboard</Link>
                  {user.role === "ADMIN" ? <Link href="/admin">Admin</Link> : null}
                  <span className="nav-user">{user.email}</span>
                </>
              ) : (
                <>
                  <Link href="/login">Log in</Link>
                  <Link href="/register">Create account</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        {children}
        <footer className="footer">
          <div className="container">LinkScope — Day 2: scaffold, database, authentication.</div>
        </footer>
      </body>
    </html>
  );
}
