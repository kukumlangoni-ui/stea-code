import React from "react";
import { Link } from "react-router-dom";

// Never interpret the shell as code or an entitlement. Leave the
// Pages-provided title, canonical, schema and robots directives untouched.
export default function PublicProductFallback({ snapshot, loading = false, onRetry }) {
  return (
    <main style={{ minHeight: "100vh", background: "#fff", color: "#202124", padding: "4rem 1.5rem", fontFamily: "system-ui", lineHeight: 1.6 }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <h1>{snapshot?.name || "Component temporarily unavailable"}</h1>
        {snapshot?.description && <p>{snapshot.description}</p>}
        {snapshot?.category && <p>Category: {snapshot.category}</p>}
        {snapshot?.frameworks?.length > 0 && <p>Frameworks: {snapshot.frameworks.join(", ")}</p>}
        {snapshot?.demo && <>
          <figure style={{margin: "1.5rem 0"}}>
            <img src="/product-preview/venom-button.webp" width="720" height="420" alt="Black Venom Button with liquid tendrils stretching toward the glove" style={{width: "100%", height: "auto", borderRadius: 12}} />
            <figcaption>Actual Venom Button demo frame. <a href="/hero-live/venom-button">Try the interactive demo</a>.</figcaption>
          </figure>
          <section><h2>How the effect works</h2>{snapshot.guide?.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>
          <p><Link to="/products/liquid-glow-button">Compare Liquid Glow Button</Link></p>
        </>}
        <p role="status">{loading ? "Loading interactive preview…" : "The interactive preview could not load. Please try again."}</p>
        {!loading && (onRetry
          ? <button type="button" onClick={onRetry} style={{padding: "0.6rem 1rem", border: "1px solid #b8b8b8", borderRadius: 8}}>Try again</button>
          : <a href={snapshot?.path || window.location.pathname}>Reload this component</a>)}
        <p><Link to="/">Browse STEACODE components</Link> · <Link to="/components">Explore UI components</Link></p>
      </div>
    </main>
  );
}
