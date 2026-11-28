"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "../lib/auth";

export default function LoginPage() {
  const { session, loading, requestCode, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("broker@example.com");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code">("email");
  const [devCode, setDevCode] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session) router.replace(session.role === "admin" ? "/admin" : "/projects");
  }, [loading, session, router]);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { devCode: dc } = await requestCode(email.trim());
      setDevCode(dc);
      if (dc) setCode(dc);
      setStage("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const role = await login(email.trim(), code.trim());
      router.replace(role === "admin" ? "/admin" : "/projects");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-story">
        <div className="login-story-brand">I<span>1</span> <b>InventoryOne.</b></div>
        <div><span className="login-kicker">BROKER & COMPANY PORTAL</span><h2>Every plot.<br />One clear view.</h2><p>Manage inventory, bookings, and commissions in one connected workspace.</p></div>
        <small>Built for decisions that move projects forward.</small>
      </div>
      <div className="login-card">
        <div className="page-eyebrow">WELCOME BACK</div>
        <h1>Sign in to your workspace</h1>
        <p className="sub">Use your registered email to continue.</p>

        {error && <div className="error">{error}</div>}

        {stage === "email" ? (
          <form onSubmit={handleRequestOtp}>
            <div className="field">
              <label htmlFor="email">Registered email</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="broker@example.com"
              />
            </div>
            <button className="btn" type="submit" disabled={busy} style={{ width: "100%" }}>
              {busy ? "Sending OTP…" : "Send OTP"}
            </button>
            <p className="muted" style={{ marginTop: 14 }}>
              New brokers can register with their email and complete KYC after sign in.
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerify}>
            {devCode && (
              <div className="hint">
                Demo code: <strong>{devCode}</strong>
              </div>
            )}
            <div className="field">
              <label htmlFor="code">Enter OTP</label>
              <input
                id="code"
                inputMode="numeric"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code"
              />
            </div>
            <button className="btn" type="submit" disabled={busy} style={{ width: "100%" }}>
              {busy ? "Verifying…" : "Continue"}
            </button>
            <button
              type="button"
              className="btn secondary"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => {
                setStage("email");
                setCode("");
                setDevCode(undefined);
              }}
            >
              Change email
            </button>
          </form>
        )}

        <p className="muted" style={{ marginTop: 18 }}>
          Demo accounts: broker@example.com · admin@inventoryone.local
        </p>
      </div>
    </div>
  );
}
