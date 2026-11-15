const { open, chromium } = require('./shot.js');
(async()=>{const b=await chromium.launch(); const errs=[];
const mk=(id,best,stage)=>({v:2,gold:1e9,ess:50,stage,kill:0,best,farm:true,auto:false,heroes:{[id]:{id,nivel:5,xp:0,pontos:0,stats:{FOR:9,DES:5,INT:5,VIT:3000},cust:{},wp:2}},active:id,forge:{arma:0,armadura:150,aux:0,mest:0},bag:[],eq:{arma:null,armadura:null,amuleto:null},q:{kills:0,bosses:0,skills:0,taps:0,gems:0},qt:{kills:0,bosses:0,skills:0,taps:0,gems:0},moves:30,t:Date.now()});
for (const id of ['dora','bardo','alquimista']) {
  const r=await open(b,mk(id,30,26)); await r.p.waitForTimeout(1500);
  await r.p.click('#sk0'); await r.p.waitForTimeout(1200);
  for(let i=0;i<3;i++){await r.p.click('#arena',{position:{x:200,y:150}});}
  await r.p.waitForTimeout(500);
  await (await r.p.$('#arena')).screenshot({path:`out/s-${id}.png`});
  errs.push(...r.errs); await r.ctx.close();
}
// mapa, viagem, essências, especial de monstro
const r=await open(b,mk('guerreiro',30,26)); await r.p.waitForTimeout(1500);
await r.p.click('nav [data-act="tab:map"]'); await r.p.waitForTimeout(400);
await r.p.screenshot({path:'out/map.png'});
await r.p.click('#main [data-act="travel:2"]'); await r.p.waitForTimeout(600);
console.log('zone after travel:', await r.p.textContent('#zoneName'), await r.p.textContent('#stageLbl'));
await r.p.click('nav [data-act="tab:map"]'); await r.p.click('#main [data-act="travel:9"]'); await r.p.waitForTimeout(300);
console.log('locked toast:', await r.p.textContent('#toast'));
await r.p.click('nav [data-act="tab:hero"]'); await r.p.click('#main [data-act="wpup"]'); await r.p.waitForTimeout(300);
console.log('ess after upgrade:', await r.p.evaluate(()=>JSON.parse(localStorage.getItem('cinzas-eldran-v1')).ess));
await r.p.click('nav [data-act="tab:battle"]'); 
let warn=false; for(let i=0;i<40&&!warn;i++){ await r.p.waitForTimeout(400); warn = await r.p.$$eval('#arena .fl.warn',e=>e.length)>0; if(warn) await (await r.p.$('#arena')).screenshot({path:'out/warn.png'}); }
console.log('monster warning seen:', warn);
errs.push(...r.errs); console.log(errs.join('\n')||'NO ERRORS'); await b.close();})();
