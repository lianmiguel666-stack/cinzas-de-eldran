const { chromium } = require('playwright');
const FILE = 'file:///tmp/claude-0/-home-claude/adec4919-64e7-565b-a304-eecc0d04f24f/scratchpad/cinzas-de-eldran.html';
const STUB = `(function(){function mk(){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>0;if(p==='then')return undefined;if(p==='traverse')return function(){};if(!(p in t))t[p]=mk();return t[p];},set(t,p,v){t[p]=v;return true;},apply(){return mk();},construct(){return mk();}});}
window.THREE=new Proxy({}, {get(t,p){ if(!(p in t)) t[p]=mk(); return t[p]; }});})();`;
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.route('**/three.min.js', r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(FILE); await p.waitForTimeout(300);
  await p.click('#startBtn'); await p.waitForTimeout(300);
  await p.click('[data-act="tab:match"]'); await p.waitForTimeout(300);
  const bd = await p.$('#board'); const bb = await bd.boundingBox(); const cell = bb.width / 7;
  const mv = () => p.$eval('#mvTxt', e => parseInt(e.textContent));
  let ok = 0, tries = 0;
  outer: for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) {
    const before = await mv();
    const x = bb.x + c * cell + cell / 2, y = bb.y + r * cell + cell / 2;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + cell * .9, y, { steps: 4 }); await p.mouse.up();
    tries++; await p.waitForTimeout(450);
    // aguarda fim de animacao
    for (let k = 0; k < 40; k++) { await p.waitForTimeout(250); const busy = await p.evaluate(() => document.querySelectorAll('.gem.pop').length); if (!busy) break; }
    await p.waitForTimeout(700);
    if ((await mv()) < before) { ok++; if (ok >= 4) break outer; }
  }
  console.log('tries', tries, 'valid swaps', ok, 'moves now', await mv(), 'tiles', await p.$$eval('.tile', t => t.length), 'msg:', await p.$eval('#mmsg', e => e.textContent));
  // tap-tap selecao
  await p.screenshot({ path: 'match-after.png' });
  console.log(errs.length ? errs.join('\n') : 'NO ERRORS');
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
