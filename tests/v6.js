const { open, chromium } = require('./shot.js');
const IDS = ['guerreiro','mago','arqueiro','cleriga','vampiro','lobisomem','paladino','ladino','necromante','druida','dora','bardo','alquimista'];
(async()=>{const b=await chromium.launch(); const errs=[];
const mk=(id,bag,eq)=>({v:2,gold:1e9,ess:50,stage:21,kill:0,best:60,farm:true,auto:false,heroes:{[id]:{id,nivel:12,xp:0,pontos:0,stats:{FOR:9,DES:5,INT:5,VIT:6000},cust:{},wp:2,eq:eq||{}}},active:id,forge:{arma:0,armadura:150,aux:0,mest:0},bag:bag||[],q:{kills:0,bosses:0,skills:0,taps:0,gems:0},qt:{kills:0,bosses:0,skills:0,taps:0,gems:0},moves:30,t:Date.now()});
for (const id of IDS) {
  const r=await open(b,mk(id)); await r.p.waitForTimeout(1300);
  for (const i of [1,2]) { await r.p.click('#sk'+i); await r.p.waitForTimeout(250); }
  await r.p.waitForTimeout(250);
  await (await r.p.$('#arena')).screenshot({path:`out/c-${id}.png`});
  await r.p.click('#sk3'); await r.p.waitForTimeout(550);
  await (await r.p.$('#arena')).screenshot({path:`out/u-${id}.png`});
  await r.p.waitForTimeout(800);
  const st = await r.p.evaluate(()=>document.querySelectorAll('.spb.ready').length);
  if (errs.length>50) break; errs.push(...r.errs.map(e=>id+': '+e)); await r.ctx.close();
}
// gear
const items=[]; const slots=['elmo','capa','aura','armadura']; 
const eq={}; slots.forEach((s,k)=>{eq[s]={id:'x'+k,slot:s,r:3,lv:20,a:50,b:20,vis:[1,1,1,1][k],name:'Teste '+s}});
for (const [id,v] of [['paladino',[1,1,1,1]],['druida',[3,2,0,2]],['dora',[2,3,3,0]]]) {
  const e={}; slots.forEach((s,k)=>{e[s]={id:'x'+k,slot:s,r:2+(k%2),lv:20,a:50,b:20,vis:v[k],name:'Teste '+s}});
  const r=await open(b,mk(id,[],e)); await r.p.waitForTimeout(1500);
  await (await r.p.$('#arena')).screenshot({path:`out/g-${id}.png`});
  await r.p.click('nav [data-act="tab:hero"]'); await r.p.waitForTimeout(300);
  console.log(id,'equip slots:',await r.p.$$eval('#main .item',e=>e.length),'unequip btn:',await r.p.$$eval('#main [data-act^="unequip"]',e=>e.length));
  if (id==='dora') { await r.p.click('#main [data-act="unequip:capa"]'); await r.p.waitForTimeout(300); console.log('bag after unequip', await r.p.evaluate(()=>JSON.parse(localStorage.getItem('cinzas-eldran-v1')).bag.length)); await r.p.screenshot({path:'out/hero6.png'}); }
  errs.push(...r.errs.map(x=>id+': '+x)); await r.ctx.close();
}
console.log(errs.join('\n')||'NO ERRORS'); await b.close();})();
