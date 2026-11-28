"use client";

import { useRouter } from "next/navigation";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import { fetchProjects, type Project } from "../../lib/api";

export default function ProjectsPage() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace("/");
      return;
    }
    fetchProjects(session.token)
      .then((data) => {
        setProjects(data);
        setState("ready");
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load projects.");
        setState("error");
      });
  }, [session, loading, router]);

  if (state === "loading") return <div className="loading">Loading projects…</div>;

  return (
    <main className="container">
      <div className="page-eyebrow">INVENTORY / LIVE</div>
      <h1 className="page-title">Find the right plot.</h1>
      <p className="page-sub">Explore current inventory, check availability, and open a project to raise a booking request.</p>

      {state === "error" && <div className="error">{error}</div>}

      <div className="inventory-summary">
        <div><strong>{projects.length}</strong><span>Active projects</span></div>
        <div><strong>{projects.reduce((sum, item) => sum + item.total_plots, 0)}</strong><span>Total plots</span></div>
        <div><strong>{projects.reduce((sum, item) => sum + item.available, 0)}</strong><span>Available now</span></div>
      </div>
      <div className="section-heading">
        <h2 className="section-title">Projects</h2>
        <div className="legend">
        <span>
          <i className="dot" style={{ background: "#2e7d32" }} /> Available
        </span>
        <span>
          <i className="dot" style={{ background: "#f29e1b" }} /> On hold
        </span>
        <span>
          <i className="dot" style={{ background: "#c0392b" }} /> Sold
        </span>
        </div>
      </div>

      {projects.length === 0 && state === "ready" && (
        <div className="card">No active projects yet.</div>
      )}

      <div className="card-grid">
        {projects.map((p) => {
          const total = p.total_plots || 1;
          return (
            <Link href={`/projects/${p.id}`} key={p.id}>
              <div className="card project-card">
                <div className="project-card-top"><span>{p.code}</span><span>VIEW PROJECT ↗</span></div>
                <div className="project-monogram" aria-hidden="true">{p.name.slice(0, 1)}</div>
                <div className="project-card-copy">
                  <h3>{p.name}</h3>
                  <p className="project-location">⌁ {p.location}</p>
                  <p className="muted">{p.description}</p>
                </div>
                <div className="bar">
                  <span className="a" style={{ width: `${(p.available / total) * 100}%` }} />
                  <span className="h" style={{ width: `${(p.on_hold / total) * 100}%` }} />
                  <span className="s" style={{ width: `${(p.sold / total) * 100}%` }} />
                </div>
                <div className="legend project-card-footer">
                  <span>{p.available} available</span>
                  <span>{p.on_hold} on hold</span>
                  <span>{p.sold} sold</span>
                  <span style={{ marginLeft: "auto", fontWeight: 700 }}>
                    {p.total_plots} plots
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
