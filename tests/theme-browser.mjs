import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH ? pathToFileURL(`${process.env.PLAYWRIGHT_MODULE_PATH}/index.mjs`).href : 'playwright');
const origin = process.env.BROWSER_ORIGIN || 'http://127.0.0.1:3017';
const output = process.env.THEME_ARTIFACT_DIR || 'test-results/themes';
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const errors = [], results = [];
const api = process.env.STRAPI_API_URL || 'https://api.omerali.dev';
// Every project comes from the CMS.
const projects = Object.fromEntries(await Promise.all(['en', 'ar'].map(async locale => [locale, (await (await fetch(`${api}/api/projects?locale=${locale}&populate=technologies&sort=displayOrder:asc`)).json()).data])));
const slugs = Object.fromEntries(Object.entries(projects).map(([locale, list]) => [locale, list.map(p => p.slug)]));
await fs.mkdir(output, { recursive: true });
try {
  for (const theme of ['dark', 'light']) for (const locale of ['en', 'ar']) {
    const context = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__portfolioCLS = 0;
      new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__portfolioCLS += entry.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error' && /hydrat|mismatch/i.test(message.text())) errors.push(message.text()); });
    let releaseScripts;
    const scriptsReady = new Promise(resolve => { releaseScripts = resolve; });
    await page.route('**/*.js', async route => { await scriptsReady; await route.continue(); });
    await page.goto(`${origin}/${locale}`, { waitUntil: 'commit' });
    await page.locator('#projects .project-preview').first().waitFor();
    await page.waitForFunction(() => document.querySelector('.theme-toggle') && !localStorage.getItem('theme'));
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    assert.equal(await page.locator('.theme-toggle svg:visible').getAttribute('class'), theme === 'dark' ? 'theme-moon' : 'theme-sun');
    // Live OS changes affect System only, without a reload.
    const opposite = theme === 'dark' ? 'light' : 'dark';
    await page.emulateMedia({ colorScheme: opposite });
    releaseScripts();
    await page.waitForFunction(t => document.documentElement.dataset.theme === t, opposite);
    await page.unroute('**/*.js');
    await page.locator('.theme-toggle').click();
    await page.emulateMedia({ colorScheme: opposite });
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('.skip-link').evaluate(el => el === document.activeElement), true);
    for (const path of ['/favicon.ico', '/icon.svg', '/apple-icon.png']) assert.equal((await context.request.get(`${origin}${path}`)).status(), 200);
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`${origin}/${locale}`, { waitUntil: 'domcontentloaded' });
      await page.locator('#projects .project-preview').first().waitFor();
      assert.equal(await page.locator('#projects .project-preview').count(), slugs[locale].length);
      assert.equal(await page.locator('.capability-row').count(), 6);
      assert.equal(await page.locator('.career-entry').count(), 7);
      assert.equal(await page.locator('#contact a[data-method=linkedin]').getAttribute('href'), 'https://www.linkedin.com/in/omeraliabdallh');
      assert.equal(await page.locator('html').getAttribute('dir'), locale === 'ar' ? 'rtl' : 'ltr');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${theme}/${locale}/${width} homepage overflow`);
      await page.locator('.site-header .monogram').waitFor();
      assert.equal(await page.locator('.hero-copy').evaluate(el => getComputedStyle(el).animationName), 'none');
      assert.ok(await page.evaluate(() => window.__portfolioCLS < .1), `${theme}/${locale}/${width} layout shift`);
      const palette = await page.evaluate(() => {
        const color = name => { const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return /^#[\da-f]{3}$/i.test(value) ? `#${value.slice(1).split('').map(c => c + c).join('')}` : value; };
        return { bg: color('--bg'), surface: color('--surface'), brand: color('--brand'), accent: color('--accent') };
      });
      assert.equal(palette.bg, theme === 'dark' ? '#09090b' : '#f7f8f7');
      assert.equal(palette.surface, theme === 'dark' ? '#131316' : '#ffffff');
      assert.equal(palette.brand, theme === 'dark' ? '#34d399' : '#10b981');
      assert.equal(palette.accent, theme === 'dark' ? '#4ade80' : '#047857');
      if ([360, 1440].includes(width)) {
        await page.screenshot({ path: `${output}/${theme}-${locale}-${width}.png`, fullPage: true });
        await page.screenshot({ path: `${output}/${theme}-${locale}-${width}-hero.png` });
      }
      if (width === 360) {
        await page.locator('.menu-toggle').click();
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
        assert.equal(await page.locator('.menu-toggle').evaluate(el => el === document.activeElement), true);
        await page.locator('.menu-toggle').click();
        assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'true');
        await page.locator('#main-nav a').nth(1).click();
        assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
      }
      assert.equal(await page.locator('.site-header').evaluate(el => getComputedStyle(el).position), 'sticky');
      assert.equal(await page.locator('.monogram').count(), 2);
      assert.equal(await page.locator('#contact a[data-method=github]').getAttribute('href'), 'https://github.com/omeralis');
      for (const key of ['email', 'phone', 'whatsapp']) assert.equal(await page.locator(`#contact [data-method=${key}]`).getAttribute('aria-disabled'), null);
      await page.locator('#contact').evaluate(el => el.scrollIntoView({ block: 'start' }));
      await page.waitForFunction(() => document.querySelector('#main-nav a[aria-current]')?.getAttribute('href')?.endsWith('#contact'));
      await page.goto(`${origin}/${locale}/projects`, { waitUntil: 'domcontentloaded' });
      await page.locator('.project-preview').first().waitFor();
      assert.equal(await page.locator('.project-preview').count(), slugs[locale].length);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      for (const slug of slugs[locale]) {
        assert.equal((await page.goto(`${origin}/${locale}/projects/${slug}`, { waitUntil: 'domcontentloaded' })).status(), 200);
        await page.locator('.case-heading h1').waitFor();
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        assert.equal(await page.locator('.case-heading .project-technologies li').count(), projects[locale].find(p => p.slug === slug).technologies.length);
        if (slug === 'grc-platform' && width === 360) await page.screenshot({ path: `${output}/${theme}-${locale}-detail-mobile.png`, fullPage: true });
      }
      results.push({ theme, locale, width, home: true, listing: slugs[locale].length, details: slugs[locale].length });
    }
    await page.locator('.theme-toggle').click();
    assert.equal(await page.evaluate(() => localStorage.getItem('theme')), null);
    assert.equal(await page.locator('html').getAttribute('data-theme'), opposite);
    await context.close();
  }
  assert.deepEqual(errors, []);
  const report = { origin, results, themePersistence: true, systemPreferenceChanges: true, keyboardAndReducedMotion: true, iconsLoaded: true, layoutShiftBelowPointOne: true, hydrationErrors: errors };
  await fs.writeFile(`${output}/verification.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally { await browser.close(); }
