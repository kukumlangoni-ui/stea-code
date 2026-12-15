import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Grid2X2 } from 'lucide-react';
import './welcome-hero.css';

const snippets = {
  React: '<button className="sc-welcome-demo-button">\n  Hover me →\n</button>',
  Tailwind: '<button class="rounded-full bg-slate-950\n  px-6 py-3 text-white transition\n  hover:scale-105">\n  Hover me →\n</button>',
  HTML: '<button class="sc-welcome-demo-button">\n  Hover me →\n</button>'
};

export default function WelcomeHero({ componentsHref, toolsHref = '/tools', search, tLocal, catalogCount }) {
  const [tab, setTab] = useState('React');
  const [paused, setPaused] = useState(false);
  const id = useId();
  const stats = [
    [catalogCount > 0 ? String(catalogCount) : 'UI', tLocal({ en: 'Components', zhCN: '组件' })],
    ['11', tLocal({ en: 'Categories', zhCN: '分类' })],
    ['$0', tLocal({ en: 'Free access', zhCN: '免费使用' })],
    [tLocal({ en: 'Weekly', zhCN: '每周' }), tLocal({ en: 'Updates', zhCN: '更新' })]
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
        <h1>{tLocal({ en: 'Free UI components.', zhCN: '免费 UI 组件。' })}<br />{tLocal({ en: 'Built for', zhCN: '专为' })}{' '}<span>{tLocal({ en: 'developers.', zhCN: '开发者打造。' })}</span></h1>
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
      <div className="sc-welcome-showcase">
        <div className="sc-welcome-layer sc-welcome-layer-back" aria-hidden="true"/><div className="sc-welcome-layer sc-welcome-layer-mid" aria-hidden="true"/>
        <div className="sc-welcome-window">
          <div className="sc-welcome-window-bar" aria-hidden="true"><i /><i /><i /></div>
          <div className="sc-welcome-window-body">
            <div className="sc-welcome-preview">
              <span className="sc-welcome-tag">{tLocal({ en: 'Button', zhCN: '按钮' })}</span>
              <button type="button" className="sc-welcome-demo-button">
                {tLocal({ en: 'Hover me →', zhCN: '悬停试试 →' })}
              </button>
            </div>
            <div className="sc-welcome-editor">
              <div className="sc-welcome-formats" role="group" aria-label={tLocal({ en: 'Example format', zhCN: '示例格式' })}>
                {Object.keys(snippets).map(name => (
                  <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
                ))}
              </div>
              <pre><code>{snippets[tab].split('\n').map((line, index) => (
                <span className="sc-welcome-line" key={index}><b aria-hidden="true">{index + 1}</b>{line}</span>
              ))}</code></pre>
              <small>{tLocal({ en: 'Illustrative code example', zhCN: '代码演示示例' })}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
    <button className="sc-welcome-motion" type="button" onClick={() => setPaused(p => !p)}>{paused ? tLocal({ en: 'Resume motion', zhCN: '继续动画' }) : tLocal({ en: 'Pause motion', zhCN: '暂停动画' })}</button>
  </div>;
}
