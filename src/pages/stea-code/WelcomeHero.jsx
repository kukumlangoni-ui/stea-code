import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Code2, Sparkle } from 'lucide-react';
import { TABS } from '../../data/stea-code/tabs.js';
import './welcome-hero.css';

import { featured as designs } from '../../data/stea-code/featured.js';

const categories = TABS.components.categories.filter(({ id }) => id !== 'All').length;
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const position = ['front', 'rear', 'middle'];

export default function WelcomeHero({ libraryHref, toolsHref = '/tools', search, tLocal, catalogCount, headingOverride }) {
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia(reducedMotionQuery).matches);
  const [active, setActive] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [current, setCurrent] = useState(0);
  const [next, setNext] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [ready, setReady] = useState(new Set());
  const touch = useRef(null);
  const decoded = async (img, index) => {
    try {
      await img.decode();
    } catch {
      if (!img.complete || !img.naturalWidth) return;
    }
    setReady(previous => new Set(previous).add(index));
  };
  const pending = useRef(null);
  const hero = useRef(null);
  const stage = useRef(null);
  const stack = useRef(null);
  const frame = useRef(0);
  const id = useId();
  const stopped = paused || reduced || !active;

  const resetPointer = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    stack.current?.style.removeProperty('--rx');
    stack.current?.style.removeProperty('--ry');
  }, []);

  useEffect(() => {
    const media = window.matchMedia(reducedMotionQuery);
    const root = hero.current;
    const scene = root.parentElement;
    const pinnedStage = scene.parentElement;
    let onscreen = false;
    let last = false;
    const sync = () => {
      const now = onscreen && !document.hidden &&
        scene.style.visibility !== 'hidden' && pinnedStage.style.visibility !== 'hidden';
      if (now !== last) {
        last = now;
        setActive(now);
      }
    };
    const onMotion = () => setReduced(media.matches);
    const intersection = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      sync();
    });
    const visibility = new MutationObserver(sync);
    intersection.observe(root);
    for (const el of [scene, pinnedStage]) visibility.observe(el, { attributes: true, attributeFilter: ['style'] });
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', sync);
    return () => {
      intersection.disconnect();
      visibility.disconnect();
      media.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', sync);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    if (stopped) resetPointer();
  }, [stopped, resetPointer]);

  const rotate = useCallback((direction) => {
    if (pending.current !== null) return;
    const target = (current + direction + designs.length) % designs.length;
    if (!ready.has(target)) return;
    if (stopped) setCurrent(target);
    else {
      pending.current = target;
      setNext(target);
    }
    return target;
  }, [current, stopped, ready]);

  useEffect(() => {
    if (next === null) return;
    const finish = () => {
      pending.current = null;
      setCurrent(next);
      setNext(null);
    };
    const timer = window.setTimeout(finish, stopped ? 0 : 420);
    return () => window.clearTimeout(timer);
  }, [next, stopped]);

  useEffect(() => {
    if (stopped || hover || focus || next !== null) return;
    const timer = window.setTimeout(() => rotate(1), current === 0 ? 5200 : 4800);
    return () => window.clearTimeout(timer);
  }, [stopped, hover, focus, next, current, rotate]);

  const trackPointer = (event) => {
    if (stopped || event.pointerType !== 'mouse') return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const rect = stage.current?.getBoundingClientRect();
      if (!rect?.width || !rect.height) return;
      stack.current?.style.setProperty('--rx', `${(.5 - (clientY - rect.top) / rect.height) * 7}deg`);
      stack.current?.style.setProperty('--ry', `${((clientX - rect.left) / rect.width - .5) * 10}deg`);
    });
  };
  const manual = (direction) => {
    const target = rotate(direction);
    if (target !== undefined) setAnnouncement(tLocal(designs[target].label));
  };
  const stats = [
    [catalogCount > 0 ? String(catalogCount) : 'UI', { en: 'Catalog items', zhCN: '资源' }],
    [String(categories), { en: 'Categories', zhCN: '分类' }],
    ['$0', { en: 'Free Access', zhCN: '免费使用' }],
    [String(designs.length), { en: 'Featured designs', zhCN: '精选设计' }],
  ];

  return <div ref={hero} className={`sc-welcome${stopped ? ' sc-welcome-paused' : ''}`}>
    <div className="sc-welcome-atmosphere" aria-hidden="true">
      <svg className="sc-welcome-waves" viewBox="0 0 1440 300" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`${id}-wave`}><stop stopColor="#e8ddff" /><stop offset=".5" stopColor="#fff" /><stop offset="1" stopColor="#ffe0c5" /></linearGradient>
          <linearGradient id={`${id}-fade`} x2="0" y2="1"><stop stopColor="white" /><stop offset="1" stopColor="white" stopOpacity="0" /></linearGradient>
          <mask id={`${id}-mask`}><rect width="1440" height="300" fill={`url(#${id}-fade)`} /></mask>
        </defs>
        <path d="M0 50 Q240 245 480 185 T960 160 T1440 0 V300 H0Z" fill={`url(#${id}-wave)`} mask={`url(#${id}-mask)`} />
      </svg>
    </div>
    <div className="sc-welcome-layout">
      <div className="sc-welcome-copy">
        <span className="sc-welcome-kicker">
          <span className="sc-welcome-badge-icon"><Sparkle size={16} aria-hidden="true" /></span>
          <span>{tLocal({ en: 'Build', zhCN: '构建' })} <i /> {tLocal({ en: 'Customize', zhCN: '自定义' })} <i /> {tLocal({ en: 'Copy', zhCN: '复制' })}</span>
          <span className="sc-welcome-badge-free">{tLocal({ en: 'Free Access', zhCN: '免费使用' })}</span>
        </span>
        <h1>{headingOverride || <>
          {tLocal({ en: 'Free UI library.', zhCN: '免费 UI 资源库。' })}<br />
          {tLocal({ en: 'Built for', zhCN: '专为' })}{' '}
          <span className="sc-welcome-gradient-word">
            {tLocal({ en: 'developers.', zhCN: '开发者打造。' })}
            <svg className="sc-welcome-underline" viewBox="0 0 360 20" preserveAspectRatio="none" aria-hidden="true">
              <defs><linearGradient id={`${id}-underline`}><stop stopColor="#e65a32" /><stop offset="1" stopColor="#803cff" /></linearGradient></defs>
              <path d="M2 17 Q180 -2 358 16" stroke={`url(#${id}-underline)`} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </svg>
          </span>
        </>}</h1>
        <p>{tLocal({ en: 'Discover, customize and build with premium UI components, website templates, icons, animations and developer tools — all in one place.', zhCN: '一站式探索、自定义并使用优质 UI 组件、网站模板、图标、动画和开发工具。' })}</p>
        <div className="sc-welcome-actions">
          <a className="sc-welcome-primary" href={libraryHref}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.7" /><rect x="14" y="3" width="7" height="7" rx="1.7" />
              <rect x="3" y="14" width="7" height="7" rx="1.7" /><rect x="14" y="14" width="7" height="7" rx="1.7" />
            </svg>
            {tLocal({ en: 'Explore library', zhCN: '浏览资源库' })}<ArrowRight className="sc-welcome-arrow" aria-hidden="true" />
          </a>
          <Link className="sc-welcome-secondary" to={toolsHref}><Code2 aria-hidden="true" />{tLocal({ en: 'Developer tools', zhCN: '开发工具' })}</Link>
        </div>
        {search}
        <dl className="sc-welcome-benefits">
          {stats.map(([value, label]) => <div key={label.en}><dt>{tLocal(label)}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
      <div className="sc-welcome-showcase" ref={stage}
        role="region" aria-label={tLocal({ en: 'Featured designs', zhCN: '精选设计' })}
        onPointerMove={trackPointer}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHover(true); }}
        onPointerLeave={() => { setHover(false); resetPointer(); }}
        onPointerCancel={() => { touch.current = null; setHover(false); resetPointer(); }}
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' && !event.target.closest('button')) {
            touch.current = event.clientX;
            setHover(true);
          }
        }}
        onPointerUp={(event) => {
          if (touch.current === null) return;
          const distance = touch.current - event.clientX;
          touch.current = null;
          setHover(false);
          if (Math.abs(distance) > 40) manual(Math.sign(distance));
        }}
        onFocus={() => setFocus(true)}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false); }}
      >
        <div className="sc-welcome-stack" ref={stack}>
          {designs.map(({ name, label, width, height, src, srcSet, sizes }, index) => {
            const offset = (index - current + designs.length) % designs.length;
            return <div className="sc-welcome-card" key={name}
              data-position={position[offset] ?? 'parked'}
              data-exiting={offset === 0 && next !== null ? '' : undefined}
              aria-hidden={offset !== 0}>
              {/* WebKit can fetch each intermediate candidate as React sets attributes. */}
              <img sizes={sizes} srcSet={srcSet} src={src}
                alt={tLocal(label)} width={width} height={height} loading="eager" decoding="async"
                onLoad={event => decoded(event.currentTarget, index)}
                fetchPriority={index === 0 ? 'high' : 'auto'} />
            </div>;
          })}
        </div>
        <div className="sc-welcome-controls" role="group" aria-label={tLocal({ en: 'Design controls', zhCN: '设计切换' })}>
          <button type="button" onClick={() => manual(-1)} aria-label={tLocal({ en: 'Previous design', zhCN: '上一个设计' })}><ChevronLeft size={17} aria-hidden="true" /></button>
          <button type="button" onClick={() => manual(1)} aria-label={tLocal({ en: 'Next design', zhCN: '下一个设计' })}><ChevronRight size={17} aria-hidden="true" /></button>
        </div>
        <span className="sc-welcome-sr" role="status">{announcement}</span>
      </div>
    </div>
    {!reduced && <button className="sc-welcome-motion" type="button" onClick={() => setPaused(p => !p)}>
      {paused ? tLocal({ en: 'Resume motion', zhCN: '继续动画' }) : tLocal({ en: 'Pause motion', zhCN: '暂停动画' })}
    </button>}
  </div>;
}
