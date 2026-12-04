const fields=['gold','crystals','petCoins','stones','level','stage','xp'];
export function snapshot(row){
 if(!row?.player||typeof row.player.characterId!=='string'||!row.player.characterId)throw new Error('Missing character identity');
 const values={};
 for(const key of fields)if(Number.isFinite(row.player[key]))values[key]=row.player[key];
 return {characterId:row.player.characterId,observedAt:row.updated_at,values};
}
export function compareSnapshots(before,after){
 if(!before?.characterId||before.characterId!==after?.characterId)throw new Error('Different characters');
 const start=Date.parse(before.observedAt),end=Date.parse(after.observedAt);
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw new Error('Invalid snapshot chronology');
 return fields.filter(k=>Number.isFinite(before.values[k])&&Number.isFinite(after.values[k])&&before.values[k]!==after.values[k]).map(field=>({field,before:before.values[field],after:after.values[field],delta:after.values[field]-before.values[field],classification:'unverified_change'}));
}
