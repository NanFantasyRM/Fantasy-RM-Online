/* FantasyRM — ataques especiais dos chefes com as artes das skills.
   - Chefes das Dungeons e o Boss Mundial ganham ataques carregados próprios (e os chefes de estágio/monstros ganham arte)
   - Enquanto carrega: brilho do ataque pulsando no chefe. Ao soltar: o chefe avança e a arte acerta o herói
   - Torre Divina: nos andares de chefe, o chefe solta um ataque especial a cada ~10s */
import {SkillFX} from './skillFx.js';
const ART={"Impacto Atordoante":[{"src":"/fx/skills/golden_slash.webp","fw":208,"fh":200,"frames":5,"where":1.5,"size":1.6,"feet":1,"h":40}],"Prisão Glacial":[{"src":"/fx/skills/ice_crystal.webp","fw":230,"fh":190,"frames":5,"where":1.6,"size":1.6,"feet":1,"h":200}],"Corte Hemorrágico":[{"src":"/fx/skills/crimson_slash.webp","fw":230,"fh":196,"frames":5,"where":1.5,"size":1.6,"feet":1,"h":5}],"Chamas Devastadoras":[{"src":"/fx/skills/fire_vortex.webp","fw":230,"fh":187,"frames":5,"where":1.6,"size":1.6,"feet":1,"h":20}],"Raízes Esmagadoras":[{"src":"/fx/skills/thorns.webp","fw":230,"fh":110,"frames":5,"where":1.9,"size":1.6,"feet":1,"h":95}],"Fúria da Floresta":[{"src":"/fx/skills/thorns.webp","fw":230,"fh":110,"frames":5,"where":1.5,"size":1.6,"feet":1,"h":95},{"src":"/fx/skills/crimson_slash.webp","fw":230,"fh":196,"frames":5,"where":1.3,"size":1.6,"feet":1,"h":5,"delay":0.2}],"Sopro da Chama Abissal":[{"src":"/fx/skills/fire_lion.webp","fw":230,"fh":124,"frames":5,"where":"path","size":1.6,"feet":0,"h":25,"dur":0.85},{"src":"/fx/skills/flame_crash.webp","fw":193,"fh":200,"frames":5,"where":1.6,"size":1.6,"feet":1,"h":25,"delay":0.45}],"Garras Ígneas":[{"src":"/fx/skills/crimson_slash.webp","fw":230,"fh":196,"frames":5,"where":1.7,"size":1.6,"feet":1,"h":5}],"Ceifa das Almas":[{"src":"/fx/skills/shadow_wave.webp","fw":230,"fh":193,"frames":5,"where":1.8,"size":1.6,"feet":1,"h":285}],"Grito do Além":[{"src":"/fx/skills/demon_shadow.webp","fw":193,"fh":200,"frames":5,"where":1.8,"size":1.6,"feet":1,"h":330}],"Nevasca Ancestral":[{"src":"/fx/skills/frost_bloom.webp","fw":190,"fh":200,"frames":5,"where":2.0,"size":1.6,"feet":1,"h":200}],"Presas de Gelo":[{"src":"/fx/skills/ice_spikes.webp","fw":230,"fh":108,"frames":5,"where":1.8,"size":1.6,"feet":1,"h":205}],"Terremoto Abissal":[{"src":"/fx/skills/arcane_quake.webp","fw":230,"fh":197,"frames":5,"where":2.0,"size":1.6,"feet":1,"h":230}],"Punho de Rocha":[{"src":"/fx/skills/golden_slash.webp","fw":208,"fh":200,"frames":5,"where":1.8,"size":1.6,"feet":1,"h":40}],"Sopro Carmesim":[{"src":"/fx/skills/fire_lion.webp","fw":230,"fh":124,"frames":5,"where":"path","size":1.7,"feet":0,"h":25,"dur":0.85},{"src":"/fx/skills/flame_crash.webp","fw":193,"fh":200,"frames":5,"where":1.7,"size":1.6,"feet":1,"h":25,"delay":0.45}],"Chuva de Meteoros":[{"src":"/fx/skills/meteor.webp","fw":230,"fh":122,"frames":5,"where":2.1,"size":1.6,"feet":1,"h":20}],"Lança das Correntes":[{"src":"/fx/skills/chain_spear.webp","fw":211,"fh":200,"frames":5,"where":2.0,"size":1.6,"feet":1,"h":280}],"Colapso Sombrio":[{"src":"/fx/skills/black_hole.webp","fw":230,"fh":124,"frames":5,"where":2.1,"size":1.6,"feet":1,"h":275}],"Raio Infernal":[{"src":"/fx/skills/purple_lightning.webp","fw":203,"fh":200,"frames":5,"where":2.0,"size":1.6,"feet":1,"h":280}],"Ceifa da Ascensão":[{"src":"/fx/skills/purple_ring.webp","fw":230,"fh":188,"frames":5,"where":2.0,"size":1.6,"feet":1,"h":285}],"Prisão de Almas":[{"src":"/fx/skills/amethyst_crystal.webp","fw":230,"fh":176,"frames":5,"where":2.0,"size":1.6,"feet":1,"h":250}],"Raízes Primordiais":[{"src":"/fx/skills/thorns.webp","fw":230,"fh":110,"frames":5,"where":2.0,"size":1.6,"feet":1,"h":95}],"Garras Selvagens":[{"src":"/fx/skills/crimson_slash.webp","fw":230,"fh":196,"frames":5,"where":1.8,"size":1.6,"feet":1,"h":5},{"src":"/fx/skills/blood_crystals.webp","fw":230,"fh":114,"frames":5,"where":1.4,"size":1.6,"feet":1,"h":355,"delay":0.25}],"Lâmina do Abismo":[{"src":"/fx/skills/violet_spiral.webp","fw":230,"fh":177,"frames":5,"where":2.1,"size":1.6,"feet":1,"h":290}],"Correntes do Abismo":[{"src":"/fx/skills/chain_spear.webp","fw":211,"fh":200,"frames":5,"where":2.1,"size":1.6,"feet":1,"h":280}],"Cataclismo Sombrio":[{"src":"/fx/skills/dark_vortex.webp","fw":230,"fh":196,"frames":5,"where":2.1,"size":1.6,"feet":1,"h":285},{"src":"/fx/skills/black_hole.webp","fw":230,"fh":124,"frames":5,"where":1.7,"size":1.6,"feet":1,"h":275,"delay":0.3}]};
const BOSSES={"Golem do Abismo":[{"name":"Terremoto Abissal","icon":"🪨","effect":"stun","label":"STUN","color":"#ffe56b"},{"name":"Punho de Rocha","icon":"👊","effect":"bleed","label":"SANGRAMENTO","color":"#ff3155"}],"Dragão Carmesim":[{"name":"Sopro Carmesim","icon":"🐉","effect":"burn","label":"QUEIMADURA","color":"#ff6a2f"},{"name":"Chuva de Meteoros","icon":"☄️","effect":"burn","label":"QUEIMADURA","color":"#ff6a2f"}],"Rei Demônio":[{"name":"Lança das Correntes","icon":"⛓️","effect":"stun","label":"STUN","color":"#ffe56b"},{"name":"Colapso Sombrio","icon":"🌑","effect":"bleed","label":"SANGRAMENTO","color":"#c4b5fd"},{"name":"Raio Infernal","icon":"⚡","effect":"burn","label":"QUEIMADURA","color":"#ff6a2f"}],"Ceifador da Ascensão":[{"name":"Ceifa da Ascensão","icon":"💀","effect":"bleed","label":"SANGRAMENTO","color":"#c4b5fd"},{"name":"Prisão de Almas","icon":"🔮","effect":"freeze","label":"CONGELAMENTO","color":"#7ee7ff"}],"Guardião Primordial":[{"name":"Raízes Primordiais","icon":"🌿","effect":"stun","label":"STUN","color":"#a3e635"},{"name":"Garras Selvagens","icon":"🐾","effect":"bleed","label":"SANGRAMENTO","color":"#ff3155"}],"Azrathor, o Cavaleiro do Abismo":[{"name":"Lâmina do Abismo","icon":"🗡️","effect":"bleed","label":"SANGRAMENTO","color":"#c4b5fd"},{"name":"Correntes do Abismo","icon":"⛓️","effect":"stun","label":"STUN","color":"#ffe56b"},{"name":"Cataclismo Sombrio","icon":"🌑","effect":"burn","label":"QUEIMADURA","color":"#ff6a2f"}]};
try{Object.entries(BOSSES).forEach(([n,l])=>{if(typeof rmBossSpecials!=='undefined'&&!rmBossSpecials[n])rmBossSpecials[n]=l})}catch(e){}
window.FRMBossArt=ART;

function artBox(el){let best=null,area=0;[el,...el.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect(),a=r.width*r.height;if(a>area&&(e===el||/url\(/.test(getComputedStyle(e).backgroundImage)||e.tagName==='IMG')){area=a;best=r}});return best||el.getBoundingClientRect()}
const live=new Set();
function playOn(field,fromEl,toEl,list,opt={}){
  try{
    if(!field||!fromEl||!toEl||!list||document.hidden)return;
    const f=field.getBoundingClientRect(),a=artBox(fromEl),t=artBox(toEl);if(!f.width||!t.width)return;
    const c=document.createElement('canvas'),dpr=Math.min(2,devicePixelRatio||1),w=field.clientWidth,h=field.clientHeight;
    c.width=Math.ceil(w*dpr);c.height=Math.ceil(h*dpr);c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:'+(opt.z||39);c.dataset.bossfx='1';field.appendChild(c);
    const ctx=c.getContext('2d');const x0=f.left+field.clientLeft,y0=f.top+field.clientTop;
    const fx=new SkillFX({scale:Math.max(.8,Math.min(4,t.height/48)),ground:t.height/2});
    fx.playSheets(list,{from:{x:a.left+a.width/2-x0,y:a.top+a.height/2-y0},to:{x:t.left+t.width/2-x0,y:t.top+t.height/2-y0}});
    let last=performance.now(),start=last;live.add(c);
    (function frame(now){try{if(!c.isConnected||now-start>(opt.max||9000)){c.remove();live.delete(c);return}fx.update(Math.min(.05,(now-last)/1000));last=now;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);fx.begin(ctx,w,h);fx.draw(ctx);fx.end(ctx,w,h);if(fx.active||c.dataset.hold)requestAnimationFrame(frame);else{c.remove();live.delete(c)}}catch(e){c.remove();live.delete(c)}})(start);
    return c;
  }catch(e){console.warn('bossFx',e)}
}
/* carga: os 2 primeiros quadros pulsando no chefe durante o ataque carregado */
function chargeList(name,ms){const l=ART[name];if(!l)return null;const b=l[0];return [Object.assign({},b,{where:'caster',size:(b.size||1.6)*.8,loop:[0,1,2,1],lfps:5,dur:ms/1000,alpha:.75,noImpact:1,delay:0})]}
let chargeCanvas=null;
function clearCharge(){if(chargeCanvas){chargeCanvas.remove();chargeCanvas=null}}
function hook(){
  const B=window.BattleFX;if(!B||B._bossArt)return false;B._bossArt=1;
  const cs=B.castStart,sp=B.special,br=B.castBreak,cc=B.castClear;
  B.castStart=function(a){const r=cs.apply(this,arguments);try{clearCharge();const l=a&&chargeList(a.name,Math.max(800,(a.end||0)-Date.now()));if(l)chargeCanvas=playOn(document.querySelector('#game .battle'),document.getElementById('mob'),document.getElementById('runner'),l,{z:13})}catch(e){}return r};
  B.special=function(a,onImpact){clearCharge();const l=a&&ART[a.name];if(l){a=Object.assign({},a,{art:1,hitAt:420});playOn(document.querySelector('#game .battle'),document.getElementById('mob'),document.getElementById('runner'),l)}return sp.call(this,a,onImpact)};
  if(br)B.castBreak=function(){clearCharge();return br.apply(this,arguments)};
  if(cc)B.castClear=function(){return cc.apply(this,arguments)};
  return true;
}
if(!hook()){const t=setInterval(()=>{if(hook())clearInterval(t)},500)}

/* ---------- Torre Divina: ataques especiais nos andares de chefe ---------- */
const TOWER=['Lança das Correntes','Colapso Sombrio','Sopro Carmesim','Nevasca Ancestral','Lâmina do Abismo','Raio Infernal','Terremoto Abissal','Ceifa da Ascensão'];
function towerHook(){
  const orig=window.divineTick;if(typeof orig!=='function'||orig._bossArt)return false;
  const w=function(){
    try{
      const r=typeof divineRun!=='undefined'?divineRun:null;
      if(r&&r.floor%10===0&&r.enemyHp>0&&r.hp>0){
        const now=Date.now();
        if(!r.bossNext)r.bossNext=now+6000;
        if(r.bossCast&&now>=r.bossCast.at){
          const n=r.bossCast.name;r.bossCast=null;r.bossNext=now+9000+Math.random()*5000;
          const arena=document.getElementById('divineArena'),hero=document.getElementById('divineHero'),mob=document.getElementById('divineMob');
          playOn(arena,mob,hero,ART[n],{z:30});
          setTimeout(()=>{try{if(divineRun!==r||r.hp<=0)return;const S=calcStats(),d=Math.max(1,Math.round(r.enemyAtk*1.8*100/(100+Math.max(0,S.def))*(r.guard>0?.55:1)));r.hp=Math.max(0,r.hp-d);if(typeof floatDamage==='function')floatDamage('divineHero','-'+d,'#ff6a8a');const no=document.getElementById('divineNotice');if(no)no.textContent='⚠️ '+n+'!';divineHud()}catch(e){}},420);
        }else if(!r.bossCast&&now>=r.bossNext){
          const n=TOWER[Math.floor(Math.random()*TOWER.length)];r.bossCast={name:n,at:now+2200};
          const no=document.getElementById('divineNotice');if(no)no.textContent='⚠️ O chefe está carregando '+n+'...';
          playOn(document.getElementById('divineArena'),document.getElementById('divineMob'),document.getElementById('divineHero'),chargeList(n,2200),{z:29});
        }
      }
    }catch(e){}
    return orig.apply(this,arguments);
  };
  w._bossArt=1;window.divineTick=w;return true;
}
if(!towerHook()){const t=setInterval(()=>{if(towerHook())clearInterval(t)},700)}
window.FRMBossFx={playOn,ART};
