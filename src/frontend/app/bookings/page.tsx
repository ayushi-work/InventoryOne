"use client";

import { useRouter } from "next/navigation";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "../../lib/auth";
import {
  fetchBookings,
  downloadDocument,
  formatDate,
  formatMoney,
  generateDemandLetter,
  type Booking,
} from "../../lib/api";

export default function BookingsPage() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [state, setState] = useState<"loading" | "ready">("loading");

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace("/");
      return;
    }
    fetchBookings(session.token)
      .then((d) => {
        setBookings(d);
        setState("ready");
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load bookings.");
        setState("ready");
      });
  }, [session, loading, router]);

  if (state === "loading") return <div className="loading">Loading bookings…</div>;

  async function downloadDemandLetter(booking: Booking) {
    if (!session) return;
    setError("");
    setNotice("");
    setBusy(booking.id);
    try {
      const doc = await generateDemandLetter(session.token, booking.id);
      await downloadDocument(session.token, doc);
      setNotice(`Demand letter generated for plot ${booking.plot_details?.plot_number}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the demand letter.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="container">
      <h1 className="page-title">My Bookings</h1>
      <p className="page-sub">Track every booking request raised by you and its approval status.</p>

      {notice && <div className="ok">{notice}</div>}
      {error && <div className="error">{error}</div>}

      {bookings.length === 0 && (
        <div className="card">
          No bookings yet. <Link href="/projects">Browse projects</Link> to raise one.
        </div>
      )}

      {bookings.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Plot</th>
                <th>Customer</th>
                <th>Token amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Commission</th>
                <th>Raised on</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><Link className="table-link" href={`/bookings/${b.id}`}>BK-{String(b.id).padStart(5, "0")}</Link></td>
                  <td>
                    <Link className="table-link" href={`/bookings/${b.id}`}>{b.plot_details?.plot_number}</Link>
                    <div className="muted">{b.plot_details?.size_sq_yds} sq yd</div>
                  </td>
                  <td>{b.customer_name}</td>
                  <td>{formatMoney(b.token_amount)}</td>
                  <td style={{ textTransform: "capitalize" }}>{b.payment_mode.replace("_", " ")}</td>
                  <td>
                    <span className={`badge ${b.status}`}>{b.status}</span>
                  </td>
                  <td>{b.commission ? formatMoney(b.commission) : "—"}</td>
                  <td>{formatDate(b.created_at)}</td>
                  <td>
                    <Link className="subtle-link" href={`/bookings/${b.id}`}>View journey ↗</Link>
                    {b.status === "approved" && (
                      <button
                        className="btn small" style={{ marginLeft: 10 }}
                        disabled={busy === b.id}
                        onClick={() => void downloadDemandLetter(b)}
                      >
                        {busy === b.id ? "Generating…" : "Demand letter"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
