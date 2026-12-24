async page => {
  const local = new URL(page.url());
  if (!['localhost', '127.0.0.1'].includes(local.hostname)) throw Error('Open the local web app first');
  const site = new URL('../', local);
  const checks = [];
  const check = (v, message) => { if (!v) throw Error(message); checks.push(message); };
  for (const locale of ['es-ES', 'en-US']) {
    const context = await page.context().browser().newContext({locale, viewport: {width:320,height:568}});
    const app = await context.newPage();
    app.setDefaultTimeout(5000);
    const errors = [];
    app.on('pageerror', e => errors.push(e.name));
    await app.route('https://api.github.com/**', route => route.abort());
    try {
      const language = locale.slice(0,2);
      const alternate = language === 'en' ? 'es' : 'en';
      const choose = lang => app.locator('[data-language=' + lang + ']').click();
      const click = selector => app.locator(selector).click();
      const lang = () => app.getAttribute('html','lang');
      const fits = () => app.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      await app.goto(site.href);
      check(await lang() === language, locale + ' follows the browser language');
      for (const width of [320, 390, 701, 768, 960, 1280]) {
        await app.setViewportSize({width,height:800});
        check(await fits(), locale + ' home fits at ' + width);
      }
      await choose(alternate);
      await app.locator('.phone img').evaluate(img => img.decode());
      check(await app.evaluate(l => {
        const copy = window.BRUJULA_TRANSLATIONS[l];
        return document.title === copy.title &&
          document.querySelector('.phone img').getAttribute('src') === (l === 'es' ? 'app-preview.png' : 'app-preview-en.png') &&
          [...document.querySelectorAll('[data-i18n]')].every(e => e.textContent === copy[e.dataset.i18n]) &&
          [...document.querySelectorAll('[data-i18n-aria]')].every(e => e.getAttribute('aria-label') === copy[e.dataset.i18nAria]);
      }, alternate), locale + ' switches page, screenshot, metadata and accessibility labels together');
      await app.setViewportSize({width:320,height:568});
      await click('footer [href="privacy.html"]');
      await app.locator('#policy-title').waitFor();
      check(await lang() === alternate && await fits(), locale + ' privacy page keeps language and fits');
      await click('#policy-back');
      await app.locator('.hero-actions').waitFor();
      await click('.hero-actions [href="web-app/"]');
      await app.locator('[data-tab=notes]').waitFor();
      check(await lang() === alternate && await fits(), locale + ' web app remembers the site choice');
      await click('#offline-access');
      check(await app.innerText('#offline-title') === (alternate === 'es' ? 'Acceso sin conexión' : 'Offline access'),
        locale + ' offline instructions follow the current language');
      await click('#offline-access');
      await click('[data-tab=notes]');
      await click('[data-note=health]');
      await app.fill('#area-note','An unchanged note.');
      await click('#done');
      await click('#settings');
      await click('[data-lang=' + language + ']');
      check(await lang() === language && await app.getAttribute('[data-lang=' + language + ']','aria-pressed') === 'true',
        locale + ' app choice is exposed to screen readers');
      await click('#privacy-policy');
      check(await app.innerText('#sheet-title') === (language === 'es' ? 'Política de privacidad' : 'Privacy policy') &&
        await app.locator('#sheet').evaluate(s => s.scrollWidth <= s.clientWidth + 1),
        locale + ' offline policy follows the app language without overflowing');
      await click('[data-close]');
      await click('[data-note=health]');
      check(await app.inputValue('#area-note') === 'An unchanged note.', locale + ' never translates a personal note');
      await click('#done');
      await app.evaluate(() => {
        const state = JSON.parse(localStorage.getItem('brujula-state-v1'));
        for (const id of Object.keys(state.draft.scores)) state.draft.scores[id] = 6;
        window.restoreBackup(JSON.stringify(state));
      });
      await click('#confirm');
      await click('[data-tab=wheel]');
      const titles = {en: 'My check-in', es: 'Mi evaluación'};
      for (const title of ['', titles[language]]) {
        await click('#save-check-in');
        await app.fill('#check-in-title', title);
        await click('#confirm-save');
      }
      await click('#settings');
      await click('[data-lang=' + alternate + ']');
      await click('[data-close]');
      await click('[data-tab=history]');
      const headings = await app.locator('.history-open h3').allTextContents();
      check(headings[0] === titles[language] && headings[1] === titles[alternate],
        locale + ' translates an automatic check-in title and preserves an identical handwritten one');
      await click('#settings');
      await click('[data-lang=' + language + ']');
      await click('[data-close]');
      await app.goto(site.href);
      await app.locator('.language-switch:not([hidden])').waitFor();
      check(await lang() === language, locale + ' the website remembers the app language');
      check(errors.length === 0, locale + ' has no uncaught localization errors');
    } finally { await context.close(); }
  }
  return checks;
}
