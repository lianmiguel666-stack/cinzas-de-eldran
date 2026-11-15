const { open, chromium } = require('./shot.js');
(async()=>{const b=await chromium.launch(); const errs=[];
const mk=(id,best,stage,nivel,extra)=>Object.assign({v:2,gold:1e12,ess:200,stage,kill:0,best,farm:true,auto:false,heroes:{[id]:{id,nivel:nivel||5,xp:0,pontos:0,rank:0,stats:{FOR:9,DES:5,INT:30,VIT:30000000},cust:{},wp:2}},active:id,forge:{arma:0,armadura:150,aux:0,mest:0},bag:[],q:{kills:0,bosses:0,skills:0,taps:0,gems:0},qt:{kills:0,bosses:0,skills:0,taps:0,gems:0},moves:30,t:Date.now()},extra||{});
// zonas novas 10..14, normal e chefe
for (let z=10; z<15; z++) {
  for (const boss of [false,true]) {
    const r=await open(b,mk('guerreiro',80,z*5+1,5,{kill:boss?7:0})); await r.p.waitForTimeout(1300);
    await r.p.evaluate(()=>{}); 
    const nm=await r.p.textContent('#ename');
    console.log('zona',z,boss?'chefe':'normal',await r.p.textContent('#zoneName'),'|',nm,'| pips',await r.p.$$eval('#pips i',e=>e.length));
    await (await r.p.$('#arena')).screenshot({path:`out/v7-z${z}${boss?'b':''}.png`});
    errs.push(...r.errs); await r.ctx.close();
  }
}
// mapa 15 zonas
let r=await open(b,mk('guerreiro',70,26)); await r.p.waitForTimeout(1200);
await r.p.click('nav [data-act="tab:map"]'); await r.p.waitForTimeout(400);
console.log('nodes', await r.p.$$eval('.mnode',e=>e.length));
await (await r.p.$('.wmap')).screenshot({path:'out/v7-map.png'});
await r.p.click('#main [data-act="travel:12"]'); await r.p.waitForTimeout(700); console.log('ERRS',r.errs.join(' ; '));
console.log('travel ->', await r.p.textContent('#zoneName'), await r.p.textContent('#stageLbl'));
// mana + HUD
await r.p.screenshot({path:'out/v7-hud.png'});
console.log('mp', await r.p.textContent('#mptxt'), 'hp', await r.p.textContent('#hptxt'));
const lab = async()=> (await r.p.$$eval('.spb',e=>e.map(x=>x.textContent))).join(' | ');
console.log('skills:', await lab());
for (let i=0;i<4;i++){ await r.p.click('#sk'+i); await r.p.waitForTimeout(150);} 
console.log('after cast mp', await r.p.textContent('#mptxt'), '| skills:', await lab(), '| toast:', await r.p.textContent('#toast'));
errs.push(...r.errs); await r.ctx.close();
// evolução
r=await open(b,mk('mago',80,26,15)); await r.p.waitForTimeout(1200);
await r.p.click('nav [data-act="tab:hero"]'); await r.p.waitForTimeout(400);
await r.p.screenshot({path:'out/v7-hero.png'});
console.log('evo btn disabled?', await r.p.$eval('[data-act="evolve"]',e=>e.disabled));
await r.p.click('[data-act="evolve"]'); await r.p.waitForTimeout(500);
console.log('rank after:', await r.p.evaluate(()=>JSON.parse(localStorage.getItem('cinzas-eldran-v1')).heroes.mago.rank), await r.p.textContent('#hlvl'));
await r.p.screenshot({path:'out/v7-hero2.png'});
// nível máximo: addXp via kills? checa cap com 4 ranks
errs.push(...r.errs); await r.ctx.close();
// elites: muitos spawns em etapa alta
r=await open(b,mk('guerreiro',200,150,5)); await r.p.waitForTimeout(1000);
let seen={};
for(let i=0;i<60;i++){ await r.p.evaluate(()=>{}); const t=await r.p.textContent('#eaff'); const n=await r.p.textContent('#ename'); if(t) seen[t]=n; await r.p.click('#arena',{position:{x:200,y:150}}); await r.p.waitForTimeout(60);} 
console.log('affixes seen:', JSON.stringify(seen).slice(0,400));
await r.p.screenshot({path:'out/v7-elite.png'});
errs.push(...r.errs); await r.ctx.close();
console.log(errs.join('\n')||'NO ERRORS'); await b.close();})();
