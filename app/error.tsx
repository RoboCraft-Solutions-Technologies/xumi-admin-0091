"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="shell">
      <div className="error" style={{ marginTop: "40px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 12px 0" }}>Something went wrong</h2>
        <p style={{ margin: "0 0 16px 0", color: "var(--muted)" }}>
          {error.message || "An unexpected error occurred"}
        </p>
        <button
          onClick={reset}
          style={{
            background: "var(--accent)",
            color: "white",
            border: "none",
            padding: "10px 20px",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          Try again
        </button>
      </div>
    </main>
  );
}
