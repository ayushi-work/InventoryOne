"use client";

import { useRouter } from "next/navigation";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { fetchAdminStats, type AdminStats } from "../../lib/api";

export default function AdminDashboard() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace("/");
      return;
    }
    if (session.role !== "admin") {
      router.replace("/projects");
      return;
    }
    fetchAdminStats(session.token)
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load stats."));
  }, [session, loading, router]);

  const totalPlots = stats?.plots || 1;
  const workflow = [
    { href: "/admin/bookings", count: stats?.pending_bookings, label: "Booking requests", detail: "Review and confirm plot holds" },
    { href: "/admin/brokers", count: stats?.kyc_pending, label: "KYC reviews", detail: "Verify broker submissions" },
    { href: "/admin/commissions", count: stats?.unreleased_commissions, label: "Commission payouts", detail: "Release approved earnings" },
    { href: "/admin/tickets", count: stats?.open_tickets, label: "Open tickets", detail: "Respond to broker questions" },
  ];

  return (
    <main className="container">
      <div className="page-eyebrow">COMPANY / OVERVIEW</div>
      <h1 className="page-title">Company overview</h1>
      <p className="page-sub">A clear view of inventory and the decisions waiting for you.</p>

      {error && <div className="error">{error}</div>}

      <div className="overview-metrics">
        <div><span>Active projects</span><strong>{stats?.projects ?? "—"}</strong><small>Across your portfolio</small></div>
        <div><span>Available plots</span><strong>{stats?.available_plots ?? "—"}</strong><small>Ready for new bookings</small></div>
        <div><span>Pending bookings</span><strong>{stats?.pending_bookings ?? "—"}</strong><small>Awaiting a decision</small></div>
        <div><span>Registered brokers</span><strong>{stats?.brokers ?? "—"}</strong><small>{stats?.kyc_approved ?? "—"} KYC approved</small></div>
      </div>

      <div className="overview-grid">
        <section className="card">
          <div className="section-heading"><h2 className="section-title">Needs attention</h2><span className="muted">Today’s queue</span></div>
          <div className="workflow-list">
            {workflow.map((item) => <Link key={item.href} href={item.href} className="workflow-row"><span className="workflow-count">{item.count ?? "—"}</span><span><strong>{item.label}</strong><small>{item.detail}</small></span><span aria-hidden="true">↗</span></Link>)}
          </div>
        </section>
        <section className="card">
          <div className="section-heading"><h2 className="section-title">Inventory position</h2><Link className="subtle-link" href="/admin/projects">Manage inventory ↗</Link></div>
          <p className="muted">Availability across {stats?.plots ?? "—"} plots</p>
          <div className="inventory-breakdown">
            <div><span>Available</span><strong>{stats?.available_plots ?? "—"}</strong></div>
            <div><span>On hold</span><strong>{stats?.on_hold_plots ?? "—"}</strong></div>
            <div><span>Sold</span><strong>{stats?.sold_plots ?? "—"}</strong></div>
          </div>
          <div className="bar"><span className="a" style={{width: `${((stats?.available_plots || 0) / totalPlots) * 100}%`}} /><span className="h" style={{width: `${((stats?.on_hold_plots || 0) / totalPlots) * 100}%`}} /><span className="s" style={{width: `${((stats?.sold_plots || 0) / totalPlots) * 100}%`}} /></div>
          <Link href="/projects" className="inventory-link">Explore live inventory <span aria-hidden="true">→</span></Link>
        </section>
      </div>
      <div className="section-heading overview-bottom-heading"><h2 className="section-title">Workspace</h2><Link className="subtle-link" href="/admin/audit">View audit trail ↗</Link></div>
      <div className="workspace-links">
        <Link href="/admin/projects">Projects & plots <span>↗</span></Link>
        <Link href="/admin/commissions">Commission ledger <span>↗</span></Link>
        <Link href="/admin/brokers">Broker directory <span>↗</span></Link>
      </div>
    </main>
  );
}
