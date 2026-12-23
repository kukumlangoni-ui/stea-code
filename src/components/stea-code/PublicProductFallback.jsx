import React from "react";
import { Link } from "react-router-dom";

// Text only: never interpret the shell as code or an entitlement. Leave the
// Pages-provided title, canonical, schema and robots directives untouched.
export default function PublicProductFallback({ snapshot, loading = false, onRetry }) {
  return (
    <main style={{ minHeight: "100vh", background: "#fff", color: "#202124", padding: "4rem 1.5rem", fontFamily: "system-ui", lineHeight: 1.6 }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <h1>{snapshot?.name || "Component temporarily unavailable"}</h1>
        {snapshot?.description && <p>{snapshot.description}</p>}
        <p role="status">{loading ? "Loading interactive preview…" : "The interactive preview could not load. Please try again."}</p>
        {!loading && (onRetry
          ? <button type="button" onClick={onRetry} style={{padding: "0.6rem 1rem", border: "1px solid #b8b8b8", borderRadius: 8}}>Try again</button>
          : <a href={snapshot?.path || window.location.pathname}>Reload this component</a>)}
        <p><Link to="/">Browse STEACODE components</Link></p>
      </div>
    </main>
  );
}
