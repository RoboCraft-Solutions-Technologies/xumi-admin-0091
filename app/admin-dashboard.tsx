"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth, UserButton, SignInButton } from "@clerk/nextjs";
import type { Action, Preorder, PreorderStatus } from "@/lib/types";

type Filter = "all" | PreorderStatus;

const REFRESH_MS = 4000;

function timeAgo(iso: string): string {
  const d = new Date(iso).getTime();
  const s = Math.max(0, Math.floor((Date.now() - d) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export default function AdminDashboard({ dbConnected }: { dbConnected: boolean }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [items, setItems] = useState<Preorder[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const seenRef = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/preorders?status=all&t=${Date.now()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to load pre-orders");

      const incoming: Preorder[] = data.items || [];
      const seen = seenRef.current;
      const fresh = new Set<string>();
      for (const it of incoming) {
        if (!seen.has(it.id)) fresh.add(it.id);
      }
      if (seen.size > 0 && fresh.size > 0) {
        setNewIds(fresh);
        setTimeout(() => setNewIds(new Set()), 6000);
      }
      seenRef.current = new Set(incoming.map((i) => i.id));
      setItems(incoming);
      setLastSync(new Date());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      await load();
    };
    loadData();
    const iv = setInterval(loadData, REFRESH_MS);
    return () => clearInterval(iv);
  }, [load]);

  const decide = useCallback(
    async (id: string, action: Action) => {
      setBusyId(id);
      try {
        const res = await fetch(`/api/preorders/${id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to update");
        setItems((prev) => prev.map((i) => (i.id === id ? data.item : i)));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to update");
      } finally {
        setBusyId(null);
      }
    },
    []
  );

  const visible = filter === "all" ? items : items.filter((i) => i.status === filter);
  const counts = {
    all: items.length,
    pending: items.filter((i) => i.status === "pending").length,
    approved: items.filter((i) => i.status === "approved").length,
    declined: items.filter((i) => i.status === "declined").length,
  };

  // Show loading state while auth is loading
  if (!isLoaded) {
    return (
      <main className="shell">
        <div className="empty">Loading authentication…</div>
      </main>
    );
  }

  // Show sign-in prompt if not authenticated
  if (!isSignedIn) {
    return (
      <main className="shell">
        <div className="empty">
          <h2 style={{ marginBottom: "16px" }}>Authentication Required</h2>
          <p style={{ marginBottom: "24px", color: "var(--muted)" }}>
            Please sign in to access the admin dashboard.
          </p>
          <SignInButton mode="modal">
            <button
              style={{
                background: "var(--accent)",
                color: "white",
                border: "none",
                padding: "12px 24px",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              Sign In
            </button>
          </SignInButton>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo">xumi</span>
          <span className="brand-sub">Pre-order Admin</span>
        </div>
        <div className="topbar-right">
          <span className={`live ${dbConnected ? "on" : "demo"}`}>
            <span className="dot" />
            {dbConnected ? "Live · Neon" : "Not configured"}
          </span>
          <span className="sync">
            {lastSync ? `synced ${timeAgo(lastSync.toISOString())}` : loading ? "connecting…" : "—"}
          </span>
          <button className="btn-ghost" onClick={load} disabled={loading}>
            Refresh
          </button>
          <div className="user-menu">
            <UserButton />
          </div>
        </div>
      </header>

      {!dbConnected && (
        <div className="banner">
          <code>DATABASE_URL</code> is not set — no orders can be loaded. Add your Neon
          connection string to <code>.env.local</code> (see <code>.env.example</code>).
        </div>
      )}

      <section className="stats">
        {(["pending", "approved", "declined", "all"] as Filter[]).map((k) => (
          <button
            key={k}
            className={`stat ${filter === k ? "active" : ""}`}
            onClick={() => setFilter(k)}
          >
            <span className="stat-num">{counts[k]}</span>
            <span className="stat-label">{k === "all" ? "Total" : k}</span>
          </button>
        ))}
      </section>

      {error && <div className="error">⚠ {error}</div>}

      <section className="list">
        {loading && items.length === 0 ? (
          <div className="empty">Loading pre-orders…</div>
        ) : visible.length === 0 ? (
          <div className="empty">
            {filter === "pending"
              ? "🎉 No pending pre-orders. You're all caught up."
              : "No pre-orders in this view."}
          </div>
        ) : (
          visible.map((o) => (
            <article key={o.id} className={`card ${newIds.has(o.id) ? "is-new" : ""}`}>
              <div className="card-main">
                <div className="card-head">
                  <h3>{o.product_name}</h3>
                  {o.variant && <span className="chip">{o.variant}</span>}
                  <StatusBadge status={o.status} />
                </div>
                <div className="card-meta">
                  <span className="name">{o.customer_name}</span>
                  {o.customer_email && <span>{o.customer_email}</span>}
                  {o.phone && <span>{o.phone}</span>}
                </div>
                <div className="card-sub">
                  <span>Qty {o.quantity}</span>
                  <span>·</span>
                  <span>Payment {o.payment_status}</span>
                  {o.payment_id && (
                    <>
                      <span>·</span>
                      <span className="mono">{o.payment_id}</span>
                    </>
                  )}
                  <span>·</span>
                  <span>{timeAgo(o.created_at)}</span>
                </div>
                {o.status !== "pending" && o.decided_at && (
                  <div className={`decided ${o.status}`}>
                    {o.status === "approved" ? "Approved" : "Declined"} {timeAgo(o.decided_at)}
                    {o.decided_by && <> by {o.decided_by}</>}
                    {o.admin_note && <span className="note"> — {o.admin_note}</span>}
                  </div>
                )}
              </div>

              <div className="card-side">
                <div className="amount">{money(o.amount, o.currency)}</div>
                {o.status === "pending" && (
                  <div className="actions">
                    <button
                      className="btn-approve"
                      disabled={busyId === o.id}
                      onClick={() => decide(o.id, "approve")}
                    >
                      {busyId === o.id ? "…" : "Approve"}
                    </button>
                    <button
                      className="btn-decline"
                      disabled={busyId === o.id}
                      onClick={() => decide(o.id, "decline")}
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}

function StatusBadge({ status }: { status: PreorderStatus }) {
  const label = status === "pending" ? "Pending" : status === "approved" ? "Approved" : "Declined";
  return <span className={`badge ${status}`}>{label}</span>;
}
