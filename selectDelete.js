/* FantasyRM — excluir personagem direto na Seleção de Heróis (usa a mesma janela de confirmação "Digite EXCLUIR" do jogo) */
(function(){
'use strict';
const CSS=`.frsDelHero{display:flex;align-items:center;justify-content:center;gap:6px;margin:10px auto 0;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,92,115,.45);background:rgba(60,10,20,.55);color:#ffb4c0;font:800 12px 'Nunito Sans',system-ui,sans-serif;letter-spacing:.02em;cursor:pointer}
.frsDelHero:active{transform:scale(.97)}`;
function inject(){if(document.getElementById('frsDelCSS'))return;const s=document.createElement('style');s.id='frsDelCSS';s.textContent=CSS;document.head.appendChild(s)}
let fromSelect=false;
function onSelect(){const s=document.getElementById('select');return s&&!s.classList.contains('hidden')}
function addButton(slot){
  try{
    const root=document.getElementById('rmHeroCarousel');if(!root)return;
    root.querySelector('.frsDelHero')?.remove();
    const p=typeof characterSlotRows!=='undefined'&&characterSlotRows[slot]?.player;if(!p)return;
    inject();
    const b=document.createElement('button');b.type='button';b.className='frsDelHero';b.innerHTML='🗑️ Excluir este personagem';
    b.onclick=()=>window.FRMSelectDelete.ask(slot);
    const play=root.querySelector('[onclick*="chooseCharacterSlot"]');if(play&&play.parentElement){b.style.marginTop='12px';play.insertAdjacentElement('afterend',b)}else root.appendChild(b);
  }catch(e){}
}
function ask(slot){
  if(!onSelect()||typeof P==='undefined')return;
  const p=characterSlotRows[slot]?.player;if(!p)return;
  fromSelect=true;activeCharacterSlot=slot;
  P=JSON.parse(JSON.stringify(p));           // só para a janela mostrar nome/classe/nível; o combate não é iniciado
  if(typeof timer!=='undefined'&&timer){clearInterval(timer);timer=null}
  openRmDeleteDialog();
}
function cleanup(){
  if(!fromSelect)return;fromSelect=false;
  if(onSelect()){ if(typeof timer!=='undefined'&&timer){clearInterval(timer);timer=null} P=null; }
}
function hook(){
  if(typeof renderCharacterSlotCarousel!=='function'||renderCharacterSlotCarousel._frsDel)return false;
  const r=renderCharacterSlotCarousel;
  const w=function(slot){const out=r.apply(this,arguments);addButton(slot);return out};w._frsDel=1;window.renderCharacterSlotCarousel=w;
  const c=closeRmDeleteDialog;window.closeRmDeleteDialog=function(){const out=c.apply(this,arguments);if(fromSelect)setTimeout(()=>{if(!window.rmDeleteApproved&&!(typeof characterDeleteInProgress!=='undefined'&&characterDeleteInProgress))cleanup()},0);return out};
  const d=deleteCharacter;window.deleteCharacter=async function(){const was=fromSelect;try{return await d.apply(this,arguments)}finally{if(was)cleanup()}};
  return true;
}
if(!hook()){const t=setInterval(()=>{if(hook())clearInterval(t)},400)}
window.FRMSelectDelete={ask};
})();
