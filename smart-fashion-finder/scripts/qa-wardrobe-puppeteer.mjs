#!/usr/bin/env node
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.QA_URL || 'http://localhost:8081';

async function clickByExactText(page, text) {
  return page.evaluate((t) => {
    const nodes = Array.from(document.querySelectorAll('*'));
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      if ((el.innerText || '').trim() !== t) continue;
      // Prefer leaf-ish nodes
      if (el.children.length > 3) continue;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    }
    // fallback includes
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      const txt = (el.innerText || '').trim();
      if (!txt.includes(t) || txt.length > t.length + 40) continue;
      if (el.children.length > 5) continue;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    }
    return false;
  }, text);
}

async function shot(page, name) {
  // scroll avatar into view
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise((r) => setTimeout(r, 400));
  const file = path.join(OUT, `qa_manual_${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log('shot', file);
}

async function wear(page, label, name) {
  const selected = await clickByExactText(page, label);
  console.log('select', label, selected);
  await new Promise((r) => setTimeout(r, 400));
  const dressed = await clickByExactText(page, 'הלבישו על הבובה');
  // button text includes item name — try includes
  let ok = dressed;
  if (!ok) {
    ok = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('*'));
      for (const el of nodes) {
        if (!(el instanceof HTMLElement)) continue;
        const t = (el.innerText || '').trim();
        if (t.startsWith('הלבישו על הבובה')) {
          el.scrollIntoView({ block: 'center' });
          el.click();
          return true;
        }
      }
      return false;
    });
  }
  console.log('wear', label, ok);
  await new Promise((r) => setTimeout(r, 1800));
  await shot(page, name);
}

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=420,1100'],
  defaultViewport: { width: 420, height: 1100 },
});
const page = await browser.newPage();
page.setDefaultTimeout(90000);

try {
  await page.goto(`${BASE}/avatar`, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise((r) => setTimeout(r, 5000));
  await shot(page, 'avatar_home');

  // Man
  await clickByExactText(page, 'גבר');
  await new Promise((r) => setTimeout(r, 1500));
  await shot(page, 'man_base');

  // Clear outfit between looks
  const clear = async () => {
    await clickByExactText(page, 'נקו לוק');
    await new Promise((r) => setTimeout(r, 600));
  };

  await wear(page, 'בלייזר', 'man_blazer');
  await clear();
  await wear(page, 'פולו', 'man_polo');
  // add jeans under polo if needed — polo alone may include jeans in fitted look
  await wear(page, 'ג׳ינס', 'man_polo_jeans');
  await clear();
  await wear(page, 'טי שירט', 'man_tee');
  await wear(page, 'ג׳ינס', 'man_tee_jeans');
  await wear(page, 'סניקרס', 'man_sneakers');
  await clear();
  await wear(page, 'כובע', 'man_hat');
  await clear();
  await wear(page, 'משקפיים', 'man_glasses');
  await clear();
  await wear(page, 'מעיל', 'man_coat');

  // Woman
  await clickByExactText(page, 'אישה');
  await new Promise((r) => setTimeout(r, 1500));
  await clear();
  await wear(page, 'בלייזר', 'woman_blazer');
  await clear();
  await wear(page, 'חצאית', 'woman_skirt');
  await clear();
  await wear(page, 'עקבים', 'woman_heels_only');
  await wear(page, 'ג׳ינס', 'woman_jeans');
  await wear(page, 'עקבים', 'woman_heels');
  await clear();
  await wear(page, 'כובע', 'woman_hat');
  await clear();
  await wear(page, 'משקפיים', 'woman_glasses');

  fs.writeFileSync(
    path.join(OUT, 'qa_manual_report.md'),
    `# Puppeteer wardrobe QA\n\nURL: ${BASE}/avatar\nUTC: ${new Date().toISOString()}\n`,
  );
  console.log('DONE');
} catch (e) {
  console.error(e);
  await shot(page, 'error');
  process.exitCode = 1;
} finally {
  await browser.close();
}
