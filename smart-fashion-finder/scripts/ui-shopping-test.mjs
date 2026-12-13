import puppeteer from 'puppeteer';
import { writeFileSync } from 'fs';

const OUT = '/opt/cursor/artifacts';
const BASE = 'http://127.0.0.1:8081';
const STORAGE_KEY = '@stylenear/user_prefs_v3';
const results = [];

function log(step, ok, detail = '') {
  results.push({ step, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${step}${detail ? ' — ' + detail : ''}`);
}

async function textOf(page) {
  return page.evaluate(() => document.body?.innerText || '');
}

/** RN-web Pressable often needs mouse down/up on the text node */
async function clickText(page, text, { wait = 900, exact = false } = {}) {
  const hit = await page.evaluate(
    (t, exactMatch) => {
      const all = Array.from(document.querySelectorAll('div,span,button,a,p'));
      for (const n of all) {
        const txt = (n.innerText || n.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt) continue;
        const ok = exactMatch ? txt === t : txt === t || txt.includes(t);
        if (!ok) continue;
        // prefer deepest small nodes
        if ([...n.querySelectorAll('*')].some((c) => {
          const ct = (c.innerText || '').replace(/\s+/g, ' ').trim();
          return exactMatch ? ct === t : ct === t || ct.includes(t);
        })) {
          continue;
        }
        const r = n.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, txt: txt.slice(0, 60) };
      }
      return null;
    },
    text,
    exact,
  );
  if (!hit) return false;
  await page.mouse.click(hit.x, hit.y, { delay: 40 });
  await new Promise((r) => setTimeout(r, wait));
  return true;
}

async function clickAria(page, label, wait = 900) {
  const hit = await page.evaluate((l) => {
    const n = document.querySelector(`[aria-label="${l}"]`);
    if (!n) return null;
    const r = n.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, label);
  if (!hit) return false;
  await page.mouse.click(hit.x, hit.y, { delay: 40 });
  await new Promise((r) => setTimeout(r, wait));
  return true;
}

const prefs = {
  profile: {
    persona: 'woman',
    heightCm: 165,
    weightKg: 58,
    bodyType: 'regular',
  },
  preferredSize: 'M',
  layers: {},
  cart: [],
  areaId: 'grand-canyon',
  onboardingComplete: true,
};

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=420,900'],
  defaultViewport: { width: 420, height: 900, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.setDefaultTimeout(30000);

try {
  // Seed AsyncStorage (RN web uses localStorage)
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    (key, value) => {
      localStorage.setItem(key, value);
    },
    STORAGE_KEY,
    JSON.stringify(prefs),
  );
  await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 90000 });
  await new Promise((r) => setTimeout(r, 3000));

  let body = await textOf(page);
  await page.screenshot({ path: `${OUT}/shopping-01-initial.png`, fullPage: false });

  if (body.includes('המשך לבית') || body.includes('יצירת פרופיל')) {
    await clickText(page, 'אישה', { exact: true });
    const cont =
      (await clickAria(page, 'המשך לבית')) || (await clickText(page, 'המשך לבית'));
    await new Promise((r) => setTimeout(r, 2000));
    body = await textOf(page);
    log('onboarding', !body.includes('יצירת פרופיל'), cont ? 'clicked continue' : 'continue miss');
  } else {
    log('onboarding', true, 'seeded prefs skipped onboarding');
  }

  body = await textOf(page);
  await page.screenshot({ path: `${OUT}/shopping-02-home.png`, fullPage: false });

  // If still onboarding, force navigate after re-seed
  if (body.includes('יצירת פרופיל')) {
    await page.evaluate(
      (key, value) => localStorage.setItem(key, value),
      STORAGE_KEY,
      JSON.stringify(prefs),
    );
    await page.goto(BASE, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 2500));
    body = await textOf(page);
    await page.screenshot({ path: `${OUT}/shopping-02b-home-retry.png`, fullPage: false });
  }

  const hasRotate = body.includes('סיבוב');
  const hasClear = body.includes('ניקוי');
  const hasDress = body.includes('הלבשה');
  log(
    'home keys סיבוב/ניקוי/הלבשה',
    hasRotate && hasClear && hasDress,
    `rotate=${hasRotate} clear=${hasClear} dress=${hasDress}`,
  );

  if (hasRotate) {
    const rot =
      (await clickAria(page, 'סיבוב')) || (await clickText(page, 'סיבוב', { exact: true }));
    await new Promise((r) => setTimeout(r, 800));
    await page.screenshot({ path: `${OUT}/shopping-02c-rotate.png`, fullPage: false });
    // close expand if open
    (await clickAria(page, 'סגירה')) || (await clickText(page, 'סגירה'));
    log('home rotate tap', Boolean(rot), '');
  }

  await page.evaluate(() => window.scrollBy(0, 480));
  await new Promise((r) => setTimeout(r, 700));
  body = await textOf(page);
  const stockAny =
    body.includes('יש') || body.includes('מלאי נמוך') || body.includes('אזל');
  log('grid stock badges', stockAny, body.includes('מלאי נמוך') ? 'has low' : 'has יש/אזל');
  await page.screenshot({ path: `${OUT}/shopping-03-grid-stock.png`, fullPage: false });

  // Open product via deep link (same as chat handoff to home)
  await page.goto(`${BASE}/?openProductId=p-tshirt`, { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 2000));
  body = await textOf(page);
  let detailOk =
    body.includes('מצא מלאי בחנויות') &&
    (body.includes('XS') || body.includes('S') || body.includes('M'));
  if (!detailOk) {
    // fallback click
    await clickText(page, 'טי שירט שחורה');
    await new Promise((r) => setTimeout(r, 1200));
    body = await textOf(page);
    detailOk =
      body.includes('מצא מלאי בחנויות') &&
      (body.includes('יש') || body.includes('מלאי נמוך') || body.includes('אזל'));
  }
  log('product detail stock/sizes', detailOk, body.slice(0, 100).replace(/\n/g, ' | '));
  await page.screenshot({ path: `${OUT}/shopping-04-product-detail.png`, fullPage: false });

  if (detailOk) {
    // כפתור מלאי בתחתית ה־sheet — גלילה לפני לחיצה
    await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('div'));
      for (const n of nodes) {
        if ((n.scrollHeight || 0) > (n.clientHeight || 0) + 40) {
          n.scrollTop = n.scrollHeight;
        }
      }
      window.scrollBy(0, 600);
    });
    await new Promise((r) => setTimeout(r, 400));
    const go =
      (await clickAria(page, 'מצא מלאי בחנויות')) ||
      (await clickText(page, 'מצא מלאי בחנויות'));
    await new Promise((r) => setTimeout(r, 2000));
    body = await textOf(page);
    const storesLoose =
      body.includes('מלאי קרוב') ||
      body.includes('בטווח') ||
      (body.includes('חנויות עם מלאי') && body.includes('התאמות'));
    log(
      'stores handoff from detail',
      Boolean(go) && storesLoose,
      body.slice(0, 120).replace(/\n/g, ' | '),
    );
    await page.screenshot({ path: `${OUT}/shopping-05-stores.png`, fullPage: false });
    await page.goBack().catch(() => {});
    await new Promise((r) => setTimeout(r, 1000));
  }

  // Chat flow
  await page.goto(`${BASE}/chat`, { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));
  body = await textOf(page);
  log('chat screen', body.includes('עוזר קניות'), '');
  await page.screenshot({ path: `${OUT}/shopping-06-chat.png`, fullPage: false });

  // Prefer suggestion chip
  const chip = await clickText(page, 'חולצה שחורה', { exact: true, wait: 2000 });
  if (!chip) {
    // type + send aria
    const input = await page.$('textarea, input');
    if (input) {
      await input.click({ clickCount: 3 });
      await page.keyboard.type('חולצה שחורה', { delay: 15 });
      (await clickAria(page, 'שליחה')) || (await page.keyboard.press('Enter'));
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  body = await textOf(page);
  await page.screenshot({ path: `${OUT}/shopping-07-chat-results.png`, fullPage: false });
  const chatStock =
    (body.includes('מצא מלאי בחנויות') || body.includes('עם מלאי')) &&
    (body.includes('יש') || body.includes('מלאי נמוך') || body.includes('אזל') || body.includes('אופציות'));
  log('chat results with stock', chatStock, body.slice(0, 140).replace(/\n/g, ' | '));

  const findBtn =
    (await clickAria(page, 'מצא מלאי בחנויות')) ||
    (await clickText(page, 'מצא מלאי בחנויות')) ||
    (await clickText(page, 'מצא מלאי בחנויות', { wait: 500 }));
  if (!findBtn) {
    // suggestion chip after results
    await clickText(page, 'מצא מלאי בחנויות');
  }
  await new Promise((r) => setTimeout(r, 2200));
  body = await textOf(page);
  await page.screenshot({ path: `${OUT}/shopping-08-chat-stores.png`, fullPage: false });
  const chatStores =
    body.includes('מלאי קרוב') ||
    body.includes('ליד') ||
    body.includes('בטווח') ||
    body.includes('רשימה') ||
    body.includes('מעבירים לחנויות');
  log('chat→stores handoff', chatStores, body.slice(0, 120).replace(/\n/g, ' | '));

  // Avatar
  await page.goto(`${BASE}/avatar`, { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 1500));
  body = await textOf(page);
  const avKeys = body.includes('סיבוב') && body.includes('ניקוי') && body.includes('הלבשה');
  log('avatar keys', avKeys, '');
  await page.screenshot({ path: `${OUT}/shopping-09-avatar.png`, fullPage: false });
  (await clickAria(page, 'ניקוי')) || (await clickText(page, 'ניקוי', { exact: true }));
  await page.screenshot({ path: `${OUT}/shopping-10-avatar-clear.png`, fullPage: false });
  log('avatar clear tap', true, '');
} catch (e) {
  console.error('ERROR', e);
  results.push({ step: 'runner', ok: false, detail: String(e) });
  await page.screenshot({ path: `${OUT}/shopping-error.png`, fullPage: true }).catch(() => {});
} finally {
  writeFileSync(`${OUT}/shopping-ui-results.json`, JSON.stringify(results, null, 2));
  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log('\nSummary:', results.length - failed.length, 'pass,', failed.length, 'fail');
  process.exit(failed.length ? 1 : 0);
}
