/* ======================================================================
 * steacode Chatbot — "Stea" floating assistant.
 *
 * Premium white UI (Intercom / Vercel AI style):
 *   - white panel, subtle border + soft shadow, smooth open/close
 *   - user bubbles light gray, bot bubbles white with a hairline border
 *   - FAB: custom blue bubble icon on a white disc, soft blue shadow
 *
 * Brains:
 *   - resolveChat() → site FAQ + navigation + live catalog search
 *   - searchProducts() hits /api/stea-code/chat/search (lazy, cached)
 *   - getTrendingPrompts() fills the chips with what's popular right now
 *
 * The widget never blocks page load: no fetch until the chat is opened or
 * a message is sent.
 * =================================================================== */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useSteaCodeI18n } from "./useSteaCodeI18n.js";
import { resolveChat, getWelcome, getSuggestions } from "../../services/steaChatbotBrain.js";
import { searchProducts, getTrendingPrompts } from "../../services/steaChatbotSearch.js";
import "./stea-chatbot.css";

const CHATBOT_ICON = "/stea-chatbot-icon.png?v=3";
const POS_KEY = "stea-code:chatbot-pos";
const TEASER_KEY = "stea-code:chatbot-teaser-seen";

const BUBBLE_SIZE = 62;
const MARGIN = 16;
const CLOSE_MS = 190;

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

function ProductThumb({ product }) {
  const [failed, setFailed] = useState(false);
  const initial = (product.title || "?").trim().charAt(0).toUpperCase();
  if (!product.thumb || failed) {
    return (
      <span className="sc-chat-card-thumb sc-chat-card-thumb-fallback" aria-hidden="true">
        {initial}
      </span>
    );
  }
  return (
    <img
      className="sc-chat-card-thumb"
      src={product.thumb}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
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

  const openChat = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setVisible(true);
    // next frame so the open transition actually runs
    window.requestAnimationFrame(() => setOpen(true));
  }, []);

  const closeChat = useCallback(() => {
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
  const trendingLoadedRef = useRef(false);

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
  }, []);

  /* ---------------- idle wander ---------------- */
  useEffect(() => {
    if (reduceMotion) return undefined;
    const WANDER_MS = 11000;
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

  // Welcome on first open + dynamic trending prompts (hidden until the chat
  // is opened, so they never touch the page or the initial load).
  useEffect(() => {
    if (!open) return undefined;
    if (!welcomeSentRef.current) {
      welcomeSentRef.current = true;
      const id = ++msgUid;
      welcomeIdRef.current = id;
      setMessages([{ id, role: "bot", text: getWelcome(locale), chips: getSuggestions(locale).slice(0, 4) }]);
    }
    let cancelled = false;
    if (!trendingLoadedRef.current) {
      trendingLoadedRef.current = true;
      getTrendingPrompts(locale)
        .then((prompts) => {
          if (cancelled || !Array.isArray(prompts) || !prompts.length) return;
          setMessages((prev) => prev.map((m) => (
            m.id === welcomeIdRef.current ? { ...m, chips: prompts.map((p) => p.label) } : m
          )));
        })
        .catch(() => { /* keep static chips */ });
    }
    return () => { cancelled = true; };
  }, [open, locale]);

  useEffect(() => { scrollToBottom(); }, [messages, typing, open]);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 180);
  }, [open]);

  const runAction = useCallback((action) => {
    if (!action) return;
    if (action.type === "product") closeChat();
    if (typeof onCommand === "function") onCommand(action);
  }, [onCommand, closeChat]);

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

    // Keep the typing indicator visible long enough to feel deliberate.
    const wait = Math.max(0, 520 - (Date.now() - started));
    window.setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [...prev, { id: ++msgUid, role: "bot", ...answer }]);
    }, wait);
  }, [locale]);

  const onInputKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  /* ---------------- panel placement ---------------- */
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const flipX = pos.x > vw / 2;
  const flipY = pos.y > vh / 2;
  const panelStyle = flipX
    ? (flipY
      ? { right: vw - pos.x - BUBBLE_SIZE + 4, bottom: vh - pos.y + 10 }
      : { right: vw - pos.x - BUBBLE_SIZE + 4, top: pos.y - 10 })
    : (flipY
      ? { left: pos.x - 4, bottom: vh - pos.y + 10 }
      : { left: pos.x - 4, top: pos.y - 10 });

  return (
    <div className={"sc-chat-root" + (open ? " sc-chat-open" : "")}>
      {visible && (
        <div
          className={"sc-chat-panel" + (open ? " sc-chat-panel-in" : " sc-chat-panel-out")}
          style={panelStyle}
          role="dialog"
          aria-label="steacode assistant"
          aria-modal="false"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <header className="sc-chat-head">
            <span className="sc-chat-head-avatar-wrap">
              <img className="sc-chat-head-avatar" src={CHATBOT_ICON} alt="" />
            </span>
            <div className="sc-chat-head-text">
              <div className="sc-chat-head-name">Stea</div>
              <div className="sc-chat-head-sub">
                <span className="sc-chat-status-dot" aria-hidden="true" />
                {t({ en: "AI assistant · online", zhCN: "AI 助手 · 在线" })}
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
                {m.role === "bot" && (
                  <img className="sc-chat-msg-avatar" src={CHATBOT_ICON} alt="" />
                )}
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
                      {m.actions.map((a, i) => (
                        <button key={i} className="sc-chat-action-btn" onClick={() => runAction(a)}>
                          {a.label}
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                        </button>
                      ))}
                    </div>
                  )}

                  {Array.isArray(m.chips) && m.chips.length > 0 && (
                    <div className="sc-chat-msg-chips">
                      {m.chips.map((c, i) => (
                        <button key={i} className="sc-chat-chip" onClick={() => send(c)}>{c}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="sc-chat-msg sc-chat-msg-bot">
                <img className="sc-chat-msg-avatar" src={CHATBOT_ICON} alt="" />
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
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4Z" /></svg>
            </button>
          </div>
          <div className="sc-chat-footnote">
            {t({ en: "Stea can search every product on steacode", zhCN: "Stea 可以搜索 steacode 上的所有产品" })}
          </div>
        </div>
      )}

      {teaserVisible && !open && (
        <button
          className="sc-chat-teaser"
          style={{ left: pos.x + BUBBLE_SIZE - 8, top: pos.y - 4 }}
          onClick={() => { dismissTeaser(); openChat(); }}
        >
          {t({ en: "Hi! Need a hand? 👋", zhCN: "嗨！需要帮忙吗？👋" })}
        </button>
      )}

      <button
        className={
          "sc-chat-bubble" +
          (dragging ? " sc-chat-dragging" : "") +
          (reduceMotion ? " sc-chat-nomotion" : "")
        }
        style={{ left: pos.x, top: pos.y, width: BUBBLE_SIZE, height: BUBBLE_SIZE }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }}
        aria-label="Open steacode assistant"
        title="Stea — steacode assistant"
      >
        <img src={CHATBOT_ICON} alt="" draggable={false} />
        <span className="sc-chat-dot" aria-hidden="true" />
      </button>
    </div>
  );
}
