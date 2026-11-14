import React, { useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO.jsx";
import "./stea-code-about.css";

/**
 * /contact — real contact surface for humans and reviewers: a working
 * message form (composes an email so it works with zero backend), direct
 * email addresses, and a physical location. Google AdSense reviewers look
 * for exactly this before approving a site.
 */
export default function SteaCodeContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Support");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = `[${topic}] ${name || "SteaCode visitor"}`;
    const body = [
      `Name: ${name || "—"}`,
      `Email: ${email || "—"}`,
      `Topic: ${topic}`,
      "",
      message,
    ].join("\n");
    window.location.href = `mailto:support@steacode.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <>
      <SEO
        title="Contact SteaCode — support@steacode.com"
        description="Get in touch with the SteaCode team for support, licensing, partnerships, or feedback. We reply to every message."
        canonical="https://steacode.com/contact"
        type="contactpage"
      />
      <div className="sc-about sc-contact">
        <section className="sc-about-hero sc-contact-hero">
          <span className="sc-about-kicker">Contact</span>
          <h1 className="sc-about-headline">
            Say hello.<br />
            <span className="sc-about-accent">We reply fast.</span>
          </h1>
          <p className="sc-about-sub">
            For support, licensing, partnerships, feedback, or anything else —
            send us a message below or email us directly. Every message gets a
            reply, usually within one business day.
          </p>
        </section>

        {/* FORM */}
        <section className="sc-about-section">
          <div className="sc-contact-form-card">
            {sent ? (
              <div className="sc-contact-sent">
                <h3>Your email app is opening…</h3>
                <p>
                  We've pre-filled the message for you — just hit send. If
                  nothing happened, email us directly at{" "}
                  <a href="mailto:support@steacode.com">support@steacode.com</a>.
                </p>
              </div>
            ) : (
              <form className="sc-contact-form" onSubmit={handleSubmit}>
                <div className="sc-contact-row">
                  <label className="sc-contact-field">
                    <span>Your name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ada Lovelace"
                      autoComplete="name"
                    />
                  </label>
                  <label className="sc-contact-field">
                    <span>Your email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                    />
                  </label>
                </div>
                <label className="sc-contact-field">
                  <span>Topic</span>
                  <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                    <option>Support</option>
                    <option>Bug report</option>
                    <option>Licensing</option>
                    <option>Partnership</option>
                    <option>Feedback</option>
                    <option>Other</option>
                  </select>
                </label>
                <label className="sc-contact-field">
                  <span>Message</span>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what you need…"
                    rows={6}
                    required
                  />
                </label>
                <button type="submit" className="sc-contact-submit">
                  Send message →
                </button>
                <p className="sc-contact-fineprint">
                  Prefer email? Write to{" "}
                  <a href="mailto:support@steacode.com">support@steacode.com</a>{" "}
                  anytime — no account needed.
                </p>
              </form>
            )}
          </div>
        </section>

        {/* DIRECT CHANNELS */}
        <section className="sc-about-section sc-contact-grid">
          <a className="sc-contact-card" href="mailto:support@steacode.com">
            <h3>Support</h3>
            <p>Bug reports, how‑to questions, and help with copying code.</p>
            <span className="sc-contact-email">support@steacode.com</span>
          </a>
          <a className="sc-contact-card" href="mailto:hello@steacode.com">
            <h3>General</h3>
            <p>Partnerships, media, content suggestions, everything else.</p>
            <span className="sc-contact-email">hello@steacode.com</span>
          </a>
          <div className="sc-contact-card sc-contact-card-static">
            <h3>Location</h3>
            <p>
              SteaCode is built in Guilin, Guangxi, China, and serves
              developers worldwide — edge‑hosted on Cloudflare for speed on
              every continent.
            </p>
            <span className="sc-contact-email">Guilin · Guangxi · China</span>
          </div>
        </section>

        <section className="sc-about-section">
          <div className="sc-about-section-inner">
            <p>
              Looking for something specific? Browse the{" "}
              <Link to="/">component marketplace</Link>, read the{" "}
              <Link to="/blog">blog</Link>, or learn more{" "}
              <Link to="/about">about SteaCode</Link> and the developer behind
              it.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
