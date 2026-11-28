"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "../lib/auth";
import NotificationBell from "./NotificationBell";

const BROKER_LINKS = [
  { href: "/projects", label: "Projects", icon: "▦" },
  { href: "/bookings", label: "Bookings", icon: "▤" },
  { href: "/customers", label: "Customers", icon: "♙" },
  { href: "/commissions", label: "Commissions", icon: "₹" },
  { href: "/documents", label: "Documents", icon: "▧" },
  { href: "/support", label: "Support", icon: "◌" },
  { href: "/profile", label: "KYC profile", icon: "◍" },
];

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: "▦" },
  { href: "/admin/bookings", label: "Bookings", icon: "▤" },
  { href: "/admin/commissions", label: "Commissions", icon: "₹" },
  { href: "/admin/projects", label: "Projects", icon: "▧" },
  { href: "/admin/tickets", label: "Tickets", icon: "◌" },
  { href: "/admin/brokers", label: "Brokers", icon: "♙" },
  { href: "/admin/audit", label: "Audit log", icon: "≡" },
  { href: "/projects", label: "Live inventory", icon: "◫" },
];

export default function Nav() {
  const { session, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading || !session) return null;
  const links = session.role === "admin" ? ADMIN_LINKS : BROKER_LINKS;
  const current = session.role === "admin" && pathname.startsWith("/bookings/")
    ? ADMIN_LINKS[1]
    : [...links].sort((a, b) => b.href.length - a.href.length).find(
      (link) => pathname === link.href || pathname.startsWith(link.href + "/")
    );
  const name = session.broker.name || session.broker.email.split("@")[0];

  return (
    <>
      <div className="mobile-topbar">
        <button type="button" className="menu-toggle" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>☰</button>
        <Link href={session.role === "admin" ? "/admin" : "/projects"} className="brand">Inventory<span>One</span><i>.</i></Link>
        <NotificationBell />
      </div>
      {mobileOpen && <button type="button" className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`nav ${mobileOpen ? "nav-open" : ""}`}>
        <div className="nav-inner">
          <Link href={session.role === "admin" ? "/admin" : "/projects"} className="brand" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark">I<span>1</span></span>
            <span>Inventory<span>One</span><i>.</i></span>
          </Link>
          <div className="nav-caption">{session.role === "admin" ? "COMPANY WORKSPACE" : "BROKER WORKSPACE"}</div>
          <div className="nav-links">
            {links.map((link) => {
              const active = current?.href === link.href;
              return <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`nav-link${active ? " active" : ""}`} onClick={() => setMobileOpen(false)}>
                <span className="nav-icon" aria-hidden="true">{link.icon}</span>{link.label}<span className="nav-arrow" aria-hidden="true">›</span>
              </Link>;
            })}
          </div>
          <div className="nav-bottom">
            <div className="nav-user"><span className="avatar">{name.slice(0, 1).toUpperCase()}</span><span><strong>{name}</strong><small>{session.role === "admin" ? "Administrator" : "Broker account"}</small></span></div>
            <button className="signout" type="button" onClick={() => { logout(); setMobileOpen(false); router.replace("/"); }}>Sign out <span aria-hidden="true">↗</span></button>
          </div>
        </div>
      </aside>
      <div className="desktop-toolbar"><span>{current?.label || "Workspace"}</span><div><span className="toolbar-label">{session.role === "admin" ? "Admin" : "Broker"} portal</span><NotificationBell /></div></div>
    </>
  );
}
