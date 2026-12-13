/** Retest failing checks 4 (sneakers) + 9 (white/black) + rotate 10 after asset fixes */
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const OUT = '/opt/cursor/artifacts';
const BASE = 'http://127.0.0.1:8081';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];
const say = (m) => { console.log(m); log.push(m); };

const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: '/usr/local/bin/google-chrome',
  args: ['--no-sandbox','--disable-setuid-sandbox','--window-size=430,920','--disable-dev-shm-usage'],
  defaultViewport: { width: 430, height: 920, deviceScaleFactor: 2 },
});
const page = await browser.newPage();
page.setDefaultTimeout(60000);

async function scrollTop() {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    for (const n of document.querySelectorAll('*')) {
      if (n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 40) n.scrollTop = 0;
    }
  });
  await sleep(350);
}

async function shot(name) {
  await scrollTop();
  await sleep(250);
  const p = path.join(OUT, name);
  await page.screenshot({ path: p, fullPage: false });
  say(`SHOT ${p}`);
}

async function clickExact(text) {
  await page.evaluate((t) => {
    const nodes = Array.from(document.querySelectorAll('*'));
    const el = nodes.find((n) => (n.innerText || '').trim() === t && (n.children?.length || 0) <= 2);
    if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
  }, text);
  await sleep(500);
}

async function clearOutfit() {
  await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === 'הסרת כל הבגדים',
    );
    if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
  });
  await sleep(700);
  await scrollTop();
}

async function wear(itemLabel, sizeHint = 'M') {
  await page.evaluate((t) => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === t && (n.children?.length || 0) <= 1,
    );
    if (el) { el.scrollIntoView({ block: 'center' }); el.click(); }
  }, itemLabel);
  await sleep(300);
  await page.evaluate((size) => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === size && (n.children?.length || 0) <= 1,
    );
    if (el) el.click();
  }, sizeHint);
  await sleep(200);
  const dressed = await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('*')).find((n) => {
      const s = (n.innerText || '').trim();
      return s.startsWith('הלבישו על הבובה') && s.length < 80;
    });
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return el.innerText.trim();
  });
  say(`WEAR ${dressed}`);
  await sleep(1000);
  await scrollTop();
}

try {
  // Hard reload to pick up new assets
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
  await page.reload({ waitUntil: 'networkidle2', timeout: 90000 });
  await sleep(2500);
  const onboarding = await page.evaluate(() => (document.body?.innerText || '').includes('מי הדמות'));
  if (onboarding) {
    await clickExact('גבר');
    await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('*')).find(
        (n) => (n.innerText || '').trim() === 'המשך לבית',
      );
      el?.click();
    });
    await sleep(2000);
  }
  await page.goto(`${BASE}/avatar`, { waitUntil: 'networkidle2', timeout: 90000 });
  await sleep(2500);
  // force reload once more for metro asset cache
  await page.reload({ waitUntil: 'networkidle2', timeout: 90000 });
  await sleep(2000);

  await clickExact('גבר');
  await clearOutfit();

  // Check 4: sneakers on shoeless polo+jeans
  await wear('פולו זית', 'M');
  await wear('ג׳ינס כחול', 'M');
  await wear('סניקרס', '42');
  await shot('qa_ui_04_man_sneakers.png');

  // Check 9
  await clearOutfit();
  await wear('טי לבנה', 'M');
  await wear('ג׳ינס שחור', 'M');
  await shot('qa_ui_09_man_white_tee_black_jeans.png');

  // Check 10 rotate via expand modal buttons
  await clickExact('אישה');
  await clearOutfit();
  await wear('אוקספורד לבן', 'M');
  await wear('צ׳ינו', 'M');
  await shot('qa_ui_10_woman_oxford_chinos_0.png');

  // Open expand
  await page.evaluate(() => {
    const btn = document.querySelector('[aria-label]');
    const labels = Array.from(document.querySelectorAll('[aria-label]'));
    const expand = labels.find((n) => /הגדל|expand/i.test(n.getAttribute('aria-label') || ''));
    (expand || btn)?.click();
  });
  await sleep(1000);
  // Click side view
  await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === 'מבט צד' && (n.children?.length || 0) <= 3,
    );
    el?.click();
  });
  await sleep(900);
  await shot('qa_ui_10_woman_oxford_chinos_90.png');
  await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim().includes('סיבוב 180') && (n.children?.length || 0) <= 3,
    );
    el?.click();
  });
  await sleep(900);
  await shot('qa_ui_10_woman_oxford_chinos_180.png');

  say('DONE retest');
} catch (e) {
  say('ERROR ' + e.stack);
  await shot('qa_ui_retest_error.png');
} finally {
  fs.writeFileSync(path.join(OUT, 'qa_ui_retest_log.txt'), log.join('\n'));
  await browser.close();
}
