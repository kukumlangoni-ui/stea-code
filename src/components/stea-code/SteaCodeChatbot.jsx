/* ======================================================================
 * steacode Chatbot — "Stea" floating assistant.
 *
 * Premium white UI (Intercom / Vercel AI style):
 *   - centered command-palette-style modal with a blurred backdrop
 *   - white surfaces, hairline borders, layered soft shadows
 *   - user bubbles light gray, bot bubbles white with a hairline border
 *   - FAB: the bare blue bubble glyph (inline SVG) with a blue drop-shadow,
 *     a gentle 3D bob and blinking eyes — no white disc behind it
 *
 * Brains:
 *   - resolveChat() → site FAQ + navigation + live catalog search
 *   - searchProducts() hits /api/stea-code/chat/search (lazy, cached)
 *   - getTrendingPrompts() fills the chips with what's popular right now
 *
 * The widget never blocks page load: no fetch until the chat is opened or
 * a message is sent.
 * =================================================================== */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

import { useSteaCodeI18n } from "./useSteaCodeI18n.js";
import { resolveChat, getWelcome, getSuggestions } from "../../services/steaChatbotBrain.js";
import { searchProducts } from "../../services/steaChatbotSearch.js";
import { getSteaCodeProductCardPreview } from "../../services/steaCodeCommerce.js";
import "./stea-chatbot.css";

const POS_KEY = "stea-code:chatbot-pos";
const TEASER_KEY = "stea-code:chatbot-teaser-seen";

const BUBBLE_SIZE = 64;
const MARGIN = 16;
const CLOSE_MS = 220;

function clampPos(x, y) {
  const w = typeof window !== "undefined" ? window.innerWidth : 1024;
  const h = typeof window !== "undefined" ? window.innerHeight : 768;
  const maxX = Math.max(MARGIN, w - BUBBLE_SIZE - MARGIN);
  const maxY = Math.max(MARGIN, h - BUBBLE_SIZE - MARGIN);
  return { x: Math.min(Math.max(MARGIN, x), maxX), y: Math.min(Math.max(MARGIN, y), maxY) };
}

function defaultPos() {
  if (typeof window === "undefined") return { x: 32, y: 32 };
  return clampPos(window.innerWidth - BUBBLE_SIZE - 24, window.innerHeight - BUBBLE_SIZE - 28);
}

function readStoredPos() {
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (typeof p?.x === "number" && typeof p?.y === "number") return clampPos(p.x, p.y);
  } catch { /* ignore */ }
  return null;
}

/* ------------------------------------------------------------------ *
 * The bubble glyph: inline SVG so the eyes can blink and the glow can
 * live on the shape itself (drop-shadow, not a box-shadow on a disc).
 * Plain symmetric rounded rectangle — no speech tail, no status dot:
 * the top and bottom halves are identical.
 * ------------------------------------------------------------------ */

function BotGlyph({ className = "", blink = true }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradientId = `sc-glyph-${uid}`;

  return (
    <svg
      className={`sc-chat-glyph ${className}`.trim()}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#63A0FF" />
          <stop offset="0.5" stopColor="#2F7BFA" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <path
        d="M18 6H46A14 14 0 0 1 60 20V44A14 14 0 0 1 46 58H18A14 14 0 0 1 4 44V20A14 14 0 0 1 18 6Z"
        fill={`url(#${gradientId})`}
        stroke="rgba(255,255,255,0.3)"
        strokeWidth="1.2"
      />
      <g className={blink ? "sc-chat-eyes" : undefined}>
        <rect className="sc-chat-eye" x="18.4" y="25" width="8.2" height="14" rx="4.1" fill="#ffffff" />
        <rect className="sc-chat-eye" x="37.4" y="25" width="8.2" height="14" rx="4.1" fill="#ffffff" />
      </g>
    </svg>
  );
}

/** Markdown-lite: **bold**, `code`, *italic*. */
function renderRich(text) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let last = 0;
  let m;
  let key = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(<span key={key++}>{text.slice(last, m.index)}</span>);
    const tok = m[0];
    if (tok.startsWith("**")) parts.push(<strong key={key++}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`")) parts.push(<code key={key++}>{tok.slice(1, -1)}</code>);
    else parts.push(<em key={key++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(<span key={key++}>{text.slice(last)}</span>);
  return parts;
}

function renderMultiline(text) {
  return String(text).split("\n").map((line, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {line.length ? renderRich(line) : null}
    </React.Fragment>
  ));
}

/**
 * Live component thumbnail — for products that have no poster image
 * (most Components are code-only). Fetches the sanitized card preview
 * (HTML+CSS, no JS) and renders the REAL component in a sandboxed iframe,
 * zoom-cropped so the design's center fills the 48px tile.
 */
function LiveComponentThumb({ productId, title }) {
  const [doc, setDoc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!productId) { setFailed(true); return undefined; }
    getSteaCodeProductCardPreview(productId)
      .then((data) => {
        if (cancelled) return;
        const full = data?.preview?.fullDocument || "";
        if (full) setDoc(full);
        else setFailed(true);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [productId]);

  if (!doc || failed) {
    return (
      <span className="sc-chat-card-thumb sc-chat-card-thumb-fallback" aria-hidden="true">
        {(title || "?").trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <span className="sc-chat-card-thumb sc-chat-live-thumb" aria-hidden="true">
      <iframe srcDoc={doc} sandbox="" title="" tabIndex={-1} loading="lazy" />
    </span>
  );
}

function ProductThumb({ product }) {
  // 0 → optimized thumb, 1 → original full poster, 2 → initials placeholder
  const [stage, setStage] = useState(0);
  const full = product.thumbFull || product.thumb || "";
  const src = stage === 1 ? full : product.thumb || full;
  const initial = (product.title || "?").trim().charAt(0).toUpperCase();

  if (!src || stage >= 2) {
    // No poster at all? Show the live component itself, not a letter.
    if (product.id && !full) {
      return <LiveComponentThumb productId={product.id} title={product.title} />;
    }
    return (
      <span className="sc-chat-card-thumb sc-chat-card-thumb-fallback" aria-hidden="true">
        {initial}
      </span>
    );
  }

  return (
    <img
      className="sc-chat-card-thumb"
      src={src}
      alt=""
      width="48"
      height="48"
      loading="lazy"
      decoding="async"
      fetchPriority="low"
      draggable={false}
      onError={() => setStage((s) => (s === 0 && full && full !== src ? 1 : 2))}
    />
  );
}

let msgUid = 0;

export default function SteaCodeChatbot({ onCommand, reduceMotion = false }) {
  const { uiLocale } = useSteaCodeI18n();
  const locale = uiLocale === "zhCN" ? "zhCN" : "en";
  const t = useMemo(() => (v) => (v && typeof v === "object" ? (v[locale] || v.en || "") : v), [locale]);

  /* ---------------- open / mounted (for close animation) ---------------- */
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef(null);
  const openRafRef = useRef(0);

  const openChat = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setVisible(true);
    // next frame so the open transition actually runs (cancelled if the
    // user closes before it fires, otherwise a late frame would re-open)
    if (openRafRef.current) window.cancelAnimationFrame(openRafRef.current);
    openRafRef.current = window.requestAnimationFrame(() => {
      openRafRef.current = 0;
      setOpen(true);
    });
  }, []);

  const closeChat = useCallback(() => {
    if (openRafRef.current) {
      window.cancelAnimationFrame(openRafRef.current);
      openRafRef.current = 0;
    }
    setOpen(false);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setVisible(false), CLOSE_MS);
  }, []);

  const toggle = useCallback(() => {
    if (open) closeChat();
    else openChat();
  }, [open, openChat, closeChat]);

  /* ---------------- messages ---------------- */
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [teaserVisible, setTeaserVisible] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const welcomeSentRef = useRef(false);
  const welcomeIdRef = useRef(null);

  /* ---------------- position + drag ---------------- */
  const [pos, setPos] = useState(() => readStoredPos() || defaultPos());
  const [dragging, setDragging] = useState(false);
  const dragState = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    try { localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch { /* ignore */ }
  }, [pos]);

  useEffect(() => {
    const onResize = () => setPos((p) => clampPos(p.x, p.y));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    if (openRafRef.current) window.cancelAnimationFrame(openRafRef.current);
  }, []);

  /* ---------------- idle wander ---------------- */
  useEffect(() => {
    if (reduceMotion) return undefined;
    const WANDER_MS = 13000;
    let paused = false;
    const onVis = () => { paused = document.hidden; };
    document.addEventListener("visibilitychange", onVis);
    const timer = window.setInterval(() => {
      if (paused || openRef.current || dragState.current) return;
      setPos((cur) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const maxX = Math.max(MARGIN, w - BUBBLE_SIZE - MARGIN);
        const maxY = Math.max(MARGIN, h - BUBBLE_SIZE - MARGIN);
        let nx = 0;
        let ny = 0;
        for (let i = 0; i < 12; i++) {
          const edge = Math.floor(Math.random() * 4);
          if (edge === 0) { nx = MARGIN; ny = MARGIN + Math.random() * (maxY - MARGIN); }
          else if (edge === 1) { nx = maxX; ny = MARGIN + Math.random() * (maxY - MARGIN); }
          else if (edge === 2) { nx = MARGIN + Math.random() * (maxX - MARGIN); ny = MARGIN; }
          else { nx = MARGIN + Math.random() * (maxX - MARGIN); ny = maxY; }
          if (Math.hypot(nx - cur.x, ny - cur.y) > 140) break;
        }
        return clampPos(nx, ny);
      });
    }, WANDER_MS);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduceMotion]);

  /* ---------------- teaser ---------------- */
  useEffect(() => {
    let seen = false;
    try { seen = localStorage.getItem(TEASER_KEY) === "1"; } catch { /* ignore */ }
    if (seen) return undefined;
    const showTimer = window.setTimeout(() => setTeaserVisible(true), 4200);
    const hideTimer = window.setTimeout(() => setTeaserVisible(false), 11000);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  const dismissTeaser = () => {
    setTeaserVisible(false);
    try { localStorage.setItem(TEASER_KEY, "1"); } catch { /* ignore */ }
  };

  /* ---------------- drag handlers ---------------- */
  const onPointerDown = useCallback((e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragState.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, [pos.x, pos.y]);

  const onPointerMove = useCallback((e) => {
    const ds = dragState.current;
    if (!ds) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    if (!ds.moved && Math.hypot(dx, dy) < 7) return;
    ds.moved = true;
    setDragging(true);
    setPos(clampPos(ds.origX + dx, ds.origY + dy));
  }, []);

  const onPointerUp = useCallback(() => {
    const ds = dragState.current;
    dragState.current = null;
    setDragging(false);
    if (ds && !ds.moved) {
      dismissTeaser();
      toggle();
    }
  }, [toggle]);

  /* ---------------- chat core ---------------- */
  const scrollToBottom = () => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  // Welcome on first open: 10 beginner starter questions in a clean grid.
  // Every one of them is answered offline by the brain — they can never
  // dead-end or hit the network on first click.
  useEffect(() => {
    if (!open) return undefined;
    if (!welcomeSentRef.current) {
      welcomeSentRef.current = true;
      const id = ++msgUid;
      welcomeIdRef.current = id;
      setMessages([{
        id,
        role: "bot",
        text: getWelcome(locale),
        chips: getSuggestions(locale),
        chipsGrid: true,
      }]);
    }
    return undefined;
  }, [open, locale]);

  useEffect(() => { scrollToBottom(); }, [messages, typing, open]);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 200);
  }, [open]);

  // Escape closes; the page behind the modal must not scroll.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") closeChat(); };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [open, closeChat]);

  // Navigation actions must be VISIBLE: close the modal first so the user
  // actually sees the tab / page / search the button just opened. Otherwise
  // the page changes behind the overlay and the button looks broken — the
  // #1 reason people kept re-clicking (and the chat kept stacking up).
  const runAction = useCallback((action) => {
    if (!action) return;
    if (["tab", "url", "search", "product"].includes(action.type)) closeChat();
    if (typeof onCommand === "function") onCommand(action);
  }, [onCommand, closeChat]);

  // Actions already executed in a message get disabled ("Opened ✓") so the
  // same blue button can't be clicked twice and pile up the conversation.
  const [usedActions, setUsedActions] = useState(() => new Set());
  const markActionUsed = useCallback((msgId, index) => {
    setUsedActions((prev) => {
      const key = `${msgId}:${index}`;
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  // Chips are one-shot suggestions: once one is tapped, collapse the whole
  // chip row of that message so the list stays clean instead of stacking.
  const [consumedChips, setConsumedChips] = useState(() => new Set());
  const consumeChips = useCallback((msgId) => {
    setConsumedChips((prev) => {
      if (prev.has(msgId)) return prev;
      const next = new Set(prev);
      next.add(msgId);
      return next;
    });
  }, []);

  const send = useCallback(async (raw) => {
    const q = String(raw || "").trim();
    if (!q) return;
    setInput("");
    setTeaserVisible(false);
    setMessages((prev) => [...prev, { id: ++msgUid, role: "user", text: q }]);
    setTyping(true);

    // Reply in the language the user writes (CJK → Chinese).
    const answerLocale = /[\u4e00-\u9fff]/.test(q) ? "zhCN" : locale;
    const started = Date.now();

    let answer;
    try {
      answer = await resolveChat(q, answerLocale, {
        search: (query, opts) => searchProducts(query, opts),
      });
    } catch {
      answer = { text: getWelcome(answerLocale), chips: getSuggestions(answerLocale) };
    }
    // Defence in depth: the brain should always return a string, but if any
    // future code path leaks a bilingual object, resolve it instead of
    // printing "[object Object]" into the conversation.
    if (answer && typeof answer.text !== "string") {
      answer = { ...answer, text: t(answer.text) };
    }

    // Keep the typing indicator visible long enough to feel deliberate —
    // but snappy: offline answers should land almost instantly.
    const wait = Math.max(0, 300 - (Date.now() - started));
    window.setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [...prev, { id: ++msgUid, role: "bot", ...answer }]);
    }, wait);
  }, [locale, t]);

  const onInputKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  /* ---------------- teaser placement ---------------- */
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const teaserAbove = pos.y > 74;
  const teaserStyle = {
    ...(pos.x > vw / 2 ? { right: Math.max(8, vw - pos.x - BUBBLE_SIZE) } : { left: pos.x }),
    ...(teaserAbove
      ? { top: pos.y - 46 }
      : { top: pos.y + BUBBLE_SIZE + 8 }),
    maxWidth: Math.min(260, vw - 32),
  };

  const rootClass = "sc-chat-root"
    + (open ? " sc-chat-open" : "")
    + (reduceMotion ? " sc-chat-reduced" : "");

  return (
    <div className={rootClass}>
      {visible && (
        <div
          className={"sc-chat-overlay " + (open ? "sc-chat-overlay-in" : "sc-chat-overlay-out")}
          onMouseDown={(e) => { if (e.target === e.currentTarget) closeChat(); }}
        >
          <div
            className={"sc-chat-panel " + (open ? "sc-chat-panel-in" : "sc-chat-panel-out")}
            role="dialog"
            aria-modal="true"
            aria-label={t({ en: "Stea — AI assistant", zhCN: "Stea —— AI 助手" })}
          >
            <header className="sc-chat-head">
              <span className="sc-chat-head-avatar-wrap">
                <BotGlyph className="sc-chat-head-avatar" />
              </span>
              <div className="sc-chat-head-text">
                <div className="sc-chat-head-name">
                  Stea
                  <span className="sc-chat-head-badge">
                    {t({ en: "AI Assistant", zhCN: "AI 助手" })}
                  </span>
                </div>
                <div className="sc-chat-head-sub">
                  <span className="sc-chat-status-dot" aria-hidden="true" />
                  {t({ en: "Online · replies instantly", zhCN: "在线 · 即时回复" })}
                </div>
              </div>
              <button
                className="sc-chat-head-close"
                onClick={closeChat}
                aria-label={t({ en: "Close chat", zhCN: "关闭聊天" })}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </header>

            <div className="sc-chat-list" ref={listRef}>
              {messages.map((m) => (
                <div key={m.id} className={`sc-chat-msg sc-chat-msg-${m.role}`}>
                  {m.role === "bot" && <BotGlyph className="sc-chat-msg-avatar" blink={false} />}
                  <div className="sc-chat-msg-body">
                    <div className="sc-chat-msg-bubble">
                      <div className="sc-chat-msg-text">{renderMultiline(m.text)}</div>
                    </div>

                    {Array.isArray(m.products) && m.products.length > 0 && (
                      <div className="sc-chat-products">
                        {m.products.map((p) => (
                          <button
                            key={p.id || p.slug}
                            className="sc-chat-card"
                            onClick={() => runAction({ type: "product", slug: p.slug, id: p.id })}
                          >
                            <ProductThumb product={p} />
                            <span className="sc-chat-card-body">
                              <span className="sc-chat-card-title">{p.title}</span>
                              <span className="sc-chat-card-meta">
                                {p.category || p.tab}
                                <span className="sc-chat-card-dot">·</span>
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>
                                {p.likes}
                                <span className="sc-chat-card-dot">·</span>
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                                {p.views}
                              </span>
                            </span>
                            <span className="sc-chat-card-go" aria-hidden="true">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {Array.isArray(m.actions) && m.actions.length > 0 && (
                      <div className="sc-chat-msg-actions">
                        {m.actions.map((a, i) => {
                          const used = usedActions.has(`${m.id}:${i}`);
                          return (
                            <button
                              key={i}
                              className={"sc-chat-action-btn" + (used ? " sc-chat-action-btn-used" : "")}
                              disabled={used}
                              onClick={() => { markActionUsed(m.id, i); runAction(a); }}
                            >
                              {a.label}
                              {used ? (
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                              ) : (
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {Array.isArray(m.chips) && m.chips.length > 0 && !consumedChips.has(m.id) && (
                      <div className={"sc-chat-msg-chips" + (m.chipsGrid ? " sc-chat-msg-chips-grid" : "")}>
                        {m.chips.map((c, i) => {
                          const label = typeof c === "object" && c !== null ? (c.label || c.query) : c;
                          const query = typeof c === "object" && c !== null ? (c.query || c.label) : c;
                          return (
                            <button
                              key={i}
                              className="sc-chat-chip"
                              onClick={() => { consumeChips(m.id); send(query); }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {typing && (
                <div className="sc-chat-msg sc-chat-msg-bot">
                  <BotGlyph className="sc-chat-msg-avatar" blink />
                  <div className="sc-chat-msg-body">
                    <div className="sc-chat-msg-bubble sc-chat-typing" aria-label={t({ en: "Stea is typing", zhCN: "Stea 正在输入" })}>
                      <span /><span /><span />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="sc-chat-inputrow">
              <input
                ref={inputRef}
                className="sc-chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onInputKey}
                placeholder={t({ en: "Ask for anything — “pricing section for SaaS”", zhCN: "随便问——“SaaS 定价表”" })}
                maxLength={500}
                aria-label={t({ en: "Message Stea", zhCN: "给 Stea 发消息" })}
              />
              <button
                className="sc-chat-send"
                onClick={() => send(input)}
                disabled={!input.trim()}
                aria-label={t({ en: "Send", zhCN: "发送" })}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4Z" /></svg>
              </button>
            </div>
            <div className="sc-chat-footnote">
              {t({ en: "Stea can search every product on steacode", zhCN: "Stea 可以搜索 steacode 上的所有产品" })}
            </div>
          </div>
        </div>
      )}

      {teaserVisible && !open && (
        <button
          className="sc-chat-teaser"
          style={teaserStyle}
          onClick={() => { dismissTeaser(); openChat(); }}
        >
          {t({ en: "Hi! Need a hand? 👋", zhCN: "嗨！需要帮忙吗？👋" })}
        </button>
      )}

      <button
        className={
          "sc-chat-bubble" +
          (dragging ? " sc-chat-dragging" : "")
        }
        style={{ left: pos.x, top: pos.y, width: BUBBLE_SIZE, height: BUBBLE_SIZE }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }}
        aria-label="Open steacode assistant"
        aria-expanded={open}
        title="Stea — steacode assistant"
      >
        <span className="sc-chat-bubble-fx">
          <BotGlyph className="sc-chat-bubble-glyph" />
        </span>
      </button>
    </div>
  );
}
