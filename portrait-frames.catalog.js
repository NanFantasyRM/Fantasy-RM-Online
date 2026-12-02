// Fantasy RM Online — 13 molduras cosméticas, desbloqueadas por conquistas.
// A validação de desbloqueio e equipar deve ocorrer no servidor; nunca confiar apenas no cliente.
window.RM_PORTRAIT_FRAMES = Object.freeze([
 {id:'nivel-30',name:'Despertar',rarity:'comum',source:'Alcançar nível 30',type:'level',target:30,effect:'blue-glow'},
 {id:'nivel-60',name:'Veterano',rarity:'rara',source:'Alcançar nível 60',type:'level',target:60,effect:'blue-glow'},
 {id:'nivel-90',name:'Elite',rarity:'epica',source:'Alcançar nível 90',type:'level',target:90,effect:'purple-glow'},
 {id:'nivel-120',name:'Ascendente',rarity:'lendaria',source:'Alcançar nível 120',type:'level',target:120,effect:'gold-glow'},
 {id:'nivel-150',name:'Transcendente',rarity:'lendaria',source:'Alcançar nível 150',type:'level',target:150,effect:'starlight'},
 {id:'pvp-100',name:'Duelista',rarity:'epica',source:'Vencer 100 duelos PvP',type:'pvp_wins',target:100,effect:'red-pulse'},
 {id:'pvp-500',name:'Gladiador',rarity:'lendaria',source:'Vencer 500 duelos PvP',type:'pvp_wins',target:500,effect:'flames'},
 {id:'dungeon-100',name:'Explorador',rarity:'epica',source:'Concluir 100 dungeons',type:'dungeon_completions',target:100,effect:'purple-glow'},
 {id:'dungeon-500',name:'Senhor do Abismo',rarity:'lendaria',source:'Concluir 500 dungeons',type:'dungeon_completions',target:500,effect:'starlight'},
 {id:'boss-100',name:'Matador de Chefes',rarity:'lendaria',source:'Derrotar 100 chefes',type:'boss_kills',target:100,effect:'flames'},
 {id:'guild-100',name:'Guardião da Guilda',rarity:'epica',source:'Participar de 100 batalhas de guilda',type:'guild_battles',target:100,effect:'gold-pulse'},
 {id:'evento-exclusivo',name:'Lenda do Evento',rarity:'evento',source:'Conquista especial de evento',type:'event',target:1,effect:'rainbow'},
 {id:'adm-exclusivo',name:'Administrador',rarity:'adm',source:'Exclusiva de administrador autorizado',type:'admin',target:1,effect:'admin-crown'}
]);