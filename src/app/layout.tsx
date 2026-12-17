import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getSessionUser } from "@/lib/session";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "LinkScope",
  description: "Smart link intelligence platform: manage, shorten, measure and monitor links.",
};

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
        {user ? (
          <AppShell user={{ name: user.name, email: user.email, role: user.role }}>{children}</AppShell>
        ) : (
          <div className="auth-shell">
            <header className="auth-top">
              <Link href="/" className="brand">
                <span className="brand-mark">L</span>
                LinkScope
              </Link>
              <div className="auth-links">
                <Link href="/login">Log in</Link>
                <Link href="/register">Create account</Link>
              </div>
            </header>
            <div className="auth-main">{children}</div>
          </div>
        )}
      </body>
    </html>
  );
}
