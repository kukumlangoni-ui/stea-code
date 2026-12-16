import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Code2, Sparkle } from 'lucide-react';
import { TABS } from '../../data/stea-code/tabs.js';
import './welcome-hero.css';

const images = import.meta.glob('../../assets/welcome-featured/*.webp', {
  eager: true, import: 'default', query: '?url',
});
const designs = [
  ['fashion-editorial', { en: 'Fashion editorial with three models', zhCN: '三位模特的时尚大片' }, 1536],
  ['synth-era', { en: 'SYNTH ERA fashion jacket website', zhCN: 'SYNTH ERA 夹克网站设计' }, 1536],
  ['nite-riot', { en: 'NITE RIOT editorial website', zhCN: 'NITE RIOT 编辑风格网站设计' }, 2356],
];
const image = (name) => images[`../../assets/welcome-featured/${name}.webp`];
const categories = TABS.components.categories.filter(({ id }) => id !== 'All').length;
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const position = ['front', 'rear', 'middle'];

export default function WelcomeHero({ componentsHref, toolsHref = '/tools', search, tLocal, catalogCount, headingOverride }) {
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia(reducedMotionQuery).matches);
  const [active, setActive] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [current, setCurrent] = useState(0);
  const [next, setNext] = useState(null);
  const [announcement, setAnnouncement] = useState('');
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
    if (stopped) setCurrent(target);
    else {
      pending.current = target;
      setNext(target);
    }
    return target;
  }, [current, stopped]);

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
    if (target !== undefined) setAnnouncement(tLocal(designs[target][1]));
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
          {tLocal({ en: 'Free UI components.', zhCN: '免费 UI 组件。' })}<br />
          {tLocal({ en: 'Built for', zhCN: '专为' })}{' '}
          <span className="sc-welcome-gradient-word">
            {tLocal({ en: 'developers.', zhCN: '开发者打造。' })}
            <svg className="sc-welcome-underline" viewBox="0 0 360 20" preserveAspectRatio="none" aria-hidden="true">
              <defs><linearGradient id={`${id}-underline`}><stop stopColor="#e65a32" /><stop offset="1" stopColor="#803cff" /></linearGradient></defs>
              <path d="M2 17 Q180 -2 358 16" stroke={`url(#${id}-underline)`} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </svg>
          </span>
        </>}</h1>
        <p>{tLocal({ en: 'Copy and customize UI components, stunning website designs, animations and developer tools for your next project.', zhCN: '为下一个项目复制并自定义 UI 组件、网站设计、动画和开发工具。' })}</p>
        <div className="sc-welcome-actions">
          <a className="sc-welcome-primary" href={componentsHref}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.7" /><rect x="14" y="3" width="7" height="7" rx="1.7" />
              <rect x="3" y="14" width="7" height="7" rx="1.7" /><rect x="14" y="14" width="7" height="7" rx="1.7" />
            </svg>
            {tLocal({ en: 'Explore components', zhCN: '浏览组件' })}<ArrowRight className="sc-welcome-arrow" aria-hidden="true" />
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
        onPointerCancel={() => { setHover(false); resetPointer(); }}
        onPointerDown={(event) => { if (event.pointerType !== 'mouse') setHover(true); }}
        onPointerUp={(event) => { if (event.pointerType !== 'mouse') setHover(false); }}
        onFocus={() => setFocus(true)}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false); }}
      >
        <div className="sc-welcome-stack" ref={stack}>
          {designs.map(([name, label, width], index) => {
            const offset = (index - current + designs.length) % designs.length;
            const small = image(`${name}-480`);
            return <div className="sc-welcome-card" key={name}
              data-position={position[offset] ?? 'parked'}
              data-exiting={offset === 0 && next !== null ? '' : undefined}
              aria-hidden={offset !== 0}>
              <img src={image(name)} srcSet={small ? `${small} 480w, ${image(name + "-960")} 960w, ${image(name)} ${width}w` : undefined}
                sizes="(max-width: 460px) 310px, (max-width: 850px) 375px, (max-width: 1300px) 410px, 540px"
                alt={tLocal(label)} width="1650" height="1000" decoding="async" fetchPriority={index === 0 ? 'high' : 'low'} />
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
