"use client";

import { useEffect } from "react";

/**
 * Catches errors thrown in the root layout itself. It replaces the whole
 * document, so it must render its own <html> and <body> and cannot rely on
 * the app shell or global styles.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: "2rem",
          margin: 0,
          background: "#05061a",
          color: "#eef3ff",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: "28rem" }}>
          <div style={{ fontSize: "3rem" }} aria-hidden="true">
            🛸
          </div>
          <h1 style={{ fontSize: "1.75rem", margin: "1rem 0 0.5rem" }}>
            Nova needs a restart
          </h1>
          <p style={{ color: "#a3b2df", margin: "0 0 1.5rem" }}>
            A critical error stopped the app from loading.
          </p>
          <button
            type="button"
            onClick={retry}
            style={{
              minHeight: "2.75rem",
              padding: "0 1.5rem",
              borderRadius: "999px",
              border: "none",
              background: "#22d3ee",
              color: "#04121f",
              fontWeight: 700,
              fontSize: "1rem",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
