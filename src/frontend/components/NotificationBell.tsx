"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/auth";
import { fetchNotifications, fetchUnreadCount, markNotificationsRead, type Notification } from "../lib/api";

export default function NotificationBell() {
  const { session, loading } = useAuth();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (loading || !session) return;
    let active = true;

    const load = () => {
      if (document.hidden) return;
      fetchUnreadCount(session.token)
        .then((data) => {
          if (active) setUnread(data.unread);
        })
        .catch(() => undefined);
    };

    load();
    const timer = setInterval(load, 30000);
    document.addEventListener("visibilitychange", load);

    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [session, loading]);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function openPanel() {
    const next = !open;
    setOpen(next);
    if (next && session) {
      fetchNotifications(session.token, true)
        .then((data) => { setItems(data.slice(0, 4)); setUnread(data.length); })
        .catch(() => undefined);
    }
  }

  async function openNotification(item: Notification) {
    if (!session) return;
    await markNotificationsRead(session.token, [item.id]).catch(() => undefined);
    setUnread((count) => Math.max(0, count - 1));
    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    setOpen(false);
  }

  if (loading || !session) return null;

  return (
    <div className="bell-wrap" ref={boxRef}>
      <button
        className="bell"
        onClick={openPanel}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && <span className="bell-badge">{unread > 9 ? "9+" : unread}</span>}
      </button>

      {open && (
        <div className="bell-panel">
          <div className="bell-panel-head">Notifications <span>{unread} unread</span></div>
          {items.length === 0 ? <p className="muted">You’re all caught up.</p> : (
            <div className="bell-items">
              {items.map((item) => (
                <Link key={item.id} href={item.link || "/notifications"} onClick={() => void openNotification(item)}>
                  <strong>{item.title}</strong><small>{item.body}</small>
                </Link>
              ))}
            </div>
          )}
          <Link href="/notifications" onClick={() => setOpen(false)}>
            View all notifications →
          </Link>
        </div>
      )}
    </div>
  );
}
