const { chromium } = require('playwright');
const FILE = 'file:///tmp/claude-0/-home-claude/adec4919-64e7-565b-a304-eecc0d04f24f/scratchpad/cinzas-de-eldran.html';
const STUB = `(function(){function mk(){const f=function(){};return new Proxy(f,{get(t,p){if(p===Symbol.toPrimitive)return()=>0;if(p==='then')return undefined;if(p==='traverse')return function(){};if(!(p in t))t[p]=mk();return t[p];},set(t,p,v){t[p]=v;return true;},apply(){return mk();},construct(){return mk();}});}
window.THREE=new Proxy({}, {get(t,p){ if(!(p in t)) t[p]=mk(); return t[p]; }});})();`;
(async () => {
  const b = await chromium.launch(); const errs = [];
  async function run(name, seed, steps) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ' PAGEERROR: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(name + ' console: ' + m.text()); });
    await p.route('**/three.min.js', r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    if (seed) await p.addInitScript(s => { localStorage.setItem('cinzas-eldran-v1', JSON.stringify(s)); }, seed);
    await p.goto(FILE); await p.waitForTimeout(400);
    await steps(p); await p.screenshot({ path: name + '.png' }); await ctx.close();
  }
  const board = async p => {
    // tenta swaps por arraste ate gastar movimentos; mede mudanca
    const bd = await p.$('#board'); const bb = await bd.boundingBox(); const cell = bb.width / 7;
    let tried = 0;
    for (let r = 0; r < 7 && tried < 14; r++) for (let c = 0; c < 6 && tried < 14; c++) {
      const x = bb.x + c * cell + cell / 2, y = bb.y + r * cell + cell / 2;
      await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + cell * .9, y, { steps: 4 }); await p.mouse.up();
      tried++; await p.waitForTimeout(1100);
    }
  };
  await run('sel', null, async p => {
    for (const id of ['vampiro', 'lobisomem', 'mago']) { await p.click('[data-act="preview:' + id + '"]'); }
    await p.click('[data-act="preview:lobisomem"]');
    await p.fill('#custName', 'Fenrir');
    for (const a of ['cust:skin:2', 'cust:cloth:3', 'cust:accent:3', 'cust:hat:2']) await p.click('[data-act="' + a + '"]');
    const nm = await p.$eval('#pvName', e => e.textContent); if (nm !== 'Fenrir') errs.push('name not live: ' + nm);
    await p.click('#startBtn'); await p.waitForTimeout(400);
    const hn = await p.$eval('#hname', e => e.textContent); if (hn !== 'Fenrir') errs.push('hud name: ' + hn);
    const a = await p.$('#arena'); const bb = await a.boundingBox();
    for (let i = 0; i < 30; i++) { await p.mouse.move(bb.x + 100, bb.y + 100); await p.mouse.down(); await p.mouse.up(); }
    await p.click('#sk0'); await p.waitForTimeout(1500);
    await p.click('[data-act="tab:hero"]'); await p.click('#main [data-act="cust:hat:3"]'); await p.click('#main [data-act="cust:accent:1"]'); await p.waitForTimeout(200);
    await p.screenshot({ path: 'hero-cust.png' });
    await p.click('[data-act="tab:match"]'); await p.waitForTimeout(300);
    await p.screenshot({ path: 'match0.png' });
    const before = await p.$eval('#mvTxt', e => e.textContent);
    await board(p);
    const after = await p.$eval('#mvTxt', e => e.textContent);
    const tiles = await p.$$eval('.tile', t => t.length);
    console.log('moves before:', before, '| after:', after, '| tiles:', tiles, '| msg:', await p.$eval('#mmsg', e => e.textContent));
    if (tiles !== 49) errs.push('tiles != 49: ' + tiles);
    await p.screenshot({ path: 'match1.png' });
    await p.click('[data-act="tab:quests"]'); await p.waitForTimeout(200);
    await p.click('[data-act="tab:match"]'); await p.waitForTimeout(300);
    const t2 = await p.$$eval('.tile', t => t.length); if (t2 !== 49) errs.push('tiles after remount: ' + t2);
  });
  const seed = { v: 2, gold: 5e7, stage: 8, kill: 2, best: 8, farm: false, auto: true, active: 'vampiro',
    heroes: { vampiro: { id: 'vampiro', nivel: 6, xp: 0, pontos: 0, stats: { FOR: 6, DES: 8, INT: 7, VIT: 6 } } },
    forge: { arma: 3, armadura: 2, aux: 4, mest: 0 }, bag: [], eq: { arma: null, armadura: null, amuleto: null },
    q: { kills: 0, bosses: 0, skills: 0, taps: 0 }, qt: { kills: 0, bosses: 0, skills: 0, taps: 0 }, t: Date.now() - 600000 };
  await run('old-save', seed, async p => {
    await p.waitForTimeout(800);
    await p.click('#sk0'); await p.waitForTimeout(1200);
    await p.click('[data-act="tab:group"]');
    await p.click('[data-act="recruit:lobisomem"]').catch(() => {});
    await p.click('[data-act="tab:quests"]');
    const q = await p.$$('.quest'); if (q.length !== 5) errs.push('quests: ' + q.length);
    const mv = await (async () => { await p.click('[data-act="tab:match"]'); return p.$eval('#mvTxt', e => e.textContent); })();
    console.log('old-save moves:', mv);
  });
  console.log(errs.length ? errs.join('\n') : 'NO ERRORS');
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
