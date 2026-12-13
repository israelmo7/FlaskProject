/**
 * StyleNear wardrobe QA — 11 visual checks via puppeteer on Expo web.
 */
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const OUT = '/opt/cursor/artifacts';
const BASE = 'http://127.0.0.1:8081';
fs.mkdirSync(OUT, { recursive: true });

const log = [];
const say = (m) => {
  console.log(m);
  log.push(`${new Date().toISOString()} ${m}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  headless: 'new',
  executablePath: '/usr/local/bin/google-chrome',
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--window-size=430,920',
    '--disable-dev-shm-usage',
  ],
  defaultViewport: { width: 430, height: 920, deviceScaleFactor: 2 },
});

const page = await browser.newPage();
page.setDefaultTimeout(60000);

async function scrollTop() {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const scrollables = Array.from(document.querySelectorAll('*')).filter(
      (n) => n.scrollTop > 0 && n.scrollHeight > n.clientHeight + 40,
    );
    for (const n of scrollables) n.scrollTop = 0;
  });
  await sleep(400);
}

async function shot(name) {
  await scrollTop();
  await sleep(300);
  const p = path.join(OUT, name);
  await page.screenshot({ path: p, fullPage: false });
  say(`SHOT ${p}`);
  return p;
}

async function clickExact(text, { optional = false } = {}) {
  const found = await page.evaluate((t) => {
    const nodes = Array.from(document.querySelectorAll('[role="button"],button,div,span,a,p'));
    // prefer leaf-ish nodes with exact text
    const candidates = nodes.filter((n) => (n.innerText || '').trim() === t);
    const el =
      candidates.find((n) => (n.children?.length || 0) <= 2) || candidates[0];
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return t;
  }, text);
  if (!found && !optional) say(`MISS exact "${text}"`);
  else if (found) say(`CLICK exact "${text}"`);
  await sleep(500);
  return found;
}

async function clearStorageAndReload() {
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.evaluate(() => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {}
  });
  await page.evaluate(async () => {
    try {
      if (!indexedDB?.databases) return;
      const dbs = await indexedDB.databases();
      for (const db of dbs) {
        if (db.name) indexedDB.deleteDatabase(db.name);
      }
    } catch {}
  });
  await page.reload({ waitUntil: 'networkidle2', timeout: 90000 });
  await sleep(2500);
}

async function completeOnboarding(personaLabel = 'גבר') {
  await sleep(1500);
  const onOnboarding = await page.evaluate(
    () =>
      (document.body?.innerText || '').includes('מי הדמות') ||
      (document.body?.innerText || '').includes('בחרו דמות'),
  );
  if (onOnboarding) {
    await clickExact(personaLabel, { optional: true });
    // continue button
    await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('*'));
      const el = nodes.find((n) => {
        const s = (n.innerText || '').trim();
        return s === 'המשך לבית' || (s.startsWith('המשך') && s.length < 24);
      });
      if (el && (el.children?.length || 0) <= 2) el.click();
      else if (el) el.click();
    });
    await sleep(2500);
  }
}

async function goAvatarStudio() {
  await page.goto(`${BASE}/avatar`, { waitUntil: 'networkidle2', timeout: 90000 });
  await sleep(2500);
  const summary = await page.evaluate(() =>
    (document.body?.innerText || '').slice(0, 160).replace(/\n/g, ' '),
  );
  say(`AVATAR_PAGE ${summary}`);
}

async function setPersona(label) {
  await scrollTop();
  await clickExact(label, { optional: true });
  await sleep(1000);
}

async function clearOutfit() {
  await page.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('*'));
    const el = nodes.find((n) => {
      const s = (n.innerText || '').trim();
      return s === 'הסרת כל הבגדים';
    });
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    el.click();
  });
  say('CLEAR outfit');
  await sleep(800);
  await scrollTop();
}

async function wear(itemLabel, sizeHint = 'M') {
  // Select wardrobe chip by exact label (leaf)
  const selected = await page.evaluate((t) => {
    const nodes = Array.from(document.querySelectorAll('*'));
    const el = nodes.find((n) => {
      const s = (n.innerText || '').trim();
      if (s !== t) return false;
      return (n.children?.length || 0) <= 1;
    });
    if (!el) return false;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return true;
  }, itemLabel);
  say(selected ? `SELECT ${itemLabel}` : `MISS SELECT ${itemLabel}`);
  await sleep(400);

  // Pick size — only the intended chip
  await page.evaluate((size) => {
    const nodes = Array.from(document.querySelectorAll('*'));
    const el = nodes.find((n) => {
      const s = (n.innerText || '').trim();
      return s === size && (n.children?.length || 0) <= 1;
    });
    if (el) {
      el.scrollIntoView({ block: 'center' });
      el.click();
    }
  }, sizeHint);
  await sleep(250);

  // Click the dress CTA — must start with הלבישו על הבובה
  const dressed = await page.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('*'));
    const el = nodes.find((n) => {
      const s = (n.innerText || '').trim();
      return s.startsWith('הלבישו על הבובה') && s.length < 80;
    });
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return el.innerText.trim();
  });
  say(dressed ? `WEAR ${dressed}` : `MISS WEAR for ${itemLabel}`);
  await sleep(1100);
  await scrollTop();
  await sleep(400);

  // Verify summary changed
  const summary = await page.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('*'));
    const hit = nodes.find((n) => {
      const s = (n.innerText || '').trim();
      return (
        (s.includes('·') || s.includes('•')) &&
        s.length < 120 &&
        (n.children?.length || 0) <= 2 &&
        !s.startsWith('הלבישו')
      );
    });
    return hit ? hit.innerText.trim() : '';
  });
  say(`SUMMARY ${summary || '(none)'}`);
}

async function expandAndRotate() {
  // Expand
  await page.evaluate(() => {
    const btn = document.querySelector('[aria-label*="הגדל"], [aria-label*="expand"]');
    if (btn) {
      btn.click();
      return;
    }
    // fallback: top-left expand icon area on avatar
    const imgs = Array.from(document.querySelectorAll('img'));
    const big = imgs.find((i) => i.width > 100 && i.height > 180);
    if (!big) return;
    const r = big.getBoundingClientRect();
    const target = document.elementFromPoint(r.x + 18, r.y + 18);
    target?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await sleep(900);

  // Rotate via drag on figure
  const box = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    const big = imgs.find((i) => i.width > 120 && i.height > 200);
    if (!big) return null;
    const r = big.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  if (box) {
    await page.mouse.move(box.x, box.y);
    await page.mouse.down();
    await page.mouse.move(box.x - 130, box.y, { steps: 18 });
    await page.mouse.up();
    await sleep(800);
  }
}

const results = [];

try {
  say('START wardrobe QA v2');
  await clearStorageAndReload();
  await completeOnboarding('גבר');
  await goAvatarStudio();
  await shot('qa_ui_00_avatar_entry.png');

  await setPersona('גבר');
  await clearOutfit();

  // 1. Man blazer
  await wear('בלייזר', 'M');
  await shot('qa_ui_01_man_blazer.png');
  results.push({ id: 1, shot: 'qa_ui_01_man_blazer.png' });

  // 3. Man polo + jeans
  await clearOutfit();
  await wear('פולו זית', 'M');
  await wear('ג׳ינס כחול', 'M');
  await shot('qa_ui_03_man_polo_jeans.png');
  results.push({ id: 3, shot: 'qa_ui_03_man_polo_jeans.png' });

  // 4. Sneakers on shoeless combo
  await wear('סניקרס', '42');
  await shot('qa_ui_04_man_sneakers.png');
  results.push({ id: 4, shot: 'qa_ui_04_man_sneakers.png' });

  // 6. Hat
  await clearOutfit();
  await wear('טי שירט שחורה', 'M');
  await wear('ג׳ינס כחול', 'M');
  await wear('כובע', 'M');
  await shot('qa_ui_06_man_hat.png');
  results.push({ id: 6, shot: 'qa_ui_06_man_hat.png' });

  // 7. Glasses
  await wear('משקפיים', 'One Size');
  await shot('qa_ui_07_man_glasses.png');
  results.push({ id: 7, shot: 'qa_ui_07_man_glasses.png' });

  // 9. White tee + black jeans
  await clearOutfit();
  await wear('טי לבנה', 'M');
  await wear('ג׳ינס שחור', 'M');
  await shot('qa_ui_09_man_white_tee_black_jeans.png');
  results.push({ id: 9, shot: 'qa_ui_09_man_white_tee_black_jeans.png' });

  // 11. Coat
  await clearOutfit();
  await wear('טי שירט שחורה', 'M');
  await wear('ג׳ינס כחול', 'M');
  await wear('מעיל', 'M');
  await shot('qa_ui_11_man_coat.png');
  results.push({ id: 11, shot: 'qa_ui_11_man_coat.png' });

  // ——— Woman ———
  await setPersona('אישה');
  await clearOutfit();
  await shot('qa_ui_woman_base.png');

  // 2. Woman blazer
  await wear('בלייזר', 'M');
  await shot('qa_ui_02_woman_blazer.png');
  results.push({ id: 2, shot: 'qa_ui_02_woman_blazer.png' });

  // Also blazer + jeans for shoulder alignment context
  await wear('ג׳ינס כחול', 'M');
  await shot('qa_ui_02b_woman_blazer_jeans.png');

  // 5. Heels on jeans
  await clearOutfit();
  await wear('טי שירט שחורה', 'M');
  await wear('ג׳ינס כחול', 'M');
  await wear('עקבים', '38');
  await shot('qa_ui_05_woman_heels_jeans.png');
  results.push({ id: 5, shot: 'qa_ui_05_woman_heels_jeans.png' });

  // 8. Skirt vs dress
  await clearOutfit();
  await wear('חצאית', 'M');
  await shot('qa_ui_08_woman_skirt.png');
  await clearOutfit();
  await wear('שמלה חומה', 'M');
  await shot('qa_ui_08b_woman_dress.png');
  results.push({ id: 8, shot: 'qa_ui_08_woman_skirt.png' });

  // 10. Oxford + chinos rotate
  await clearOutfit();
  await wear('אוקספורד לבן', 'M');
  await wear('צ׳ינו', 'M');
  await shot('qa_ui_10_woman_oxford_chinos_0.png');
  await expandAndRotate();
  await shot('qa_ui_10_woman_oxford_chinos_90.png');
  await expandAndRotate();
  await shot('qa_ui_10_woman_oxford_chinos_180.png');
  results.push({ id: 10, shot: 'qa_ui_10_woman_oxford_chinos_0.png' });

  // Extra woman hat+glasses
  await clearOutfit();
  await wear('טי שירט שחורה', 'M');
  await wear('ג׳ינס כחול', 'M');
  await wear('כובע', 'M');
  await wear('משקפיים', 'One Size');
  await shot('qa_ui_extra_woman_hat_glasses.png');

  say('DONE');
  fs.writeFileSync(path.join(OUT, 'qa_ui_shots.json'), JSON.stringify(results, null, 2));
} catch (e) {
  say('ERROR ' + (e.stack || e.message));
  await shot('qa_ui_error.png');
} finally {
  fs.writeFileSync(path.join(OUT, 'qa_ui_log.txt'), log.join('\n'));
  await browser.close();
}
