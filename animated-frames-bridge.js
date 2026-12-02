/* Fantasy RM: visual-only bridge for uploaded animated frames.
   Existing portrait unlock/equip remains validated by Supabase RPC. */
import { AVATAR_FRAMES, attachAvatarFrame, attachGoddessFrame } from './avatarFrames.js';

const effectByFrame = {
  'iniciante':'ouro','nivel-30':'gelo','nivel-60':'raio',
  'nivel-90':'arcano','nivel-120':'ouro','nivel-150':'cosmico',
  'pvp-100':'chamas','pvp-500':'chamas',
  'dungeon-100':'arcano','dungeon-500':'sombra',
  'boss-100':'chamas','guild-100':'natureza',
  'evento-exclusivo':'prisma','adm-exclusivo':'ouro'
};
const available = new Set(AVATAR_FRAMES.map(x=>x.id));
const choose = id => {
  const selected = effectByFrame[id] || id;
  return available.has(selected) ? selected : (available.has('ouro') ? 'ouro' : AVATAR_FRAMES[0]?.id);
};
const avatarInstances = new WeakMap();
const goddessInstances = new WeakMap();
const attached = new Set();
const rarities = ['branco','verde','azul','roxo','amarelo','laranja','abissal'];
function rarityOf(el) {
  const label = (el.querySelector('small')?.textContent || '').trim().toLowerCase();
  const found = rarities.find(r=>label.includes(r));
  return found || 'dourado';
}
function decoratePortrait(el) {
  const id = el.dataset.frame || 'iniciante', key = choose(id);
  if (!key) return;
  const prior = avatarInstances.get(el);
  if (prior) { if (prior.id !== key) prior.setFrame(key); return; }
  try {
    const instance = attachAvatarFrame(el,key);
    avatarInstances.set(el,instance);
    attached.add(el);
    el.classList.add('rmAnimatedPortrait');
  } catch(err) { console.warn('Moldura do retrato:',err); }
}
function decorateGoddess(el) {
  const rarity = rarityOf(el);
  const prior = goddessInstances.get(el);
  if (prior?.rarity === rarity) return;
  if (prior) prior.handle.destroy();
  try {
    const handle = attachGoddessFrame(el,{rarity});
    goddessInstances.set(el,{handle,rarity});
    attached.add(el);
    el.classList.add('rmAnimatedGoddess');
  } catch(err) { console.warn('Moldura da deusa:',err); }
}
function scan() {
  document.querySelectorAll('.rmPortrait').forEach(decoratePortrait);
  document.querySelectorAll('.gdCard').forEach(decorateGoddess);
  const menu=document.getElementById('rmPortraitMenu');
  if(menu){
    const title=menu.querySelector('h3');
    const frame=(window.RM_PORTRAIT_FRAMES||[]).find(f=>f.name===title?.textContent);
    if(frame && !menu.querySelector('.rmFramePreview')){
      const preview=document.createElement('div');
      preview.className='rmFramePreview';preview.dataset.frame=frame.id;
      preview.style.cssText='position:relative;width:100px;height:100px;margin:14px auto;border-radius:20%;background:radial-gradient(circle,#384a70,#111728)';
      const caption=document.createElement('span');caption.textContent='Prévia da moldura';
      caption.style.cssText='position:absolute;left:0;right:0;bottom:-24px;text-align:center;font-size:11px;color:#b9c7e5';
      preview.append(caption);title.insertAdjacentElement('afterend',preview);
      try{const fx=attachAvatarFrame(preview,choose(frame.id));avatarInstances.set(preview,fx);attached.add(preview)}catch(e){}
    }
  }
  // The animation loop retains instances, so explicitly destroy removed DOM frames.
  for(const el of attached){
    if(el.isConnected) continue;
    avatarInstances.get(el)?.destroy();
    goddessInstances.get(el)?.handle.destroy();
    avatarInstances.delete(el);goddessInstances.delete(el);attached.delete(el);
  }
}
let pending = false;
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(()=>{pending=false;scan();});
}
const css=document.createElement('style');
css.id='rm-animated-frame-bridge';
css.textContent=`
.rmPortrait.rmAnimatedPortrait{overflow:visible!important;border-color:transparent!important}
.rmPortrait.rmAnimatedPortrait .rmPortraitFace{border-radius:inherit}
.rmPortrait.rmAnimatedPortrait .rmPortraitFrame{border-color:transparent!important;box-shadow:none!important;animation:none!important}
.rmPortrait.rmAnimatedPortrait .af-canvas{z-index:8!important}
.gdCard.rmAnimatedGoddess{overflow:visible!important;isolation:isolate}
.gdCard.rmAnimatedGoddess>.gdPortrait,.gdCard.rmAnimatedGoddess>.gdStars,.gdCard.rmAnimatedGoddess>b,.gdCard.rmAnimatedGoddess>small{position:relative;z-index:1}
.gdCard.rmAnimatedGoddess>.gf-shine,.gdCard.rmAnimatedGoddess>.gf-sp{pointer-events:none}
@media(prefers-reduced-motion:reduce){.rmPortrait.rmAnimatedPortrait .af-canvas{opacity:.9}}
`;
document.head.appendChild(css);
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
function start() {
  scan();
  new MutationObserver(records=>{
    if(records.some(r=>r.addedNodes.length||r.removedNodes.length||r.attributeName==='data-frame')) schedule();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-frame']});
}
