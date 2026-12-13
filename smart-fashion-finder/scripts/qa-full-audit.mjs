/** Full wardrobe visual audit — man+woman critical looks */
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
// optional sharp not required — use chrome screenshots only

const OUT = '/opt/cursor/artifacts/full_audit';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8081';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = [];

const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: '/usr/local/bin/google-chrome',
  args: ['--no-sandbox','--disable-setuid-sandbox','--window-size=430,920','--disable-dev-shm-usage'],
  defaultViewport: { width: 430, height: 920, deviceScaleFactor: 2 },
});
const page = await browser.newPage();
page.setDefaultTimeout(60000);
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));

async function scrollTop() {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    for (const n of document.querySelectorAll('*')) {
      if (n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 40) n.scrollTop = 0;
    }
  });
  await sleep(250);
}

async function clickExact(t) {
  await page.evaluate((text) => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === text && (n.children?.length || 0) <= 2,
    );
    el?.scrollIntoView({ block: 'center' });
    el?.click();
  }, t);
  await sleep(450);
}

async function clearOutfit() {
  await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === 'הסרת כל הבגדים',
    );
    el?.click();
  });
  await sleep(650);
  await scrollTop();
}

async function wear(itemLabel, sizeHint = 'M') {
  await page.evaluate((t) => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === t && (n.children?.length || 0) <= 1,
    );
    el?.scrollIntoView({ block: 'center' });
    el?.click();
  }, itemLabel);
  await sleep(280);
  await page.evaluate((size) => {
    const el = Array.from(document.querySelectorAll('*')).find(
      (n) => (n.innerText || '').trim() === size && (n.children?.length || 0) <= 1,
    );
    el?.click();
  }, sizeHint);
  await sleep(180);
  const dressed = await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('*')).find((n) => {
      const s = (n.innerText || '').trim();
      return s.startsWith('הלבישו על הבובה') && s.length < 80;
    });
    el?.scrollIntoView({ block: 'center' });
    el?.click();
    return el?.innerText?.trim() || null;
  });
  await sleep(900);
  await scrollTop();
  return dressed;
}

async function outfitSummary() {
  return page.evaluate(() => {
    const body = document.body?.innerText || '';
    const empty = body.includes('בלי בגדים');
    // chips row often near summary
    const lines = body.split('\n').map((s) => s.trim()).filter(Boolean);
    const summary = lines.find((l) => l.includes('·') && (l.includes('M') || l.includes('42') || l.includes('38'))) || '';
    return { empty, summary: summary.slice(0, 120) };
  });
}

async function shot(name) {
  await scrollTop();
  const p = path.join(OUT, name);
  await page.screenshot({ path: p, fullPage: false });
  return p;
}

async function runCase(id, persona, items, sizes = {}) {
  await clickExact(persona);
  await clearOutfit();
  const wears = [];
  for (const item of items) {
    const size = sizes[item] || (item.includes('סניקרס') || item.includes('מגפ') || item.includes('עקב') || item.includes('סנדל') || item.includes('כפכף') ? '42' : 'M');
    // heels often 38
    const sz = item.includes('עקב') ? (sizes[item] || '38') : size;
    wears.push(await wear(item, sz));
  }
  const file = await shot(`${id}.png`);
  const sum = await outfitSummary();
  const row = { id, persona, items, wears, ...sum, file, okWear: wears.every(Boolean) && !sum.empty };
  report.push(row);
  console.log(JSON.stringify(row));
  return row;
}

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
await page.goto(`${BASE}/avatar`, { waitUntil: 'networkidle2', timeout: 90000 });
await sleep(2500);
await page.reload({ waitUntil: 'networkidle2', timeout: 90000 });
await sleep(2000);

const cases = [
  ['m_blazer', 'גבר', ['בלייזר']],
  ['m_polo_jeans', 'גבר', ['פולו זית', 'ג׳ינס כחול']],
  ['m_polo_jeans_sneakers', 'גבר', ['פולו זית', 'ג׳ינס כחול', 'סניקרס']],
  ['m_tee_jeans_sneakers', 'גבר', ['טי שירט שחורה', 'ג׳ינס כחול', 'סניקרס']],
  ['m_tee_jeans_boots', 'גבר', ['טי שירט שחורה', 'ג׳ינס כחול', 'מגפונים']],
  ['m_hoodie_jeans', 'גבר', ['קפוצ׳ון', 'ג׳ינס כחול']],
  ['m_oxford_chinos', 'גבר', ['אוקספורד לבן', 'צ׳ינו']],
  ['m_coat', 'גבר', ['מעיל']],
  ['m_hat_glasses', 'גבר', ['כובע מצחייה', 'משקפיים']],
  ['m_glasses_only', 'גבר', ['משקפיים']],
  ['m_white_black', 'גבר', ['טי לבנה', 'ג׳ינס שחור']],
  ['m_cargo', 'גבר', ['טי שירט שחורה', 'קרגו זית']],
  ['m_shorts', 'גבר', ['טי שירט שחורה', 'ג׳ינס קצר']],
  ['w_blazer', 'אישה', ['בלייזר']],
  ['w_tee_jeans_sneakers', 'אישה', ['טי לבנה', 'ג׳ינס כחול', 'סניקרס']],
  ['w_tee_jeans_heels', 'אישה', ['טי לבנה', 'ג׳ינס כחול', 'עקבים']],
  ['w_skirt', 'אישה', ['חצאית']],
  ['w_dress', 'אישה', ['שמלה חומה']],
  ['w_oxford_chinos', 'אישה', ['אוקספורד לבן', 'צ׳ינו']],
  ['w_polo_jeans', 'אישה', ['פולו זית', 'ג׳ינס כחול']],
  ['w_coat', 'אישה', ['מעיל']],
  ['w_hat_glasses', 'אישה', ['כובע מצחייה', 'משקפיים']],
];

for (const c of cases) {
  try { await runCase(...c); }
  catch (e) { report.push({ id: c[0], error: String(e) }); console.error('FAIL', c[0], e); }
}

fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ pageErrors, report }, null, 2));
console.log('PAGE_ERRORS', pageErrors.length, pageErrors.slice(0,5));
console.log('FAIL_WEAR', report.filter(r => r.okWear === false).map(r => r.id));
await browser.close();
