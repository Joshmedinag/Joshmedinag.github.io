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
const report = { time: new Date().toISOString(), base: base.href, conditions: 'Playwright; Edge Chromium headless; reduced motion; no throttling. External media blocked. Native Lighting TD reel enabled in playback tests. Vimeo SDK mocked only for cinematography. Mobile viewport emulation, not a physical device. No field performance or full WCAG claim.', checks: [], layouts: [], pageErrors: [], missingResources: [], engines: {}, screenshots: [] };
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
    return url.origin !== base.origin || /\.mp4$/i.test(url.pathname) ? route.abort() : route.continue();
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
      assert.match(await page.locator('.hero-availability').innerText(), /United Kingdom .*Available for on-site or remote work/);
      assert.match(await page.locator('[data-start-reel]').innerText(), /3:32/);
      assert.match(await page.locator('a.hero-cv').getAttribute('href'), /Lighting_TD_CV\.pdf$/);
      assert.equal(await page.locator('a[download][href$="Lighting_TD_CV.pdf"]').count(), 1);
      assert(await page.locator('a[href*="Lighting_Artist_CV_2026.pdf"]').count() > 0);
      assert.equal(await page.locator('.hero a[href="projects/lighting.html"]').count(), 1);
      assert.equal(await page.locator('.hero a[href="#pipeline-lab"]').count(), 1);
    });
    await check('Skills list links to at least nine project examples', async () => {
      const details = page.locator('#skills');
      await details.locator('summary').click();
      assert(await details.locator('.skill-examples a:visible').count() >= 9);
      await details.locator('summary').click();
    });
    const shots = ['venator', 'spaceship', 'r2d2-lighting', 'vi', 'zelda'];
    await check('Visual and technical routes are visible together', async () => {
      assert.equal(await page.locator('#project-grid .project-card:visible').count(), shots.length);
      assert.equal(await page.locator('.technical-grid .project-card:visible').count(), 4);
      for (const href of ['raytracer.html', 'aovguard.html', 'farmflow.html', 'asset-publisher.html']) assert.equal(await page.locator(`.technical-grid a[href$="${href}"]`).count(), 1);
      assert.deepEqual(await page.locator('#project-grid .project-card').evaluateAll(cards => cards.map(a => a.getAttribute('href'))), shots.map(s => 'projects/' + s + '.html'));
      assert.equal(await page.locator('#more-work').getAttribute('open'), null);
      assert.equal(await page.locator('#pipeline-lab #triforce-project:visible').count(), 1);
      assert.equal(await page.locator('.project-card[href="projects/raytracer.html"]').count(), 1);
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
      assert.equal(await page.locator('.hero-image--zelda').evaluate(el => getComputedStyle(el).objectFit), 'contain');
      await page.locator('[data-carousel-pick="4"]').press('Home');
      await page.waitForFunction(() => document.querySelector('[data-carousel-pick="0"]').getAttribute('aria-pressed') === 'true');
    });
    await check('Touch swipe selects a frame without following its link, and a tap opens it', async () => {
      const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      try {
        await prepare(mobile);
        const p = await mobile.newPage();
        await p.goto(base.href);
        await settle(p);
        const box = await p.locator('[data-hero-carousel]').boundingBox();
        const y = Math.round(box.y + box.height / 2);
        const session = await mobile.newCDPSession(p);
        // Browser-level events let the engine cancel a gesture if touch-action is misplaced.
        for (let i = 0; i <= 8; i++) {
          const x = Math.round(box.x + box.width * (0.8 - i * 0.075));
          await session.send('Input.dispatchTouchEvent', {
            type: i === 0 ? 'touchStart' : 'touchMove', touchPoints: [{ x, y }]
          });
        }
        // Stop before lifting the finger. A synthetic fling consumes the next tap to brake.
        await p.waitForTimeout(120);
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await p.waitForFunction(() => document.querySelector('[data-carousel-pick="1"]')?.getAttribute('aria-pressed') === 'true');
        assert.equal(p.url(), base.href);
        await p.touchscreen.tap(Math.round(box.x + box.width / 2), y);
        await p.waitForURL('**/projects/spaceship.html');
      } finally {
        await mobile.close();
      }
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
      assert.equal(await page.locator('#more-work .project-card:visible').count(), 6);
      await page.locator('#more-work [data-filter="lighting"]').click();
      assert.equal(await page.locator('#project-grid .project-card:visible').count(), shots.length);
      assert.equal(await page.locator('.technical-grid .project-card:visible').count(), 4);
      assert.equal(await page.locator('#more-work .project-card:visible').count(), 3);
      await page.locator('#more-work [data-filter="all"]').click();
    });
    await check('All 15 case links are reachable by Tab with More Work open', async () => {
      await page.locator('#more-work').evaluate(el => { el.open = true; });
      const grids = page.locator('.project-grid');
      let count = 0;
      for (const grid of await grids.all()) {
        const cards = grid.locator('.project-card:visible');
        await cards.first().focus();
        for (const card of await cards.all()) {
          assert(await card.evaluate(e => document.activeElement === e), await card.getAttribute('href'));
          count++;
          await page.keyboard.press('Tab');
        }
      }
      assert.equal(count, 15);
    });
    await check('Legacy category URL exposes the same technical projects', async () => {
      await page.goto(new URL('index.html?category=pipeline#home', base).href, { waitUntil: 'domcontentloaded' }); await settle(page);
      assert.equal(await page.locator('.technical-grid .project-card:visible').count(), 4);
    });
    await check('Zelda comparison opens at final and offers keyboard, presets and touch', async () => {
      await page.goto(base.href);
      const slider = page.locator('#zelda-comparison-range');
      assert.equal(await slider.inputValue(), '100');
      await slider.press('Home'); assert.equal(await slider.getAttribute('aria-valuetext'), 'Warm key');
      const passes = page.locator('[data-shot-preset="0"]');
      assert.deepEqual(await passes.allTextContents(), ['Warm key', 'Key + fill']);
      for (const preset of await passes.all()) {
        await preset.click();
        assert.equal(await slider.getAttribute('aria-valuetext'), await preset.innerText());
      }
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
    await check('Venator shows ten comparisons with the v23 final, v22 city comparison and detail view', async () => {
      await page.goto(new URL('projects/venator.html', base).href);
      assert.equal(await page.locator('.v-story .pair').count(), 10);
      const city = page.locator('#city');
      assert.deepEqual(await city.locator('[data-pick]').allInnerTexts(), ['Earlier · v22', 'Final · v23']);
      assert.match(await city.locator('[data-pick][aria-pressed="true"]').innerText(), /v23/);
      for (const version of ['a', 'b']) {
        await city.locator('.pair-stage').press('ArrowRight');
        await city.locator('[data-pick="' + version + '"][aria-pressed="true"]').waitFor();
        assert(await city.locator('img[data-' + version + ']').isVisible());
      }
      await city.locator('[data-zoom]').click();
      await city.locator('img[data-b]').evaluate(img => img.decode());
      assert.match(await city.locator('img[data-b]').getAttribute('src'), /city-b\.webp/);
      await city.locator('[data-enlarge]').click();
      assert(await page.locator('#compare-dialog #city').isVisible());
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.activeElement.matches('#city [data-enlarge]'));
    });
    await check('R2-D2 switches eight stages, swaps sides and shows full-resolution material detail', async () => {
      await page.goto(new URL('projects/r2d2-lighting.html', base).href);
      assert.equal(await page.locator('[data-pass]').count(), 8);
      await page.locator('[data-pair="2,3"]').click();
      await page.locator('#slider').press('Home');
      await page.locator('#swap').click();
      assert.equal(await page.locator('#slider').inputValue(), '100');
      assert.equal(await page.locator('#left').inputValue(), '3');
      await page.locator('#zoom').selectOption('dome');
      assert(await page.locator('#comparison.detail-mode').isVisible());
      assert.match(await page.locator('#comparison #a').getAttribute('src'), /04\.png$/);
    });
    await check('Vi pass controls and extended and quick cuts remain usable', async () => {
      await page.goto(new URL('projects/vi.html', base).href);
      assert.equal(await page.locator('#pass-select option').count(), 13);
      await page.locator('#lights button').filter({hasText: 'Rim Light'}).click();
      await page.locator('#split').press('Home');
      assert.match(await page.locator('#split').getAttribute('aria-valuetext'), /0% Rim Light, 100% Final Comp/);
      for (const [cut, seconds] of [['quick', 20], ['extended', 30]]) {
        await page.locator('#cuts [data-cut="' + cut + '"]').click();
        assert.equal(await page.locator('#reel-time').innerText(), '00:' + seconds);
        assert.match(await page.locator('.reellinks a').first().getAttribute('download'), new RegExp(cut));
      }
    });
    await check('Zelda synchronizes three light-wrap details and 200% zoom', async () => {
      await page.goto(new URL('projects/zelda.html', base).href);
      const wipes = page.locator('#light-wrap .wipe');
      await wipes.first().press('Home');
      assert.deepEqual(await wipes.evaluateAll(list => list.map(input => input.getAttribute('aria-valuetext'))), Array(3).fill('Light wrap on'));
      await page.locator('#wrap-zoom').click();
      assert.equal(await page.locator('#wrap-zoom').getAttribute('aria-pressed'), 'true');
    });
    await check('Gallery keyboard close restores focus and scroll', async () => {
      await page.goto(new URL('projects/venator.html', base).href, { waitUntil: 'domcontentloaded' }); await settle(page);
      const link = page.locator('.image-detail-link').first(); await link.scrollIntoViewIfNeeded(); const before = await page.evaluate(() => scrollY); await link.click();
      const dialog = page.locator('.gallery-viewer'); assert.equal(await dialog.evaluate(e => e.open), true); assert.equal(await dialog.getAttribute('aria-label'), 'Project image gallery');
      const initial = await dialog.locator('[data-viewer-count]').innerText(); await page.keyboard.press('ArrowRight'); assert.notEqual(await dialog.locator('[data-viewer-count]').innerText(), initial);
      await page.keyboard.press('Escape'); assert.equal(await link.evaluate(e => e === document.activeElement), true); assert(Math.abs(await page.evaluate(() => scrollY) - before) < 3);
    });
    await check('Narrow landscape galleries keep images visible and expose caption details', async () => {
      for (const [name, width, height, label] of [['venator', 844, 390, 'Details'], ['aovguard-es', 568, 320, 'Detalles']]) {
        await page.setViewportSize({width, height});
        await page.goto(new URL('projects/' + name + '.html', base).href);
        const link = page.locator('.image-detail-link').first();
        await link.press('Enter');
        const dialog = page.locator('.gallery-viewer');
        const details = dialog.locator('[data-viewer-details]');
        assert.equal(await details.innerText(), label);
        const img = dialog.locator('.viewer-image-stage img');
        await img.evaluate(el => el.decode());
        assert((await img.boundingBox()).height > 100);
        await details.press('Enter');
        assert.equal(await details.getAttribute('aria-expanded'), 'true');
        assert(await dialog.locator('[data-viewer-title]').isVisible());
        if (name === 'aovguard-es') assert.match(await dialog.locator('[data-viewer-description]').innerText(), /144 fotogramas/);
        await page.keyboard.press('Escape');
        if (await dialog.isVisible()) await page.keyboard.press('Escape');
        assert(await link.evaluate(el => el === document.activeElement));
      }
    });
    await check('The whole frame opens the selected shot with one focusable project link', async () => {
      for (const [index, file] of shots.entries()) {
        await page.setViewportSize({width: index % 2 ? 390 : 1366, height: 768});
        await page.goto(base.href);
        const button = page.locator('[data-carousel-pick]').nth(index);
        await button.click();
        await page.waitForFunction(i => document.querySelectorAll('[data-carousel-pick]')[i].getAttribute('aria-pressed') === 'true', index);
        assert.equal(await page.locator('.hero-artwork a').count(), 1);
        assert.equal(await page.locator('[data-carousel-index]').textContent(), '0' + (index + 1));
        await page.locator('#featured-frame').scrollIntoViewIfNeeded();
        const rect = await page.locator('#featured-frame').boundingBox();
        await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
        await page.waitForURL('**/projects/' + file + '.html');
      }
    });
    await check('Logo dismisses the mobile menu and restores scrolling from Contact', async () => {
      await page.setViewportSize({width: 390, height: 844});
      await page.goto(new URL('index.html#contact', base).href);
      await page.locator('.menu-toggle').click();
      await page.locator('.site-header .wordmark').click();
      await page.waitForURL('**#home');
      await page.waitForFunction(() => scrollY < 10 && !document.querySelector('.navigation .active'));
      assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
      assert.equal(await page.locator('.navigation').isVisible(), false);
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).overflow === 'hidden'), false);
      assert(await page.locator('[data-start-reel]').evaluate(el => el.getBoundingClientRect().bottom < innerHeight));
    });
    await check('Every page has working local assets, links, CV and contact', async () => {
      const resources = new Set(); const ids = new Map(); const links = [];
      for (const name of pages) {
        await page.goto(new URL(name, base).href, { waitUntil: 'domcontentloaded' });
        const data = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, title: document.title, ids: [...document.querySelectorAll('[id]')].map(e => e.id), urls: [document, ...Array.from(document.querySelectorAll('template'), t => t.content)].flatMap(scope => [
          ...[...scope.querySelectorAll('[href],[src],[poster],[data-poster],[data-full],[data-detail],[data-thumb],[data-preview]')].flatMap(e => ['href', 'src', 'poster', 'data-poster', 'data-full', 'data-detail', 'data-thumb', 'data-preview'].map(k => e.getAttribute(k)).filter(Boolean)),
          ...[...scope.querySelectorAll('[srcset]')].flatMap(e => e.getAttribute('srcset').split(',').map(s => s.trim().split(/\s+/)[0]))
        ]), cv: [...document.querySelectorAll('a[href$=".pdf"]')].map(e => e.href), mailto: !!document.querySelector('a[href^="mailto:"]'), roles: document.querySelector('.site-footer')?.innerText || '' }));
        assert.equal(data.h1, 1, `${name} h1 count`); assert.equal(data.lang, name === 'projects/aovguard-es.html' ? 'es' : 'en', `${name} lang`); assert.equal(new Set(data.ids).size, data.ids.length, `${name} duplicate IDs`); assert(data.cv.some(href => /_CV(_2026)?\.pdf$/.test(href)), `${name} CV`); assert(data.mailto, `${name} mailto`);
        if (name !== '404.html') {
          const contact = await page.locator('#contact').innerText();
          assert.match(contact, data.lang === 'es' ? /Reino Unido .*Disponible/ : /United Kingdom .*Available/);
          assert.equal(await page.locator('.navigation a[href="#contact"]').count(), 1, name + ' header contact link');
        }
        const isVi = name === 'projects/vi.html';
        const roles = isVi ? ['3D Character Animator', 'Lighting & Compositing'] : ['Lighting TD', 'Compositor', 'Technical Artist', 'Pipeline TD'];
        for (const title of roles) assert(data.roles.includes(title), name + ' footer ' + title);
        if (isVi) {
          const animationCV = '/assets/documents/Joshua_Medina_3D_Character_Animator_CV.pdf';
          for (const selector of ['#contact', '.site-footer']) {
            const href = await page.locator(selector + ' a[href$=".pdf"]').getAttribute('href');
            assert.equal(new URL(href, page.url()).pathname, animationCV);
          }
          assert(await page.locator('#creditos').evaluate(credits =>
            !!(credits.compareDocumentPosition(document.querySelector('main .next-project')) & Node.DOCUMENT_POSITION_FOLLOWING)));
          assert.equal(await page.locator('main .next-project').getAttribute('href'), 'zelda.html');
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
          if ((width === 1440 || width === 390) && ['index.html', ...shots.map(project => 'projects/' + project + '.html'), 'projects/aovguard.html', 'projects/aovguard-es.html', 'projects/farmflow.html', 'projects/asset-publisher.html'].includes(name)) await screenshot(page, `after-${path.basename(name, '.html')}-${width}.png`);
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
    await check('Unavailable lighting reel offers retry, Vimeo and a direct MP4 link', async () => {
      await page.setViewportSize({width: 390, height: 844});
      await page.goto(base.href + '#showreel');
      await page.locator('[data-reel-play]').click();
      await page.locator('.reel-alert').waitFor({ state:'visible' });
      assert.equal(await page.locator('.reel-alert a').getAttribute('href'),'https://vimeo.com/1259070680');
      assert(await page.locator('.reel-alert button').isVisible());
      assert.match(await page.locator('a[data-reel-link]').getAttribute('href'), /lighting-td-reel\.mp4\?v=dec26$/);
      await screenshot(page,'lighting-reel-fallback-390.png');
    });
    await check('Lighting reel opens locally, chapter links seek and use the current project edit', async () => {
      const ctx = await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
      await prepare(ctx);
      try {
        await ctx.route(new URL('assets/video/lighting-td-reel.mp4?v=dec26', base).href, route => route.continue());
        const p=await ctx.newPage();
        let requests = 0;
        p.on('request', req => { if (new URL(req.url()).pathname.endsWith('/lighting-td-reel.mp4')) requests++; });
        await p.goto(base.href);
        const hero = p.locator('[data-start-reel]');
        const box = await hero.boundingBox();
        assert(box.y + box.height < p.viewportSize().height);
        assert.equal(requests, 0, 'video bytes requested before interaction');
        assert.match(await p.locator('a.hero-cv').getAttribute('href'),/Lighting_TD_CV\.pdf/);
        assert.equal(await p.locator('#reel-stage iframe').count(),0);
        assert.deepEqual(await p.locator('.chapter-study').evaluateAll(links => links.map(a => a.getAttribute('href'))),
          ['projects/spaceship.html', 'projects/venator.html', 'projects/vi.html', 'projects/zelda.html',
           'projects/r2d2-lighting.html', 'projects/snow-environment.html', 'projects/norwegian-lakeside.html']);
        const times = [0, 18.452, 58.292, 77.378, 93.06, 108.042, 120.02, 128.796, 137.905, 156.49, 178.312, 198.95];
        assert.deepEqual(await p.locator('.chapter-seek').evaluateAll(links => links.map(a => Number(a.dataset.seconds))),times);
        for (const selector of ['.reel-links a:first-child','[data-profile="vimeo"]']) {
          assert.equal(await p.locator(selector).getAttribute('href'),'https://vimeo.com/1259070680');
        }
        await hero.click();
        await p.waitForURL('**#showreel');
        await p.waitForFunction(()=>document.querySelector('#reel-stage video').currentTime>0);
        const video = p.locator('#reel-stage video');
        assert(Math.abs(await video.evaluate(v => v.duration) - 212.479) < 0.01);
        assert.equal(await video.evaluate(v => v.muted), false);
        await p.waitForFunction(() => document.querySelector('#reel-stage track').readyState === 2);
        assert.deepEqual(await video.evaluate(v => Array.from(v.textTracks[0].cues, cue => cue.startTime)),times);
        for(const t of [...times.slice(1),0]){
          await p.locator('[data-seconds="'+t+'"]').click();
          await p.waitForFunction(t=>{
            const v=document.querySelector('#reel-stage video');
            return !v.seeking && v.currentTime>=t && v.currentTime<t+4 &&
              document.querySelector('.chapter-seek[aria-current]')?.dataset.seconds===String(t);
          },t);
          const current = p.locator('.chapter-seek[aria-current]');
          assert.equal(await p.locator('.reel-credit strong').innerText(),await current.locator('.chapter-name').innerText());
          assert.equal(await p.locator('.reel-credit span').innerText(),await current.getAttribute('data-credit'));
        }
        await p.keyboard.press('Space');
        await p.waitForFunction(()=>document.querySelector('#reel-stage video').paused);
        const theater = p.locator('[data-theater-toggle]');
        await theater.click();
        assert.equal(await theater.getAttribute('aria-pressed'), 'true');
        await p.keyboard.press('Escape');
        assert.equal(await theater.getAttribute('aria-pressed'), 'false');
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
      for (const study of ['rings', 'grade']) {
        const panel = page.locator('[data-compare="' + study + '"]');
        const range = panel.locator('input[type="range"]');
        await range.press('Home');
        assert.match(await range.getAttribute('aria-valuetext'), /^0% .*100% /);
        await panel.getByRole('button', {name:'Split'}).click();
        assert.equal(await range.inputValue(), '50');
      }
    });
    await check('Cinematography Vimeo reel recovers from blocked SDK and failed iframe without clipping', async () => {
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({width, height: 640});
        const file = 'projects/cinematography.html';
        const sdk = 'https://player.vimeo.com/api/player.js';
        if (width === 360) await page.route(sdk, route => route.fulfill({ contentType: 'application/javascript', body: 'window.Vimeo={Player:class{on(){} ready(){return Promise.reject(new Error("Frame error"))}}};' }));
        await page.goto(new URL(file, base).href);
        const stage = page.locator('[data-vimeo-stage]').first();
        assert.equal(await stage.locator('iframe').count(), 0);
        await stage.locator('[data-reel-play]').press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-vimeo-stage]').dataset.vimeoStatus === 'unavailable');
        const link = stage.locator('[data-vimeo-fallback] a');
        assert.equal(await link.getAttribute('href'), 'https://vimeo.com/1230422221');
        assert(await link.evaluate(a => a === document.activeElement));
        assert.equal(await stage.locator('iframe').count(), 0);
        assert(await stage.evaluate(el => {
          const frame = el.getBoundingClientRect();
          return [...el.querySelectorAll('[data-vimeo-fallback] p, [data-vimeo-fallback] a')].every(child => {
            const r = child.getBoundingClientRect();
            return r.height && r.top >= frame.top - 1 && r.left >= frame.left - 1 && r.bottom <= frame.bottom + 1 && r.right <= frame.right + 1;
          });
        }), file + ' fallback, ' + width);
        await screenshot(page, 'blocked-' + path.basename(file, '.html') + '-' + width + '.png');
        if (width === 360) await page.unroute(sdk);
      }
    });
    await check('Vimeo mocked handshake: one player, poster until ready', async () => {
      const mock = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await prepare(mock);
      await mock.route('https://player.vimeo.com/api/player.js', route => route.fulfill({ contentType: 'application/javascript', body: 'window.Vimeo={Player:class{on(){}ready(){return new Promise(r=>setTimeout(r,500))}getVideoTitle(){return Promise.resolve("Test reel")}play(){return Promise.resolve()}pause(){return Promise.resolve()}getPaused(){return Promise.resolve(true)}getCurrentTime(){return Promise.resolve(0)}setCurrentTime(){return Promise.resolve()}requestFullscreen(){return Promise.resolve()}}};' }));
      await mock.route('https://player.vimeo.com/video/**', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mock player</title><p>Test player</p>' }));
      const p = await mock.newPage(); let requests = 0; p.on('request', r => { if (r.url().includes('vimeo.com')) requests++; });
      await p.goto(new URL('projects/cinematography.html', base).href);
      const stage = p.locator('[data-vimeo-stage]');
      assert.equal(requests, 0);
      assert.equal(await p.locator('.cinematography-gallery .image-detail-link').count(), 14);
      const play = stage.locator('[data-reel-play]');
      await play.click();
      assert.match(await stage.locator('iframe').getAttribute('src'), /1230422221.*autoplay=1/);
      assert.equal(await stage.locator('[data-reel-poster]').isVisible(), true);
      await play.evaluate(el => el.click());
      await p.waitForFunction(() => document.querySelector('[data-vimeo-stage]').dataset.vimeoStatus === 'ready'); assert.equal(await stage.locator('iframe').count(), 1); assert.equal(await stage.locator('[data-reel-poster]').isVisible(), false);
      assert.equal(await p.locator('script[src*="player.vimeo.com/api/player.js"]').count(), 1); await mock.close();
    });
    await check('Essential content and native More Work work without JavaScript', async () => {
      const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }); await prepare(nojs); const p = await nojs.newPage();
      await p.goto(base.href, { waitUntil: 'domcontentloaded' }); await settle(p);
      assert.equal(await p.locator('#project-grid .project-card:visible').count(), shots.length);
      assert.equal(await p.locator('.technical-grid .project-card:visible').count(), 4);
      await p.locator('[data-shot-fallback] summary').click();
      assert.equal(await p.locator('[data-shot-fallback] img:visible').count(), 2);
      await p.locator('#more-work > summary').click(); assert.equal(await p.locator('#more-work .project-card:visible').count(), 6);
      assert(await p.locator('a[href^="mailto:"]:visible').count()); assert.equal(await p.locator('[data-theater-toggle]').isVisible(), false);
      assert.equal(await p.locator('[data-copy-email]').isVisible(), false); assert(await p.locator('a[data-reel-link]:visible').count());
      assert(await p.locator('#reel-stage video[controls]').isVisible());
      assert.equal(await p.locator('.chapter-seek[href*="#t="]').count(), 12);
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
