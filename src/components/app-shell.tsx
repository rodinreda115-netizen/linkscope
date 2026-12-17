"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  IconChart,
  IconChevron,
  IconGrid,
  IconLink,
  IconLogout,
} from "@/components/icons";

type ShellUser = { name: string; email: string; role: "USER" | "ADMIN" };

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: IconGrid, exact: true },
  { href: "/dashboard/links", label: "Links", Icon: IconLink, exact: false },
  { href: "/dashboard/analytics", label: "Analytics", Icon: IconChart, exact: false, soon: true },
];

function titleFor(pathname: string): string {
  if (pathname.startsWith("/dashboard/links")) return "Links";
  if (pathname.startsWith("/admin")) return "Admin";
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  return "Overview";
}

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("");

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand">
          <span className="brand-mark">L</span>
          LinkScope
        </Link>

        <nav className="nav" aria-label="Main">
          <div className="nav-section">Workspace</div>
          {NAV.map(({ href, label, Icon, exact, soon }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            if (soon) {
              return (
                <span key={href} className="nav-item" aria-disabled="true" title="Coming on Day 4">
                  <Icon />
                  {label}
                  <span className="nav-badge">Soon</span>
                </span>
              );
            }
            return (
              <Link key={href} href={href} className="nav-item" aria-current={active ? "page" : undefined}>
                <Icon />
                {label}
              </Link>
            );
          })}
          {user.role === "ADMIN" ? (
            <Link
              href="/admin"
              className="nav-item"
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            >
              <IconGrid />
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="sidebar-foot">
          <span className="name">{user.name}</span>
          <span className="email">{user.email}</span>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="crumbs">
            <span>LinkScope</span>
            <span>/</span>
            <strong>{titleFor(pathname)}</strong>
          </div>

          <div className="account" ref={menuRef}>
            <button
              type="button"
              className="account-button"
              aria-label="Account menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="avatar">{initials || "U"}</span>
              <span>{user.name}</span>
              <IconChevron />
            </button>

            {menuOpen ? (
              <div className="menu" role="menu">
                <div className="menu-head">
                  <div style={{ fontWeight: 600 }}>{user.name}</div>
                  <div className="email">{user.email}</div>
                  <div style={{ marginTop: 6 }}>
                    <span className={user.role === "ADMIN" ? "badge badge-admin" : "badge"}>{user.role}</span>
                  </div>
                </div>
                <button type="button" className="menu-item" role="menuitem" onClick={logout}>
                  <IconLogout />
                  Log out
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <div className="content">{children}</div>
      </div>
    </div>
  );
}
