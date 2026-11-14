import React from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO.jsx";
import "./stea-code-about.css";

/**
 * /about — SteaCode's "Trust Page". Google AdSense (and every AI crawler and
 * curious human) lands here trying to answer "who made this and is it real".
 * The page carries the full canonical narrative: what SteaCode is, the
 * founder's story, the mission, the technology, and how the marketplace
 * stays free. 800+ words of original prose, structured with real headings.
 */
export default function SteaCodeAboutPage() {
  return (
    <>
      <SEO
        title="About SteaCode — Our Story, Mission, and the Developer Behind It"
        description="SteaCode is a free marketplace for 387+ premium React and Tailwind CSS components, templates, kits, and ebooks — built by Isaya Hans Masika so every developer can ship beautiful products without paywalls."
        canonical="https://steacode.com/about"
        type="aboutpage"
      />
      <div className="sc-about">
        {/* HERO */}
        <section className="sc-about-hero">
          <span className="sc-about-kicker">Built for developers</span>
          <h1 className="sc-about-headline">
            Code faster.<br />
            <span className="sc-about-accent">Build better.</span>
          </h1>
          <p className="sc-about-sub">
            SteaCode is the free marketplace for premium code. Ship your
            masterpieces faster with production‑ready UI components, full
            templates, kits, design systems, and interactive ebooks — written
            by developers who ship.
          </p>
        </section>

        {/* WHAT IS STEACODE */}
        <section className="sc-about-section">
          <div className="sc-about-section-inner">
            <h2>What is SteaCode?</h2>
            <p>
              SteaCode is a free online marketplace for modern web‑interface
              building blocks. Inside the app you will find more than 387
              carefully reviewed assets: copy‑and‑paste <strong>React and
              Tailwind CSS components</strong> (buttons, cards, modals, forms,
              pricing tables, navigation bars), complete <strong>Templates</strong>
              {" "}for heroes, landing pages and dashboards, full <strong>Kits</strong>
              {" "}that assemble entire applications and games, a <strong>Library</strong>
              {" "}of interactive ebooks, courses and cheat sheets, a free
              <strong> SVG icon gallery</strong>, and a <strong>Blog</strong> where
              we publish practical guides on front‑end development.
            </p>
            <p>
              Everything is organized the way a developer actually works: open
              a tab, search for the piece you need, preview it live, and copy
              the source code with one click. There is no package manager to
              configure, no design handoff to interpret, and no license key to
              manage. If your project already uses React and Tailwind CSS — as
              most modern projects do — a component from SteaCode drops in and
              renders exactly like the preview.
            </p>
            <p>
              <strong>Our mission is simple:</strong> to provide premium UI
              components for free to developers worldwide. Great interface work
              should not be locked behind subscriptions, and a student with no
              budget deserves the same head start as a funded design team.
            </p>
          </div>
        </section>

        {/* THE STORY */}
        <section className="sc-about-section">
          <div className="sc-about-section-inner">
            <h2>Why SteaCode exists — the story</h2>
            <p>
              SteaCode was created by <strong>Isaya Hans Masika</strong>, a
              software engineering student at <strong>Guilin University of
              Electronic Technology</strong> in Guilin, China. Like every
              developer, Isaya kept running into the same wall: the best‑looking
              components on the internet were hidden behind premium
              subscriptions, credit systems, and per‑seat licenses. For a
              student building portfolio projects late at night, paying a
              monthly fee just to use a well‑designed pricing table was not an
              option — so the same dashboards, the same heroes, and the same
              buttons got rebuilt from scratch, over and over, one pixel at a
              time.
            </p>
            <p>
              The idea behind SteaCode started as a personal collection: every
              well‑built pattern Isaya wrote or reconstructed was saved,
              cleaned up, and rewritten with Tailwind utilities so it could be
              reused instantly. Friends at the university started asking for
              copies. Then classmates in different time zones. Then developers
              online who had hit the same paywall. It became obvious that the
              collection was more valuable as a public marketplace than as a
              private folder — and SteaCode was born.
            </p>
            <p>
              Today the platform serves developers in more than a dozen
              countries. Students use it to learn how polished interfaces are
              structured; freelancers use it to deliver client work on tight
              deadlines; startups use it to prototype before their design
              system exists. Every piece of code on the site is free to use in
              personal and commercial projects.
            </p>
          </div>
        </section>

        {/* THE TECHNOLOGY */}
        <section className="sc-about-section">
          <div className="sc-about-section-inner">
            <h2>What SteaCode is built with</h2>
            <p>
              SteaCode practices what it ships. The entire application is
              written in <strong>React 18</strong> with <strong>Tailwind
              CSS</strong> for styling — the same stack every component in the
              marketplace targets, so the site itself is the living showcase.
              The front end is a fast single‑page application built with
              Vite, with code-splitting so each tab loads only what it needs.
            </p>
            <p>
              The backend runs on <strong>Cloudflare Workers</strong>, with
              product data in Cloudflare's distributed SQL database and media
              served from Cloudflare R2 object storage. That architecture keeps
              the site fast on every continent — searches, live previews, and
              page loads are served from the edge data center closest to the
              visitor, with no cold‑start lag. Analytics are privacy‑friendly
              and first‑party; there is no ad tech running against user data.
            </p>
            <p>
              Every component that enters the catalog passes the same review:
              semantic, accessible markup; responsive behavior from mobile to
              desktop; keyboard and focus states that actually work; and
              readable React code a junior developer can learn from. If a
              component needs hidden CSS hacks or breaks at common breakpoints,
              it does not ship.
            </p>
          </div>
        </section>

        {/* WHAT YOU GET */}
        <section className="sc-about-section">
          <div className="sc-about-section-inner">
            <h2>What you can do on SteaCode</h2>
            <p>
              Browse the catalog by tab or search for exactly what you need —
              "pricing table", "hero section", "portfolio template" — and the
              grid filters instantly. Open any product to see a live,
              interactive preview of the real component, not a screenshot. Copy
              the full source code with one click and paste it straight into
              your project. Save the assets you love to your library, like the
              ones that help you, and download poster images for your design
              references. Read the blog for practical front‑end guides, and
              check back often: new components, templates, and full kits are
              added to the marketplace regularly.
            </p>
          </div>
        </section>

        {/* FOUNDER */}
        <section className="sc-about-founder">
          <div className="sc-about-founder-card">
            <div className="sc-about-founder-avatar" aria-hidden="true">
              IM
            </div>
            <div>
              <h3>Founded by <span className="sc-about-accent">Isaya Hans Masika</span></h3>
              <p className="sc-about-founder-bio">
                Software engineering student at Guilin University of Electronic
                Technology and the developer behind SteaCode. Isaya builds
                production React applications, writes about front‑end craft,
                and believes the best products come from frictionless developer
                experience — and that price should never be the barrier between
                a developer and great design.
              </p>
              <div className="sc-about-founder-links">
                <a href="https://x.com/isayamasika" target="_blank" rel="noopener noreferrer">X / Twitter</a>
                <a href="https://github.com/isayamasika" target="_blank" rel="noopener noreferrer">GitHub</a>
                <a href="https://www.linkedin.com/in/isayamasika" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              </div>
            </div>
          </div>
        </section>

        {/* NUMBERS */}
        <section className="sc-about-stats">
          <div className="sc-about-stat"><strong>387+</strong><span>Components &amp; templates</span></div>
          <div className="sc-about-stat"><strong>100% free</strong><span>Personal &amp; commercial use</span></div>
          <div className="sc-about-stat"><strong>1‑click</strong><span>Copy source code</span></div>
        </section>

        {/* POLICY / TRUST LINKS */}
        <section className="sc-about-section">
          <div className="sc-about-section-inner">
            <h2>Policies and contact</h2>
            <p>
              Everything on SteaCode is governed by clear, short documents
              written in plain language. Read our{" "}
              <Link to="/terms">Terms of Service</Link>, the{" "}
              <Link to="/privacy">Privacy Policy</Link>, and the{" "}
              <Link to="/licensing">Licensing</Link> page that explains what you
              can do with the code you copy. If you have a question, a bug to
              report, or a component you would love to see, visit the{" "}
              <Link to="/contact">Contact page</Link> — we answer every message.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="sc-about-cta">
          <h2>Start building something great.</h2>
          <div className="sc-about-cta-links">
            <Link to="/" className="sc-about-btn sc-about-btn-primary">Browse components →</Link>
            <Link to="/contact" className="sc-about-btn sc-about-btn-ghost">Get in touch</Link>
          </div>
        </section>
      </div>
    </>
  );
}
