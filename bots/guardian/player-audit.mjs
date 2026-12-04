export function auditPlayer(row) {
 const alerts=[];
 const add=(field,reason)=>alerts.push({field,reason,severity:'warning'});
 const p=row?.player;
 if(!p||typeof p!=='object'||Array.isArray(p)){add('player','invalid_save');return alerts;}
 for(const key of ['gold','crystals','petCoins','stones','xp','skillPts','statPts']){
  if(key in p && (!Number.isFinite(p[key])||p[key]<0))add(key,'invalid_nonnegative_value');
 }
 for(const key of ['level','stage']){
  if(!Number.isSafeInteger(p[key])||p[key]<1)add(key,'invalid_progression');
  if(row[key]!=null&&row[key]!==p[key])add(key,'summary_mismatch');
 }
 for(const key of ['bag','pets','petEggs'])if(key in p&&!Array.isArray(p[key]))add(key,'invalid_collection');
 if('equip' in p&&(!p.equip||typeof p.equip!=='object'||Array.isArray(p.equip)))add('equip','invalid_equipment');
 return alerts;
}
