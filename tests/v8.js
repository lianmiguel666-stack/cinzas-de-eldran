const { open, chromium } = require('./shot.js');
(async()=>{const b=await chromium.launch(); 
const seed={v:2,gold:1e6,ess:5,stage:3,kill:0,best:3,farm:true,auto:false,heroes:{guerreiro:{id:'guerreiro',nivel:5,xp:0,pontos:0,rank:0,stats:{FOR:9,DES:5,INT:5,VIT:50},cust:{},wp:0}},active:'guerreiro',forge:{arma:0,armadura:0,aux:0,mest:0},bag:[],q:{kills:0,bosses:0,skills:0,taps:0,gems:0},qt:{kills:0,bosses:0,skills:0,taps:0,gems:0},moves:30,t:Date.now()};
const r=await open(b,seed);
await r.p.addInitScript(()=>{});
await r.p.waitForTimeout(1200);
await r.p.evaluate(()=>{ window.__n=0; const C=window.AudioContext; const oc=C.prototype.createOscillator; C.prototype.createOscillator=function(){window.__n++; return oc.call(this);}; });
for(let i=0;i<4;i++){ await r.p.click('#arena',{position:{x:200,y:150}}); await r.p.waitForTimeout(80);} 
await r.p.click('#sk0'); await r.p.waitForTimeout(300);
console.log('osc started:', await r.p.evaluate(()=>window.__n), 'btn:', await r.p.$eval('.zone .sndb',e=>e.getAttribute('aria-pressed')));
await r.p.click('.zone .sndb'); 
console.log('after mute:', await r.p.$eval('.zone .sndb',e=>e.getAttribute('aria-pressed')), await r.p.evaluate(()=>localStorage.getItem('cinzas-eldran-snd')));
const n0=await r.p.evaluate(()=>window.__n); await r.p.click('#arena',{position:{x:200,y:150}}); await r.p.waitForTimeout(100);
console.log('muted no new osc:', n0===await r.p.evaluate(()=>window.__n));
await r.p.click('nav [data-act="tab:group"]'); await r.p.waitForTimeout(300);
await r.p.fill('#vol','30'); await r.p.dispatchEvent('#vol','input'); await r.p.waitForTimeout(100);
console.log('vol:', await r.p.textContent('#volv'), await r.p.evaluate(()=>localStorage.getItem('cinzas-eldran-snd')), 'btn:', await r.p.$eval('.snd-card .sndb',e=>e.textContent));
await r.p.screenshot({path:'out/v8-group.png'});
console.log(r.errs.join('\n')||'NO ERRORS'); await b.close();})();
