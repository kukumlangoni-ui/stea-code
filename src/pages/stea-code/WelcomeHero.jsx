import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Grid2X2 } from 'lucide-react';
import { TABS } from '../../data/stea-code/tabs.js';
import './welcome-hero.css';

const buttonCss = `.amber-button {
  border: 1px solid #6c461e;
  border-radius: 999px;
  padding: .8rem 1.15rem;
  color: white;
  background: linear-gradient(155deg, #6c401b, #201a17 65%);
  box-shadow: inset 0 1px #ffffff38, 0 8px 20px #ec871d66;
  transition: box-shadow .22s ease, translate .22s ease;
}
.amber-button:is(:hover, :focus-visible) {
  box-shadow: inset 0 1px #ffffff48, 0 12px 26px #ec871d88;
}
.amber-button:focus-visible { outline: 2px solid #864528; outline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) {
  .amber-button:is(:hover, :focus-visible) { translate: 0 -2px; }
}`;

const snippets = {
  React: [
    'export default function AmberButton() {',
    '  return <>',
    '    <button type="button"',
    '      className="amber-button">',
    '      Hover me →',
    '    </button>',
    '    <style>{`' + buttonCss + '`}</style>',
    '  </>;',
    '}',
  ].join('\n'),
  Tailwind: [
    '<button type="button"',
    '  class="rounded-full border border-amber-900',
    '    bg-[linear-gradient(155deg,#6c401b,#201a17_65%)]',
    '    px-5 py-3 text-white shadow-[0_8px_20px_#ec871d66]',
    '    focus-visible:outline-2 focus-visible:outline-offset-4',
    '    motion-safe:transition motion-safe:hover:-translate-y-0.5',
    '    hover:shadow-[0_12px_26px_#ec871d88]">',
    '  Hover me →',
    '</button>',
  ].join('\n'),
  HTML: '<button class="amber-button" type="button">\n  Hover me →\n</button>\n<style>\n' + buttonCss + '\n</style>',
};

const componentCategories = TABS.components.categories.filter(({ id }) => id !== 'All').length;
const codeTokens = /("[^"]*"|'[^']*'|<\/?[A-Za-z][\w-]*|\b(?:export|default|function|return)\b|\b(?:className|class|type)(?==)|#[a-f\d]{3,8}\b)/gi;

function CodeLine({ line }) {
  return line.split(codeTokens).map((token, index) => {
    if (index % 2 === 0) return token;
    const kind = /^['"#]/.test(token) ? 'value' : token.startsWith('<') ? 'tag' : 'keyword';
    return <span className={`sc-welcome-code-${kind}`} key={index}>{token}</span>;
  });
}

const clamp = (n, low = -1, high = 1) => Math.max(low, Math.min(high, n));
const neutralMotion = ['--sc-rx', '--sc-ry', '--sc-parallax-x', '--sc-parallax-y', '--sc-magnet-x', '--sc-magnet-y', '--sc-spot-x', '--sc-spot-y'];

export default function WelcomeHero({ componentsHref, toolsHref = '/tools', search, tLocal, catalogCount }) {
  const [tab, setTab] = useState('React');
  const [paused, setPaused] = useState(false);
  const sceneRef = useRef(null);
  const buttonRef = useRef(null);
  const frame = useRef(0);
  const resetPointer = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    for (const property of neutralMotion) sceneRef.current?.style.removeProperty(property);
  };
  useEffect(() => {
    const input = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reset = () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      for (const property of neutralMotion) sceneRef.current?.style.removeProperty(property);
    };
    input.addEventListener('change', reset);
    return () => {
      input.removeEventListener('change', reset);
      cancelAnimationFrame(frame.current);
    };
  }, []);
  const trackPointer = (event) => {
    if (paused || event.pointerType !== 'mouse' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const scene = sceneRef.current;
      if (!scene) return;
      const r = scene.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = clamp(((clientX - r.left) / r.width) * 2 - 1);
      const y = clamp(((clientY - r.top) / r.height) * 2 - 1);
      const set = (name, value, unit) => scene.style.setProperty(name, value.toFixed(2) + unit);
      set('--sc-rx', -y * 5, 'deg');
      set('--sc-ry', x * 7, 'deg');
      set('--sc-parallax-x', x * 10, 'px');
      set('--sc-parallax-y', y * 10, 'px');
      const b = buttonRef.current?.getBoundingClientRect();
      if (b) {
        const bx = (clientX - b.left) / b.width * 2 - 1;
        const by = (clientY - b.top) / b.height * 2 - 1;
        const proximity = clamp(1 - Math.max(Math.abs(bx), Math.abs(by)) / 3, 0, 1);
        set('--sc-magnet-x', clamp(bx) * 5 * proximity, 'px');
        set('--sc-magnet-y', clamp(by) * 5 * proximity, 'px');
        set('--sc-spot-x', 50 + clamp(bx) * 35, '%');
        set('--sc-spot-y', 62 + clamp(by) * 20, '%');
      }
    });
  };
  const id = useId();
  const stats = [
    [catalogCount > 0 ? String(catalogCount) : 'UI', tLocal({ en: 'Catalog items', zhCN: '资源' })],
    [String(componentCategories), tLocal({ en: 'Categories', zhCN: '分类' })],
    ['$0', tLocal({ en: 'Free access', zhCN: '免费使用' })],
    [String(Object.keys(snippets).length), tLocal({ en: 'Code formats', zhCN: '代码格式' })]
  ];
  return <div className={`sc-welcome${paused ? ' sc-welcome-paused' : ''}`}>
    <div className="sc-welcome-atmosphere" aria-hidden="true">
      <svg className="sc-welcome-waves" viewBox="0 0 1440 360" preserveAspectRatio="none">
        <defs><linearGradient id={`${id}-wave-a`}><stop stopColor="#f2dcff"/><stop offset=".48" stopColor="#ffd1a8"/><stop offset="1" stopColor="#c7b5ff"/></linearGradient><linearGradient id={`${id}-wave-b`}><stop stopColor="#e5d8ff"/><stop offset=".55" stopColor="#fff1df"/><stop offset="1" stopColor="#b9a4f4"/></linearGradient></defs>
        <path className="sc-welcome-wave-one" fill={`url(#${id}-wave-a)`} d="M-180 190 Q100 320 360 230 T800 240 T1260 140 T1620 100 V400 H-180Z"/>
        <path className="sc-welcome-wave-two" fill={`url(#${id}-wave-b)`} d="M-180 100 Q120 80 360 250 T850 260 T1250 120 T1620 160 V400 H-180Z"/>
      </svg>
    </div>
    <div className="sc-welcome-layout">
      <div className="sc-welcome-copy">
        <span className="sc-welcome-kicker"><Code2 size={17} aria-hidden="true" />{tLocal({ en: 'Build · Customize · Copy · Free', zhCN: '构建 · 自定义 · 复制 · 免费' })}</span>
        <h1>
          {tLocal({ en: 'Free UI components.', zhCN: '免费 UI 组件。' })}<br />
          {tLocal({ en: 'Built for', zhCN: '专为' })}{' '}
          <span className="sc-welcome-gradient-word">
            {tLocal({ en: 'developers.', zhCN: '开发者打造。' })}
            <svg className="sc-welcome-underline" viewBox="0 0 360 24" preserveAspectRatio="none" aria-hidden="true">
              <defs><linearGradient id={`${id}-underline`}>
                <stop stopColor="#EA5836" /><stop offset=".5" stopColor="#C43791" /><stop offset="1" stopColor="#803CFF" />
              </linearGradient></defs>
              <path d="M3 19 Q180 -2 357 17" fill="none" stroke={`url(#${id}-underline)`} strokeWidth="4" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p>{tLocal({ en: 'Copy and customize UI components, animations and developer tools for your next project.', zhCN: '为下一个项目复制并自定义 UI 组件、动画和开发工具。' })}</p>
        <div className="sc-welcome-actions">
          <a className="sc-welcome-primary" href={componentsHref}><Grid2X2 size={16} aria-hidden="true" />{tLocal({ en: 'Explore components', zhCN: '浏览组件' })}<ArrowRight size={16} aria-hidden="true" /></a>
          <Link className="sc-welcome-secondary" to={toolsHref}><Code2 size={17} aria-hidden="true" />{tLocal({ en: 'Developer tools', zhCN: '开发工具' })}</Link>
        </div>
        {search}
        <dl className="sc-welcome-benefits">
          {stats.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
      <div className="sc-welcome-showcase" ref={sceneRef} onPointerMove={trackPointer} onPointerLeave={resetPointer} onPointerCancel={resetPointer}>
        <div className="sc-welcome-layer sc-welcome-layer-back" aria-hidden="true"/><div className="sc-welcome-layer sc-welcome-layer-mid" aria-hidden="true"/>
        <div className="sc-welcome-tilt">
          <div className="sc-welcome-window">
            <div className="sc-welcome-window-bar" aria-hidden="true"><i /><i /><i /></div>
            <div className="sc-welcome-window-body">
              <div className="sc-welcome-preview">
                <span className="sc-welcome-tag">{tLocal({ en: 'Button', zhCN: '按钮' })}</span>
                <button ref={buttonRef} type="button" className="sc-welcome-demo-button">
                  {tLocal({ en: 'Hover me', zhCN: '悬停试试' })}<ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
              <div className="sc-welcome-editor">
                <div className="sc-welcome-formats" role="group" aria-label={tLocal({ en: 'Example format', zhCN: '示例格式' })}>
                  {Object.keys(snippets).map(name => (
                    <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
                  ))}
                </div>
                <pre tabIndex={0} aria-label={tLocal({ en: `${tab} example`, zhCN: `${tab} 示例` })}><code>{snippets[tab].split('\n').map((line, index) => (
                  <span className="sc-welcome-line" key={index}><b aria-hidden="true">{index + 1}</b><span><CodeLine line={line} /></span></span>
                ))}</code></pre>
                <small>{tLocal({ en: 'Illustrative code example', zhCN: '代码演示示例' })}</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <button className="sc-welcome-motion" type="button" onClick={() => { resetPointer(); setPaused(p => !p); }}>{paused ? tLocal({ en: 'Resume motion', zhCN: '继续动画' }) : tLocal({ en: 'Pause motion', zhCN: '暂停动画' })}</button>
  </div>;
}
