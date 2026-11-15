const { chromium } = require('playwright');
const fs = require('fs');
const FILE = process.env.GAME || 'file://' + require('path').resolve(__dirname, '../index.html');
const MOCK = fs.readFileSync(__dirname + '/mock3d.js', 'utf8');
async function open(b, seed, size) {
  const ctx = await b.newContext({ viewport: size || { width: 390, height: 800 } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.route('**/three.min.js', r => r.fulfill({ contentType: 'application/javascript', body: MOCK }));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  if (seed) await p.addInitScript(s => { localStorage.setItem('cinzas-eldran-v1', JSON.stringify(s)); }, seed);
  await p.goto(FILE);
  return { ctx, p, errs };
}
module.exports = { open, chromium };
if (require.main === module) {
  (async () => {
    const b = await chromium.launch();
    const { ctx, p, errs } = await open(b, null);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: 'mock-select.png' });
    await p.click('#startBtn'); await p.waitForTimeout(2500);
    await p.screenshot({ path: 'mock-battle.png' });
    console.log(errs.length ? errs.join('\n') : 'NO ERRORS');
    await b.close();
  })();
}
