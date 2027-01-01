/* Integration checks for the static portfolio. Start a local server first.
   PORTFOLIO_BASE_URL, PORTFOLIO_PLAYWRIGHT_PATH, PORTFOLIO_BROWSER_PATH and
   PORTFOLIO_VERIFICATION_OUTPUT are optional.
   No email is sent and clipboard writes are replaced with an isolated test stub. */
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const bundled = 'C:/Users/josha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
let playwright;
try { playwright = require(process.env.PORTFOLIO_PLAYWRIGHT_PATH || 'playwright'); }
catch { playwright = require(bundled); }
const base = new URL(process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:4183/');
const output = path.resolve(root, process.env.PORTFOLIO_VERIFICATION_OUTPUT || '.verification/20261017-audit');
fs.mkdirSync(output, { recursive: true });
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const executablePath = process.env.PORTFOLIO_BROWSER_PATH || (fs.existsSync(edge) ? edge : undefined);
const pages = ['index.html', ...fs.readdirSync(path.join(root, 'projects')).filter(f => f.endsWith('.html')).map(f => `projects/${f}`), '404.html'];
const report = { time: new Date().toISOString(), base: base.href, conditions: 'Playwright; Edge Chromium headless; reduced motion; no throttling. External media blocked. The local reel is enabled for playback checks. Mobile viewport emulation, not a physical device. No field performance or full WCAG claim.', checks: [], layouts: [], pageErrors: [], missingResources: [], engines: {}, screenshots: [] };
const check = async (name, operation) => {
  if (process.env.PORTFOLIO_CHECK_PATTERN && !new RegExp(process.env.PORTFOLIO_CHECK_PATTERN).test(name)) return;
  try { await operation(); report.checks.push({ name, status: 'PASS' }); } catch (e) { report.checks.push({ name, status: 'FAIL', detail: e.message }); }
};
const screenshot = async (page, name) => { const file = path.join(output, name); await page.screenshot({ path: file }); report.screenshots.push(file); };
const settle = async page => {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].filter(img => { const r = img.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }).map(img => img.decode().catch(() => {}))));
};
const prepare = async context => {
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.protocol === 'https:' || /\.mp4$/i.test(url.pathname) ? route.abort() : route.continue();
  });
  await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { if (window.__denyCopy) throw new Error('Test denial'); window.__copied = value; } } }));
  context.on('page', page => {
    page.setDefaultTimeout(12000);
    page.on('pageerror', e => report.pageErrors.push({ url: page.url(), message: e.message }));
    page.on('response', response => { if (response.url().startsWith(base.origin) && response.status() >= 400) report.missingResources.push({ url: response.url(), status: response.status() }); });
  });
};

(async () => {
  const browser = await playwright.chromium.launch({ headless: true, executablePath });
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    await prepare(context);
    const page = await context.newPage();
    await page.goto(base.href, { waitUntil: 'domcontentloaded' }); await settle(page);
    await check('Primary roles, pipeline experience and completed MSc are explicit', async () => {
      const roles = await page.locator('.hero-specialties').textContent();
      assert.equal(roles, 'Lighting TD · Compositor · Technical Artist');
      assert.match(await page.locator('#about').innerText(), /pipeline TD/i);
      assert.match(await page.locator('#education').innerText(), /Completed/);
      assert.doesNotMatch(await page.locator('.site-header').innerText(), /Available/);
    });
    await check('Visual and technical routes are visible together', async () => {
      assert.equal(await page.locator('#project-grid .project-card:visible').count(), 5);
      assert.equal(await page.locator('.technical-grid .project-card:visible').count(), 4);
      for (const href of ['raytracer.html', 'aovguard.html', 'farmflow.html', 'asset-publisher.html']) assert.equal(await page.locator(`.technical-grid a[href$="${href}"]`).count(), 1);
      assert.equal(await page.locator('#more-work').getAttribute('open'), null);
      assert.equal(await page.locator('#pipeline-lab #triforce-project:visible').count(), 1);
      assert.equal(await page.locator('#more-work [data-category~="rendering"][href="projects/raytracer.html"]').count(), 1);
    });
    await check('Featured frame opens at Venator and follows thumbnail selection', async () => {
      const activePick = page.locator('[data-carousel-pick][aria-pressed="true"]');
      assert.equal(await activePick.innerText(), 'Venator');
      await activePick.focus(); await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('.hero-image.is-active')?.dataset.projectTitle === 'Spaceship');
      assert.equal(await page.locator('[data-carousel-project]').getAttribute('href'), 'projects/spaceship.html');
      await page.locator('[data-carousel-pick="2"]').click();
      await page.waitForFunction(() => document.querySelector('[data-carousel-pick="2"]').getAttribute('aria-pressed') === 'true');
      await page.locator('[data-carousel-pick="3"]').click();
      await page.waitForFunction(() => document.querySelector('[data-carousel-pick="3"]').getAttribute('aria-pressed') === 'true');
      assert.equal(await page.locator('[data-carousel-project]').getAttribute('href'), 'projects/vi.html');
      assert.equal(await page.locator('#project-grid .vi-card').getAttribute('href'), 'projects/vi.html');
      await page.locator('[data-carousel-pick="3"]').press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('.hero-image.is-active')?.dataset.projectTitle === 'Zelda and the Master Sword');
      assert.equal(await activePick.innerText(), 'Zelda');
      assert.equal(await page.locator('[data-carousel-project]').getAttribute('href'), 'projects/zelda.html');
      assert.equal(await page.locator('[data-hero-carousel]').getAttribute('href'), 'projects/zelda.html');
      assert.equal(await page.locator('.hero-image--zelda').evaluate(el => getComputedStyle(el).objectFit), 'contain');
      await page.locator('[data-carousel-pick="4"]').press('Home');
      await page.waitForFunction(() => document.querySelector('[data-carousel-pick="0"]').getAttribute('aria-pressed') === 'true');
    });
    await check('Project arrows and Enter open the selected case study', async () => {
      await page.locator('#project-grid .project-card').first().focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), 'projects/spaceship.html');
      await Promise.all([page.waitForURL('**/projects/spaceship.html'), page.keyboard.press('Enter')]);
      await page.locator('.back-link').first().click();
      await page.waitForURL('**/index.html#work');
    });
    await check('More Work opens with Enter and filters do not hide featured work', async () => {
      const summary = page.locator('#more-work > summary'); await summary.focus(); await page.keyboard.press('Enter');
      assert.equal(await page.locator('#more-work').evaluate(e => e.open), true);
      assert.equal(await page.locator('#more-work .project-card:visible').count(), 7);
      await page.locator('#more-work [data-filter="lighting"]').click();
      assert.equal(await page.locator('#project-grid .project-card:visible').count(), 5);
      assert.equal(await page.locator('.technical-grid .project-card:visible').count(), 4);
      assert.equal(await page.locator('#more-work .project-card:visible').count(), 3);
      await page.locator('#more-work [data-filter="all"]').click();
    });
    await check('Legacy category URL exposes the same technical projects', async () => {
      await page.goto(new URL('index.html?category=pipeline#home', base).href, { waitUntil: 'domcontentloaded' }); await settle(page);
      assert.equal(await page.locator('.technical-grid .project-card:visible').count(), 4);
    });
    await check('Zelda comparison opens at final and offers keyboard, presets and touch', async () => {
      const slider = page.locator('#zelda-comparison-range');
      assert.equal(await slider.inputValue(), '100');
      await slider.press('Home'); assert.equal(await slider.getAttribute('aria-valuetext'), 'Warm key');
      await slider.press('ArrowRight'); assert.equal(await slider.inputValue(), '1');
      await page.locator('[data-shot-preset="100"]').click(); assert.equal(await slider.inputValue(), '100');
      assert.equal(await page.locator('[data-shot-stage]').evaluate(e => getComputedStyle(e).touchAction), 'pan-y');
    });
    await check('Contact email and clipboard controls have different actions', async () => {
      const area = page.locator('#contact');
      assert.match(await area.locator('a[data-email-link]').getAttribute('href'), /^mailto:Joshalexmedina@hotmail.com$/i);
      assert.equal(await area.locator('.contact-address').innerText(), 'Joshalexmedina@hotmail.com');
      const button = area.locator('[data-copy-email]'); await button.click();
      assert.equal(await page.evaluate(() => window.__copied), 'Joshalexmedina@hotmail.com');
      assert.match(await button.innerText(), /COPIED TO CLIPBOARD/);
      await page.waitForTimeout(1900); assert.equal(await button.innerText(), 'Copy email');
      await page.evaluate(() => window.__denyCopy = true); await button.click();
      assert.equal(await button.innerText(), 'Copy email'); assert.match(await page.locator('[data-copy-toast]').innerText(), /unavailable/i);
    });
    await check('Gallery keyboard close restores focus and scroll', async () => {
      await page.goto(new URL('projects/venator.html', base).href, { waitUntil: 'domcontentloaded' }); await settle(page);
      const link = page.locator('.image-detail-link').first(); await link.scrollIntoViewIfNeeded(); const before = await page.evaluate(() => scrollY); await link.click();
      const dialog = page.locator('.gallery-viewer'); assert.equal(await dialog.evaluate(e => e.open), true); assert.equal(await dialog.getAttribute('aria-label'), 'Project image gallery');
      const initial = await dialog.locator('[data-viewer-count]').innerText(); await page.keyboard.press('ArrowRight'); assert.notEqual(await dialog.locator('[data-viewer-count]').innerText(), initial);
      await page.keyboard.press('Escape'); assert.equal(await link.evaluate(e => e === document.activeElement), true); assert(Math.abs(await page.evaluate(() => scrollY) - before) < 3);
    });
    await check('Every page has working local assets, links, CV and contact', async () => {
      const resources = new Set(); const ids = new Map(); const links = [];
      for (const name of pages) {
        await page.goto(new URL(name, base).href, { waitUntil: 'domcontentloaded' });
        const data = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, title: document.title, ids: [...document.querySelectorAll('[id]')].map(e => e.id), urls: [...document.querySelectorAll('[href],[src],[poster]')].flatMap(e => ['href', 'src', 'poster'].map(k => e.getAttribute(k)).filter(Boolean)), cv: [...document.querySelectorAll('a[href$=".pdf"]')].map(e => e.href), mailto: !!document.querySelector('a[href^="mailto:"]'), roles: document.querySelector('.site-footer')?.innerText || '' }));
        assert.equal(data.h1, 1, `${name} h1 count`); assert.equal(data.lang, name === 'projects/aovguard-es.html' ? 'es' : 'en', `${name} lang`); assert.equal(new Set(data.ids).size, data.ids.length, `${name} duplicate IDs`); assert(data.cv.length, `${name} CV`); assert(data.mailto, `${name} mailto`);
        const isVi = name === 'projects/vi.html';
        const roles = isVi ? ['3D Character Animator', 'Lighting & Compositing'] : ['Lighting TD', 'Compositor', 'Technical Artist', 'Pipeline TD'];
        for (const title of roles) assert(data.roles.includes(title), name + ' footer ' + title);
        if (isVi) {
          const animationCV = '/assets/documents/Joshua_Medina_3D_Character_Animator_CV.pdf';
          for (const selector of ['#contact', '.site-footer']) {
            const href = await page.locator(selector + ' a[href$=".pdf"]').getAttribute('href');
            assert.equal(new URL(href, page.url()).pathname, animationCV);
          }
          assert.equal(await page.locator('#creditos + .next-project').count(), 1);
          assert.match(await page.locator('.credit-strip').innerText(), /I animated, lit and composited/);
        }
        ids.set(new URL(name, base).pathname, new Set(data.ids));
        for (const raw of data.urls) { const u = new URL(raw, new URL(name, base)); if (u.origin === base.origin) { links.push(new URL(u)); u.hash = ''; resources.add(u.href); } }
      }
      for (const u of links) if (u.hash && ids.has(u.pathname)) assert(ids.get(u.pathname).has(decodeURIComponent(u.hash.slice(1))), `Missing anchor ${u.href}`);
      const results = []; const urls = [...resources];
      // Check sequentially: Python's small local-server backlog can refuse bursts of HEAD requests.
      for (const url of urls) {
        try { const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15000) }); results.push({ url, status: response.status }); }
        catch (error) { results.push({ url, status: 'request failed', detail: String(error.cause || error) }); }
      }
      report.resourceResults = results;
      assert.equal(results.filter(r => r.status !== 200).length, 0, JSON.stringify(results.filter(r => r.status !== 200))); report.resourceCount = results.length;
    });
    await check('No horizontal overflow at representative widths', async () => {
      for (const width of [320, 360, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
        for (const name of pages) {
          await page.goto(new URL(name, base).href, { waitUntil: 'domcontentloaded' }); await settle(page);
          const layout = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth > innerWidth + 1 }));
          report.layouts.push({ page: name, ...layout });
          if ((width === 1440 || width === 390) && ['index.html', 'projects/vi.html', 'projects/venator.html', 'projects/aovguard.html', 'projects/aovguard-es.html', 'projects/farmflow.html', 'projects/asset-publisher.html'].includes(name)) await screenshot(page, `after-${path.basename(name, '.html')}-${width}.png`);
        }
      }
      const failed = report.layouts.filter(r => r.overflow); assert.equal(failed.length, 0, JSON.stringify(failed));
    });
    await check('200% reflow equivalent at 720 CSS px', async () => {
      await page.setViewportSize({ width: 720, height: 900 }); await page.goto(base.href, { waitUntil: 'domcontentloaded' }); await settle(page);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      report.zoom = '1440px window at 200% corresponds to 720 CSS px; tested reflow equivalent, not browser UI zoom.';
    });
    await check('Mobile menu opens, closes with Escape and returns focus', async () => {
      await page.setViewportSize({ width: 390, height: 844 }); await page.goto(base.href, { waitUntil: 'domcontentloaded' }); await settle(page);
      const button = page.locator('.menu-toggle'); await button.focus(); await page.keyboard.press('Enter'); assert.equal(await button.getAttribute('aria-expanded'), 'true');
      await page.keyboard.press('Escape'); assert.equal(await button.getAttribute('aria-expanded'), 'false'); assert.equal(await button.evaluate(e => e === document.activeElement), true);
    });
    await check('Unavailable lighting reel offers retry, the case study and a direct download', async () => {
      await page.goto(base.href + '#showreel');
      await page.locator('[data-reel-play]').click();
      await page.locator('.reel-alert').waitFor({ state:'visible' });
      assert.equal(await page.locator('.reel-alert a').getAttribute('href'),'projects/spaceship.html');
      assert(await page.locator('.reel-alert button').isVisible());
      assert.match(await page.locator('a[data-reel-link]').getAttribute('href'), /lighting-td-reel\.mp4$/);
      await screenshot(page,'lighting-reel-fallback-390.png');
    });
    await check('Lighting reel opens locally, chapter links seek and use the current project edit', async () => {
      const ctx = await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
      await prepare(ctx);
      try {
        await ctx.route('**/assets/video/lighting-td-reel.mp4', route=>route.continue());
        const p=await ctx.newPage();
        await p.goto(base.href+'#showreel');
        assert.match(await p.locator('a.hero-cv').getAttribute('href'),/Lighting_TD_CV\.pdf/);
        assert.equal(await p.locator('#reel-stage iframe').count(),0);
        await p.locator('[data-reel-play]').click();
        await p.waitForFunction(()=>document.querySelector('#reel-stage video').currentTime>0);
        assert.equal(await p.locator('#reel-stage video').evaluate(v=>v.duration),63);
        for(const t of [18,42,54,0]){
          await p.locator('[data-seconds="'+t+'"]').click();
          await p.waitForFunction(t=>{
            const v=document.querySelector('#reel-stage video');
            return !v.seeking && v.currentTime>=t && v.currentTime<t+4 &&
              document.querySelector('.chapter-seek[aria-current]')?.dataset.seconds===String(t);
          },t);
        }
        await p.keyboard.press('Space');
        await p.waitForFunction(()=>document.querySelector('#reel-stage video').paused);
        assert.equal(await p.locator('script[src*="player.vimeo.com/api/player.js"]').count(),0);
      } finally {await ctx.close();}
    });
    await check('Station passes and timecodes follow the chosen breakdown', async () => {
      await page.goto(new URL('projects/spaceship.html',base).href);
      await page.locator('[aria-controls="film-reel"]').click();
      assert.equal(await page.locator('.orbit-mobile option').count(),7);
      assert.equal(await page.locator('.orbit-list button span').last().innerText(),'00:11:08');
      await page.locator('[aria-controls="film-web"]').click();
      assert.equal(await page.locator('.orbit-mobile option').count(),11);
      assert.equal(await page.locator('.orbit-list button span').last().innerText(),'00:18:08');
      await page.locator('[data-ring="657"]').click();
      assert.equal(await page.locator('.ring-stats dd').last().innerText(),'85.15');
    });
    await check('Essential content and native More Work work without JavaScript', async () => {
      const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }); await prepare(nojs); const p = await nojs.newPage();
      await p.goto(base.href, { waitUntil: 'domcontentloaded' }); await settle(p);
      assert.equal(await p.locator('#project-grid .project-card:visible').count(), 5); assert.equal(await p.locator('.technical-grid .project-card:visible').count(), 4);
      await p.locator('[data-shot-fallback] summary').click(); assert.equal(await p.locator('[data-shot-key]').isVisible(), true);
      await p.locator('#more-work > summary').click(); assert.equal(await p.locator('#more-work .project-card:visible').count(), 7);
      assert(await p.locator('a[href^="mailto:"]:visible').count()); assert.equal(await p.locator('[data-copy-email]').isVisible(), false); assert(await p.locator('a[data-reel-link]:visible').count());
      await screenshot(p, 'after-nojs-390.png'); await nojs.close();
    });
    await context.close();
    for (const name of ['firefox', 'webkit']) { try { const extra = await playwright[name].launch({ headless: true }); report.engines[name] = 'Available (not full regression)'; await extra.close(); } catch (e) { report.engines[name] = `Unavailable: ${e.message.split('\n')[0]}`; } }
    report.engines.chromium = executablePath || 'Bundled Chromium';
    await check('No new own JavaScript exceptions or missing local resources', async () => { assert.equal(report.pageErrors.length, 0, JSON.stringify(report.pageErrors)); assert.equal(report.missingResources.length, 0, JSON.stringify(report.missingResources)); });
  } finally { await browser.close(); fs.writeFileSync(path.join(output, 'verification-report.json'), JSON.stringify(report, null, 2)); }
  console.log(JSON.stringify({ checks: report.checks, layouts: report.layouts.length, resources: report.resourceCount, engines: report.engines, screenshots: report.screenshots.length }, null, 2));
  process.exitCode = report.checks.some(c => c.status === 'FAIL') ? 1 : 0;
})().catch(error => { fs.writeFileSync(path.join(output, 'verification-report.json'), JSON.stringify({ ...report, fatal: error.message }, null, 2)); console.error(error); process.exitCode = 1; });
