import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

const origin = process.argv[2];
assert.match(origin, /^https:\/\/(steacode\.com|[a-z0-9-]+\.steacode\.pages\.dev)$/);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.log(e.message.slice(0, 150)); });
  await page.setRequestInterception(true);
  page.on('request', r => r.method() === 'GET' && (r.url().startsWith(origin + '/') || /^(data|blob):/.test(r.url())) ? r.continue() : r.abort());
  await page.setViewport({width: 1440, height: 960});
  const response = await page.goto(origin, { waitUntil: 'domcontentloaded' });
  if (origin.endsWith('.dev')) assert.match(response.headers()['x-robots-tag'], /noindex/);
  assert.match(await response.text(), /<h1>Free UI library\. <br>Built for <span>developers\./);
  const front = '.sc-welcome-card[data-position=front] img';
  const search = '.sc-welcome-search input';
  await page.waitForSelector(front);
  await page.waitForFunction(() => [...document.querySelectorAll('.sc-welcome-card img')].every(i => i.naturalWidth));
  assert.equal(await page.$$eval('h1', nodes => nodes.length), 1);
  const transfers = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => entry.name.includes('/assets/welcome-v1/') && entry.encodedBodySize > 0)
    .map(entry => entry.name));
  assert.equal(transfers.length, 3, 'One initial transfer per design');
  assert.equal(new Set(transfers).size, 3);
  const github = await page.$eval('.sc-github', el => [el.href,el.target,el.rel,el.innerText]);
  console.log('GitHub', github);
  assert.deepEqual(github.slice(0,3), ['https://github.com/kukumlangoni-ui/stea-code','_blank','noopener noreferrer']);
  assert.equal(await page.$eval('.sc-footer a[href*="github.com"]', el => el.href), github[0]);
  assert.doesNotMatch(await page.$eval('.sc-v5-s3', el => el.textContent), /forever|commercial use/i);
  const check = name => page.waitForFunction((sel, name) => document.querySelector(sel).currentSrc.includes(name), {timeout: 9000}, front, name);
  await check('fashion-editorial');
  await check('synth-era');
  await page.click('[aria-label="Next design"]');
  await check('nite-riot');
  await page.click('[aria-label="Previous design"]');
  await check('synth-era');
  await page.click('.sc-welcome-motion');
  await wait(5400);
  assert.match(await page.$eval(front, i => i.currentSrc), /synth-era/);
  console.log('Automatic, next, previous and pause passed');
  for (const width of [320,360,390,820,1024,1280,1440]) {
    await page.setViewport({width, height:width<380?660:920});
    await wait(350);
    const layout = await page.evaluate(() => {
      const rect = q => document.querySelector(q).getBoundingClientRect();
      const p = document.querySelector('.sc-welcome-copy p');
      return [document.documentElement.scrollWidth, rect('.sc-topbar-logo').right,rect('.sc-github').left,rect('.sc-topbar-cta').right, Math.round(p.offsetHeight / parseFloat(getComputedStyle(p).lineHeight))];
    });
    console.log('layout',width,layout);
    assert.ok(layout[0] <= width && layout[1] <= layout[2] && layout[3] <= width);
  }
  for (const [fraction, name] of [[.3,'Library'],[.65,'Build'],[.92,'Free'],[0,'Intro']]) {
    await page.evaluate(f => {
      const runway = document.querySelector('.sc-v5-runway');
      window.scrollTo({ top: runway.offsetTop + (runway.offsetHeight - innerHeight) * f, behavior: 'instant' });
    }, fraction);
    await page.waitForFunction(label => document.querySelector('.sc-v5-rail .act')?.textContent === label, {timeout: 5000}, name);
  }
  console.log('All four scroll scenes passed');
  await wait(700);
  await page.click('.sc-welcome-primary');
  await page.waitForFunction(() => document.querySelector('#trending').getBoundingClientRect().top < innerHeight);
  assert.deepEqual(await page.$$eval('#trending .sc-tabs__item', tabs => tabs.map(t => t.textContent.trim())), ['Components','Templates','Kits','Library','Icons','Blog']);
  for (const [term, selector] of [['Venom', '.sc-code-card__title'], ['portfolio', '.sc-code-card__title'], ['mail icon', '.sc-icon-results']]) {
    await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
    await wait(1200);
    await page.$eval(search, input => { input.focus(); input.select(); });
    await page.keyboard.press('Backspace');
    await page.type(search, term);
    await page.keyboard.press('Enter');
    await page.waitForFunction((sel, term) => Array.from(document.querySelectorAll('#trending '+sel)).some(item => item.innerText.toLowerCase().includes(term)), {timeout:15000},selector,term === 'mail icon' ? 'svg' : term.toLowerCase());
    await wait(1300);
    console.log('Search',term,await page.$eval('#trending',el => el.getBoundingClientRect().top));
  }
  await page.click('.sc-icon-results');
  await page.waitForSelector('.icon-card');
  assert.match(page.url(),/iconSearch=mail/);
  assert.match(await page.$eval('.icon-card',el=>el.innerText), /mail/i);
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await wait(1200);
  await page.click('.sc-welcome-secondary');
  await page.waitForFunction(() => location.pathname === '/tools');
  assert.deepEqual(errors, []);
  console.log('Library, search, icon results and tools passed');
} finally { await browser.close(); }
