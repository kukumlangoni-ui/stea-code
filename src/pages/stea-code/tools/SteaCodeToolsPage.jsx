import React from "react";
import SEO from "../../../components/SEO.jsx";
import { toolPages, toolSchema } from "./toolPages.js";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Code2, Sparkles, Wrench } from "lucide-react";
import GradientGenerator from "./GradientGenerator.jsx";
import BoxShadowGenerator from "./BoxShadowGenerator.jsx";
import JsonFormatter from "./JsonFormatter.jsx";
import ToolsOverview, { DEV_TOOLS } from "./ToolsOverview.jsx";
import SteaCodeLiquidHero from "../../../components/SteaCodeLiquidHero.jsx";
import "../stea-code.css";
import "../stea-code-v2.css";

export default function SteaCodeToolsPage() {
  const { toolId } = useParams();
  const location = useLocation();

  // Route matching
  const currentPath = location.pathname.toLowerCase().replace(/\/$/, "");
  const page = toolPages[currentPath];
  const schema = toolSchema(currentPath);
  let activeTool = null;

  if (toolId) {
    activeTool = toolId;
  } else if (currentPath === "/tools/gradient-generator") {
    activeTool = "gradient-generator";
  } else if (currentPath === "/tools/box-shadow-generator") {
    activeTool = "box-shadow-generator";
  } else if (currentPath === "/tools/json-formatter") {
    activeTool = "json-formatter";
  }

  return (
    <div className="stea-code-app sc-v2 sc-market-home sc-v2-tools-page sc-v2-has-liquid">
      <div className="sc-v2-liquid-wrap" aria-hidden="true">
        <SteaCodeLiquidHero theme="dark" />
      </div>
      <div className="sc-v2-veil" aria-hidden="true" />

      <SEO title={page.title} description={page.description} canonical={schema.url}
        siteName="STEACODE" ogImage="https://steacode.com/stea-code-logo.png"
        noIndex={window.location.hostname.endsWith(".pages.dev")}
        structuredData={schema} />
      {/* Header */}
      <header className="sc-market-header">
        <a className="sc-market-brand" href="/" aria-label="steacode home">
          <img src="/stea-apps/stea-code.png" alt="" width={34} height={34} />
          <strong>steacode</strong>
        </a>

        <nav className="sc-market-nav" aria-label="Tools navigation">
          <a href="/">Explore</a>
          <a href="/tools" className={!activeTool ? "is-active" : ""}>Tools</a>
          {DEV_TOOLS.map((t) => (
            <a
              key={t.id}
              href={t.path}
              className={activeTool === t.id ? "is-active" : ""}
            >
              {t.title.split(" ")[0]}
            </a>
          ))}
        </nav>

        <div className="sc-market-actions">
          <a href="/" className="sc-tool-back-link">
            <ArrowLeft size={15} />
            <span>steacode</span>
          </a>
        </div>
      </header>

      {/* Main Tool Area */}
      <main className="sc-tool-main-wrap">
        {activeTool === "gradient-generator" ? (
          <GradientGenerator />
        ) : activeTool === "box-shadow-generator" ? (
          <BoxShadowGenerator />
        ) : activeTool === "json-formatter" ? (
          <JsonFormatter />
        ) : (
          <ToolsOverview />
        )}
        <section className="sc-tool-guide">
          <h2>{page.guide}</h2>
          <ol>{page.steps.map(step => <li key={step}>{step}</li>)}</ol>
          <nav aria-label="Related developer tools">
            {Object.entries(toolPages).filter(([path]) => path !== currentPath).map(([path, other]) =>
              <a key={path} href={path}>{other.heading}</a>
            )}
          </nav>
        </section>
      </main>

      {/* Footer */}
      <footer className="sc-market-footer">
        <strong>steacode Tools</strong>
        <nav aria-label="steacode footer">
          <a href="/">steacode</a>
          <a href="/tools">All Tools</a>
          <a href="/components">Components</a>
          <a href="/blog">Blog</a>
        </nav>
      </footer>
    </div>
  );
}
