// Fantasy RM Online — catálogo inicial de molduras cosméticas.
// Dados declarativos; integrar ao renderizador e persistência por personagem.
// Nenhuma moldura concede atributos ou vantagens de combate.
window.RM_PORTRAIT_FRAMES = Object.freeze([
 {id:'iniciante',name:'Aventureiro',rarity:'comum',source:'Criar personagem',effect:'none'},
 {id:'cacador',name:'Caçador de Monstros',rarity:'comum',source:'Derrotar 500 monstros',effect:'none'},
 {id:'veterano',name:'Veterano',rarity:'rara',source:'Alcançar nível 50',effect:'blue-glow'},
 {id:'conquistador',name:'Conquistador',rarity:'rara',source:'Concluir 100 missões diárias',effect:'blue-glow'},
 {id:'duelista',name:'Duelista',rarity:'epica',source:'Vencer 50 duelos PvP',effect:'red-pulse'},
 {id:'gladiador',name:'Gladiador',rarity:'lendaria',source:'Vencer 250 duelos PvP',effect:'flames'},
 {id:'guardiao-guilda',name:'Guardião da Guilda',rarity:'epica',source:'Participar de 50 batalhas do Boss da Guilda',effect:'gold-glow'},
 {id:'heroi-guilda',name:'Herói da Guilda',rarity:'lendaria',source:'Participar de 200 batalhas do Boss da Guilda',effect:'gold-pulse'},
 {id:'explorador-abismo',name:'Explorador do Abismo',rarity:'epica',source:'Concluir 100 dungeons',effect:'purple-glow'},
 {id:'matador-chefes',name:'Matador de Chefes',rarity:'lendaria',source:'Derrotar 100 chefes',effect:'flames'},
 {id:'bencao-divina',name:'Bênção Divina',rarity:'lendaria',source:'Concluir 100 andares da Torre Divina',effect:'starlight'},
 {id:'adm-exclusivo',name:'Administrador',rarity:'adm',source:'Exclusiva para administrador autorizado; ativação opcional',effect:'admin-crown'},
 {id:'evento-exclusivo',name:'Lenda do Evento',rarity:'evento',source:'Recompensa de evento especial',effect:'rainbow'}
]);
