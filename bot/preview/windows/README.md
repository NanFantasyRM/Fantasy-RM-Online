# Sentinel e Tester no Windows

Use o Windows 10 ou 11 de 64 bits, o ZIP completo da branch `guardian-rm` e
uma sessão com acesso administrativo local. Extraia o ZIP e abra
`Instalar-Bots-Teste.cmd`. A instalação usa WinGet para as dependências ausentes.
Ela verifica Node.js 22+, FFmpeg e FFprobe e instala a versão fixada de
Playwright se necessário. O executor usa o Google Chrome instalado para todos os usuários, pelo canal `chrome`, em segundo plano. A gravação usa o FFmpeg do sistema. O instalador preserva as dependências existentes e não baixa o Chromium.

O instalador prepara contas locais padrão independentes:
`rm-media-sentinel` e `rm-media-tester`. Escolha senhas locais próprias para
elas. Os arquivos da aplicação vão para Program Files. Cada bot grava
credenciais DPAPI vinculadas à própria conta Windows dentro de um diretório
privado em ProgramData. A senha da conta Windows é usada pelo Agendador de
Tarefas para iniciar o processo sem sessão interativa.

## Provisionamento inicial

Ao aceitar provisionar no instalador, a janela da conta local do bot pede sua
senha de jogo e uma confirmação pelo Google Authenticator já configurado.
Ela cadastra um fator dedicado para o executor e grava a semente com DPAPI.
Confirmar um novo fator pode encerrar outras sessões da própria conta do bot.
Os fatores manuais existentes permanecem cadastrados. A janela pede MFA
administrativo do Messenger para registrar somente os hashes das credenciais
de fila e de jogo. Ela não habilita a automação no Supabase.

Use apenas a janela local do instalador. Não coloque senhas, códigos ou
sementes no chat, no GitHub ou em arquivos de configuração. As credenciais
iniciais vencem em 24 horas, então faça o provisionamento perto do teste.

## Primeiro teste e operação

Abra `Gerenciar-Bots-Teste.cmd` na pasta de instalação. O menu mostra o estado
local das tarefas e inicia um teste de uma execução para cada bot, uma vez
liberada a janela supervisionada no Supabase de teste. Pausa, retomada e
revogação usam o [Messenger de teste](https://fantasy-rm-online-git-guardian-rm-fantasy-rm-online.vercel.app/messenger/).
O menu também encerra o processo local.

O teste esperado é um pedido de captura na fila para cada bot, primeiro
Sentinel e depois Tester. O executor precisa confirmar o personagem antes de
capturar inventário, equipamentos, habilidades e dungeons.

As tarefas de boot são instaladas **desativadas**. Estão prontas para iniciar
com Windows e tentar reiniciar após falha quando aprovadas e habilitadas.
O computador precisa permanecer ligado, com acesso à rede e sem suspensão,
para receber tarefas continuamente. Não use a instalação contra a produção.
