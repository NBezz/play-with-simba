const pw = require('playwright'), { devices } = pw;
let fails = 0; const check = (ok, what) => { if (!ok) { fails++; console.log('ПРОВАЛ:', what); } };
const path = require('path');
const URL = process.env.URL || 'http://127.0.0.1:8765/gorod-na-doske.html';
const BROWSER = process.env.BROWSER || 'chromium';
const OUT = path.join(__dirname, '../out/shots');
require('fs').mkdirSync(OUT, { recursive: true });
const sq = s => ({ x: s.charCodeAt(0) - 97, y: +s[1] - 1 });

(async () => {
  const browser = await pw[BROWSER].launch(BROWSER === 'chromium' ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
    const route3 = (pg) => pg.route(/cdn\.jsdelivr\.net\/npm\/three@0\.147\.0\//, r => { const u = r.request().url().split('three@0.147.0/')[1]; r.fulfill({ status: 200, contentType: 'application/javascript', body: require('fs').readFileSync(path.join(__dirname, '../node_modules/three', u), 'utf8') }); });
  const errors = [];
  const ctx = await browser.newContext({ ...devices['iPhone 15'], locale: 'ru-RU' });
  const page = await ctx.newPage(); page.setDefaultTimeout(90000);
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await route3(page);
  await page.goto(URL);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + '/1-phone-puzzle1.png' });
  // настоящее касание по пустой клетке d4 при выбранном кафе
  await page.locator('button.tool[data-t="K"]').click();
  const pt = await page.evaluate(() => window.cityDebug.screenOf(3, 3));
  await page.mouse.click(pt.x, pt.y);
  console.log('касание d4:', await page.locator('.trayc .msg').innerText());
  await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(700);
  console.log('после второго касания решено:', await page.locator('.card.win').count() ? 'да' : 'нет');
  await page.screenshot({ path: OUT + '/1b-phone-puzzle1-solved.png' });
  await page.locator('[data-act="reset"]').click();

  const tile = async (c) => { const { x, y } = sq(c); await page.evaluate(([x, y]) => window.cityDebug.tap(x, y), [x, y]); };
  const obj = tile;
  const tool = async (t) => { const b = page.locator(`button.tool[data-t="${t}"]`); if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click(); };
  // решения берём из самой игры (подсказки), так проверяются и все головоломки, и подсказки к ним
  const ids = await page.evaluate(() => window.cityDebug.levels()); const sols = {};
  for (const id of ids) sols[id] = await page.evaluate((id) => window.cityDebug.sol(id), id);
  check(ids.length >= 25, 'головоломок ' + ids.length);
  for (let i = 1; i <= ids.length; i++) {
    await page.locator(`.lvls button[data-i="${i - 1}"]`).click();
    await page.locator('[data-act="reset"]').click();
    // сначала неверная клетка: превью без постановки
    for (const s of sols[i]) {
      await tool(s[0]);
      await tile(s.slice(1, 3));
      if (i === 4 && s[0] === 'B') { await page.waitForTimeout(500); await page.screenshot({ path: OUT + '/2-phone-preview.png' }); }
      await tile(s.slice(1, 3));
    }
    for (const s of sols[i]) if (s[3] === 'r') { await tool('ramp'); await obj(s.slice(1, 3)); }
    const won = await page.locator('.card.win').count();
    const goal = await page.locator('.goal').innerText();
    check(won, 'головоломка ' + i); console.log(`головоломка ${i}: ${won ? 'решена' : 'НЕ решена'} | ${goal.replace(/\n/g, ' ')}`);
    if (i === 5 || i === ids.length) { await page.waitForTimeout(800); await page.screenshot({ path: OUT + `/3-phone-puzzle${i}-solved.png` }); }
  }
  // подсказка на чистом уровне 4
  await page.locator('.lvls button[data-i="3"]').click();
  await page.locator('[data-act="reset"]').click();
  await page.locator('[data-act="hint"]').click();
  console.log('подсказка:', await page.locator('.msg').first().innerText());

  // свободный квартал
  // «Город растёт»: после всех головоломок открыты все 7 достопримечательностей; открытка собирается
  const lmOn = await page.locator('.grow .gl span.on').count(); console.log('достопримечательностей открыто:', lmOn); check(lmOn === 7, 'достопримечательности ' + lmOn);
  await page.locator('[data-cam="p"]').click(); await page.waitForFunction(() => !document.getElementById('pcard').hidden, null, { timeout: 30000 });
  const pcLen = (await page.locator('#pcimg').getAttribute('src') || '').length; console.log('открытка, символов:', pcLen); check(pcLen > 20000, 'открытка ' + pcLen);
  await page.screenshot({ path: OUT + '/11-phone-postcard.png' }); await page.locator('#pcclose').click();
  await page.locator('#tabs button[data-tab="free"]').click();
  await page.waitForTimeout(900); await page.screenshot({ path: OUT + '/4-phone-free.png' });
  const coins0 = await page.locator('.pill').first().innerText();
  await obj('d7'); await page.locator('[data-act="ramp"]').click();
  await tool('B'); await tile('f6'); await tile('f6');
  await page.locator('[data-act="day"]').click();
  console.log('свободный: монеты', coins0, '→', await page.locator('.pill').first().innerText(), '|', await page.locator('.msg').first().innerText());
  const qDone = await page.locator('.ql li.ok').count(), qAll = await page.locator('.ql li').count();
  console.log('задания квартала:', qDone, 'из', qAll); check(qAll >= 7 && qDone >= 1, 'задания квартала ' + qDone + '/' + qAll);
  await page.locator('[data-act="all"]').click();
  await page.waitForTimeout(500); await page.screenshot({ path: OUT + '/5-phone-free-all.png' });

  // идеи Симбы
  await page.locator('#tabs button[data-tab="ideas"]').click();
  await page.fill('#code', 'SIMBA-1234-B'); await page.locator('#codef button').click();
  console.log('плохой код:', await page.locator('#ideas .msg').innerText());
  await page.fill('#code', 'simba-2026-e'); await page.locator('#codef button').click();
  const M = require('../src/mates.json');
  for (let i = 0; i < M.length; i++) {
    await page.locator(`.mlist button[data-i="${i}"]`).click();
    if (i === 0) { // неверный ход
      await page.locator('[data-q="g1"]').click(); await page.locator('[data-q="f1"]').click();
      console.log('  ход Kf1:', await page.locator('#ideas .msg').innerText());
    }
    const m = M[i].mates[0];
    await page.locator(`[data-q="${m.slice(0, 2)}"]`).click();
    if (i === 5) await page.screenshot({ path: OUT + '/6-phone-mate-select.png' });
    await page.locator(`[data-q="${m.slice(2, 4)}"]`).click();
    console.log(`  задача ${i + 1} ${M[i].title}: ${await page.locator('#ideas .msg').innerText()} | идей: ${await page.locator('.pill').nth(1).innerText()}`);
  }
  await page.screenshot({ path: OUT + '/7-phone-ideas.png', fullPage: true });

  // стадион за идеи, рокировка
  await page.locator('#tabs button[data-tab="free"]').click();
  const qDisabled = await page.locator('button.tool[data-t="Q"]').isDisabled();
  console.log('стадион доступен:', !qDisabled);
  if (!qDisabled) { await tool('Q'); await tile('b2'); await tile('b2'); }
  await obj('f3'); await page.locator('[data-act="swap"]').click(); await obj('c6');
  console.log('после рокировки:', await page.locator('.msg').first().innerText(), '| идей', await page.locator('.pill').nth(1).innerText());

  // перезагрузка: сохранение
  await page.reload(); await page.waitForTimeout(1200);
  console.log('после перезагрузки вкладка:', await page.locator('#tabs [aria-selected=true]').innerText(), '| монеты', await page.locator('.pill').first().innerText());

  // языки: иврит справа налево, английский, обратно русский
  await page.locator('#lang [data-lang="he"]').click(); await page.waitForTimeout(400);
  const heDir = await page.evaluate(() => document.documentElement.dir), heTab = await page.locator('#tabs [data-tab="puzzle"]').innerText();
  console.log('иврит:', heDir, '|', heTab, '|', await page.locator('#by').innerText());
  check(heDir === 'rtl' && heTab === 'חידות', 'иврит: направление ' + heDir + ', вкладка ' + heTab);
  await page.screenshot({ path: OUT + '/10-phone-hebrew.png' });
  const swHe = await page.evaluate(() => document.documentElement.scrollWidth); check(swHe <= 393, 'ширина на иврите ' + swHe);
  await page.locator('#lang [data-lang="en"]').click(); await page.waitForTimeout(300);
  const enTab = await page.locator('#tabs [data-tab="puzzle"]').innerText(); console.log('английский:', enTab);
  check(enTab === 'Puzzles' && (await page.evaluate(() => document.documentElement.dir)) === 'ltr', 'английский: ' + enTab);
  await page.locator('#lang [data-lang="ru"]').click(); await page.waitForTimeout(300);
  check((await page.locator('#tabs [data-tab="puzzle"]').innerText()) === 'Головоломки', 'обратно на русский');
  const leftRu = await page.evaluate(() => [...document.querySelectorAll('#panel, #ideas')].map(e => e.innerText).join(' ')); check(!/[א-ת]/.test(leftRu), 'после возврата на русский на панели нет иврита');

  // горизонтальная прокрутка на телефоне; затем закрываем телефон, чтобы программный WebGL в CI не делил процессор на три вкладки
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  console.log('ширина документа на телефоне:', sw, '(экран 393)');
  await ctx.close();
  const GO = { waitUntil: 'domcontentloaded', timeout: 90000 };

  // ширина ноутбука и тёмная тема
  const d = await browser.newContext({ viewport: { width: 1280, height: 860 }, colorScheme: 'dark', locale: 'ru-RU' });
  const p2 = await d.newPage(); p2.setDefaultTimeout(90000); await p2.route(/fonts\./, r => r.abort()); await route3(p2);
  p2.on('pageerror', e => errors.push('desk pageerror: ' + e.message));
  await p2.goto(URL, GO); await p2.locator('#tabs button[data-tab="free"]').click(); await p2.waitForTimeout(1500);
  await p2.screenshot({ path: OUT + '/8-desk-dark-free.png' });
  await d.close();
  const l2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: 'ru-RU' });
  const p3 = await l2.newPage(); p3.setDefaultTimeout(90000); await p3.route(/fonts\./, r => r.abort()); await route3(p3); await p3.goto(URL, GO);
  p3.on('pageerror', e => errors.push('desk3 pageerror: ' + e.message));
  await p3.locator('#tabs button[data-tab="free"]').click(); await p3.waitForTimeout(1500);
  await p3.screenshot({ path: OUT + '/9-desk-free.png' });
  await p3.locator('#camctl [data-cam="r"]').click(); await p3.waitForTimeout(1200);
  await p3.screenshot({ path: OUT + '/9b-desk-free-rotated.png' });
  console.log('webgl:', await p3.evaluate(() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2') || c.getContext('webgl'); return g ? g.getParameter(g.RENDERER) : 'нет'; }));
  // связь с «Играй с Симбой»: журнал Симбы в том же браузере даёт идеи (лимит 5 в день)
  const sb = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: 'ru-RU' });
  const p4 = await sb.newPage(); p4.setDefaultTimeout(90000); await p4.route(/fonts\./, r => r.abort()); await route3(p4);
  await p4.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  const dayJ = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
  await p4.evaluate((d) => { localStorage.clear(); localStorage.setItem('simba-log', JSON.stringify({ days: { [d]: { hw: 2, win: 1 } }, games: [] })); localStorage.setItem('simba-coach-key', 'k'); }, dayJ);
  await p4.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); await p4.waitForTimeout(800);
  const paws1 = +(await p4.locator('.pill').nth(1).innerText()).trim();
  console.log('идеи от Симбы (домашка 2, победа 1):', paws1); check(paws1 === 4, 'идеи от Симбы ' + paws1);
  await p4.evaluate((d) => localStorage.setItem('simba-log', JSON.stringify({ days: { [d]: { hw: 5, win: 1 } }, games: [] })), dayJ);
  await p4.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); await p4.waitForTimeout(800);
  const paws2 = +(await p4.locator('.pill').nth(1).innerText()).trim();
  console.log('после ещё трёх позиций (лимит 5):', paws2); check(paws2 === 5, 'лимит идей в день ' + paws2);
  await p4.locator('#tabs [data-tab="ideas"]').click(); await p4.waitForTimeout(300);
  check(await p4.locator('text=Задачи у Симбы').count() > 0, 'карточка связи с Симбой');
  await sb.close();

  const real = errors.filter((e) => !/ERR_FAILED|Failed to load resource|GPU stall|fonts\./.test(e));
  console.log(real.length ? 'ОШИБКИ:\n' + real.join('\n') : 'ошибок в консоли нет'); real.forEach((e) => check(false, e));
  check(sw <= 393, 'ширина документа ' + sw);
  await browser.close();
  console.log(fails ? `Провалов: ${fails}` : 'Все проверки прошли'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
