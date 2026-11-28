"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "../../../lib/auth";
import {
  decideBooking,
  downloadDocument,
  fetchBookingJourney,
  formatDate,
  formatMoney,
  generateDemandLetter,
  releaseCommission,
  type BookingJourney,
  type Document,
} from "../../../lib/api";

type Step = {
  title: string;
  detail: string;
  date: string | null;
  state: "done" | "current" | "upcoming" | "stopped";
};

function journeySteps(data: BookingJourney): Step[] {
  const { booking, commission } = data;
  const decided = booking.status !== "pending";
  const rejected = booking.status === "rejected";
  const steps: Step[] = [
    {
      title: "Request submitted",
      detail: `${booking.broker_name} raised the request for ${booking.customer_name}.`,
      date: booking.created_at,
      state: "done",
    },
    {
      title: "Plot placed on hold",
      detail: `Plot ${booking.plot_details.plot_number} was reserved while the request was reviewed.`,
      date: booking.created_at,
      state: "done",
    },
    {
      title: rejected ? "Request rejected" : "Booking approved",
      detail: rejected
        ? "The plot was released back to inventory."
        : decided
          ? "The plot was marked sold and the booking confirmed."
          : "Waiting for the company to review this request.",
      date: booking.decided_at,
      state: rejected ? "stopped" : decided ? "done" : "current",
    },
  ];

  if (!rejected) {
    steps.push({
      title: "Commission calculated",
      detail: commission
        ? `Net broker commission: ${formatMoney(commission.net_amount)} after TDS.`
        : "Calculated automatically after approval.",
      date: commission?.created_at ?? null,
      state: commission ? "done" : "upcoming",
    });
    steps.push({
      title: "Commission released",
      detail: commission?.released
        ? "Marked as released in the commission ledger."
        : "Waiting for the company to release the commission.",
      date: commission?.released_at ?? null,
      state: commission?.released ? "done" : commission ? "current" : "upcoming",
    });
  }
  return steps;
}

export default function BookingJourneyPage() {
  return <Suspense fallback={<main className="container"><div className="loading">Loading booking…</div></main>}><BookingJourneyContent /></Suspense>;
}

function BookingJourneyContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const { session, loading } = useAuth();
  const [data, setData] = useState<BookingJourney | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function loadJourney() {
    if (!session || !id) return;
    const result = await fetchBookingJourney(session.token, id);
    setData(result);
    setState("ready");
  }

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace("/");
      return;
    }
    if (!id) return;
    fetchBookingJourney(session.token, id)
      .then((result) => { setData(result); setState("ready"); })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load this booking.");
        setState("error");
      });
  }, [loading, session, router, id]);

  async function decide(action: "approve" | "reject") {
    if (!session || !data) return;
    setBusy(action);
    setError("");
    setNotice("");
    try {
      await decideBooking(session.token, data.booking.id, action);
      await loadJourney();
      setNotice(action === "approve" ? "Booking approved. The plot is now sold and commission is ready." : "Booking rejected. The plot is available again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the booking.");
    } finally {
      setBusy(null);
    }
  }

  async function release() {
    if (!session || !data?.commission) return;
    setBusy("release");
    setError("");
    setNotice("");
    try {
      await releaseCommission(session.token, data.commission.id);
      await loadJourney();
      setNotice("Commission marked as released.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not release the commission.");
    } finally {
      setBusy(null);
    }
  }

  async function download(doc: Document) {
    if (!session) return;
    setBusy("download");
    setError("");
    try {
      await downloadDocument(session.token, doc);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the demand letter.");
    } finally {
      setBusy(null);
    }
  }

  async function makeDemandLetter() {
    if (!session || !data) return;
    setBusy("document");
    setError("");
    try {
      const doc = await generateDemandLetter(session.token, data.booking.id);
      await loadJourney();
      await downloadDocument(session.token, doc);
      setNotice("Demand letter generated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the demand letter.");
    } finally {
      setBusy(null);
    }
  }

  const backHref = session?.role === "admin" ? "/admin/bookings" : "/bookings";
  if (state === "loading") return <main className="container"><div className="loading">Loading booking journey…</div></main>;
  if (state === "error" || !data) return <main className="container"><Link className="subtle-link" href={backHref}>← Back to bookings</Link><div className="error" style={{ marginTop: 20 }}>{error || "Booking not found."}</div></main>;

  const { booking, project, customer, commission, documents } = data;
  const steps = journeySteps(data);
  const demandLetter = documents[0];
  const paymentLabel: Record<string, string> = { upi: "UPI", bank: "Bank transfer", cheque: "Cheque", cash: "Cash" };

  return (
    <main className="container journey-page">
      <Link className="subtle-link" href={backHref}>← Back to bookings</Link>
      <div className="journey-heading">
        <div>
          <div className="page-eyebrow">BOOKING / BK-{String(booking.id).padStart(5, "0")}</div>
          <h1 className="page-title">Booking journey</h1>
          <p className="page-sub">{project.name} · Plot {booking.plot_details.plot_number} · {customer.name}</p>
        </div>
        <span className={`badge ${booking.status}`}>{booking.status}</span>
      </div>

      {notice && <div className="ok" role="status">{notice}</div>}
      {error && <div className="error" role="alert">{error}</div>}

      <div className="journey-summary">
        <div><span>Plot value</span><strong>{formatMoney(booking.plot_details.total_cost)}</strong></div>
        <div><span>Token received</span><strong>{formatMoney(booking.token_amount)}</strong></div>
        <div><span>Plot status</span><strong className="journey-plot-status">{booking.plot_details.status.replace("_", " ")}</strong></div>
        <div><span>Broker commission</span><strong>{commission ? formatMoney(commission.net_amount) : "Pending"}</strong></div>
      </div>

      <div className="journey-layout">
        <section className="card journey-main">
          <div className="section-heading"><h2 className="section-title">Progress</h2><span className="muted">Current booking status</span></div>
          <ol className="journey-steps">
            {steps.map((step, index) => (
              <li key={step.title} className={`journey-step ${step.state}`}>
                <span className="journey-step-index">{step.state === "done" ? "✓" : step.state === "stopped" ? "×" : index + 1}</span>
                <div><div className="journey-step-head"><h3>{step.title}</h3><span>{step.date ? formatDate(step.date) : step.state === "current" ? "In progress" : "Upcoming"}</span></div><p>{step.detail}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <aside className="journey-side">
          <section className="card">
            <h2 className="section-title">Booking details</h2>
            <div className="kv"><span className="k">Project</span><span className="v">{project.name}</span></div>
            <div className="kv"><span className="k">Location</span><span className="v">{project.location || "—"}</span></div>
            <div className="kv"><span className="k">Plot</span><span className="v">{booking.plot_details.plot_number} · {booking.plot_details.size_sq_yds} sq yd</span></div>
            <div className="kv"><span className="k">Customer</span><span className="v">{customer.name}</span></div>
            <div className="kv"><span className="k">Broker</span><span className="v">{booking.broker_name}</span></div>
            <div className="kv"><span className="k">Payment mode</span><span className="v">{paymentLabel[booking.payment_mode] || booking.payment_mode}</span></div>
            <Link className="subtle-link journey-detail-link" href={`/projects/${project.id}`}>View project inventory ↗</Link>
          </section>

          <section className="card">
            <h2 className="section-title">Commission</h2>
            {commission ? (
              <>
                <div className="kv"><span className="k">Gross</span><span className="v">{formatMoney(commission.amount)}</span></div>
                <div className="kv"><span className="k">TDS ({commission.tds_pct}%)</span><span className="v">− {formatMoney(commission.tds_amount)}</span></div>
                <div className="kv"><span className="k">Net payable</span><span className="v">{formatMoney(commission.net_amount)}</span></div>
                <div className="journey-commission-status"><span className={`badge ${commission.released ? "approved" : "pending"}`}>{commission.released ? "Released" : "Awaiting release"}</span>{commission.released_at && <small>{formatDate(commission.released_at)}</small>}</div>
                {session?.role === "admin" && !commission.released && <button type="button" className="btn journey-action" disabled={busy !== null} onClick={() => void release()}>{busy === "release" ? "Updating…" : "Mark as released"}</button>}
              </>
            ) : <p className="muted">A commission is created when the booking is approved.</p>}
          </section>

          {booking.status === "approved" && <section className="card">
            <h2 className="section-title">Documents</h2>
            <p className="muted">The approved booking’s demand letter is available here.</p>
            {demandLetter
              ? <button type="button" className="btn secondary journey-action" disabled={busy !== null} onClick={() => void download(demandLetter)}>{busy === "download" ? "Downloading…" : "Download demand letter"}</button>
              : <button type="button" className="btn secondary journey-action" disabled={busy !== null} onClick={() => void makeDemandLetter()}>{busy === "document" ? "Generating…" : "Generate demand letter"}</button>}
          </section>}

          {session?.role === "admin" && booking.status === "pending" && <section className="card journey-decision">
            <h2 className="section-title">Review request</h2>
            <p className="muted">Approval confirms the booking and marks the plot sold. Rejection returns it to available inventory.</p>
            <div className="journey-decision-actions">
              <button type="button" className="btn success" disabled={busy !== null} onClick={() => void decide("approve")}>{busy === "approve" ? "Approving…" : "Approve booking"}</button>
              <button type="button" className="btn secondary" disabled={busy !== null} onClick={() => void decide("reject")}>{busy === "reject" ? "Rejecting…" : "Reject"}</button>
            </div>
          </section>}
        </aside>
      </div>
    </main>
  );
}
