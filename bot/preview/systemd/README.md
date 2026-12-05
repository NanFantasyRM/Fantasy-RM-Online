# Executor contínuo de teste

Use uma máquina Linux já disponível e ligada continuamente. O serviço local serve
somente no loopback. Cada bot tem um processo com reinício automático e uma
pasta de credenciais separada. O executor usa apenas o broker e o jogo de teste.

## Preparação

- Use um checkout da branch `guardian-rm` em `/opt/fantasy-rm-test`, sem segredos
  na árvore do repositório.
- Disponibilize Node.js 22 ou superior, Python 3, curl, FFmpeg e FFprobe.
  Instale a versão de Playwright usada no workflow de teste e seu Chromium em
  `/opt/fantasy-rm-test/chromium`.
- Prepare os usuários e grupos sem acesso interativo `rm-test`, para o
  servidor local, e `rm-media-sentinel` e `rm-media-tester`, para os executores.
  O checkout deve ser legível pelos três, e o Chromium pelos executores. Copie
  os arquivos de unidade para a pasta de unidades do sistema.
- Em cada diretório `/var/lib/rm-media-sentinel` ou `/var/lib/rm-media-tester`,
  proprietário igual ao usuário do respectivo bot e modo `0700`, a credencial inicial fica em
  `credential.json`, com modo `0600` e formato `{"active":"<credencial>"}`.
  O gerenciador renova a credencial e persiste a próxima antes de trocar o hash.
  A credencial inicial é provisionada uma vez para cada bot. Nunca use a mesma
  pasta de credenciais em dois executores.

## Operação depois da aprovação

As unidades devem permanecer desativadas até a aprovação da execução permanente
no Messenger de teste. Após aprovação e provisionamento, cada instância pode
ser habilitada separadamente. A fila exige a credencial e o bot habilitado no
backend. Os estados no Messenger usam o último contato autenticado e a
existência de tarefa com prazo de execução ativo.

O systemd reinicia o executor após saída e inicializa a instância junto com a
máquina. Interrupções durante uma captura fazem a tarefa expirar para evitar
reexecução indevida. Após o retorno, o executor consome os próximos pedidos.
Uma indisponibilidade mais longa que a validade da credencial exige
reprovisionamento autorizado. O tempo de resposta depende da conectividade e
do intervalo de consulta de um minuto por bot.

## Jogo em sessão de serviço de leitura

O modo de captura dentro do jogo usa as contas de teste fixas do Sentinel e
Tester. Requer um fator TOTP dedicado para cada executor, vinculado à conta
correspondente. A configuração manual do Google Authenticator continua ativa.

Provisione na pasta privada de cada bot um arquivo de modo `0600`, fora do Git,
em formato JSON com `password`, `factorId`, `totp` e `serviceToken`. O último
é a credencial de escopo `game_login`, independente da credencial de fila.
Em `game.env`, informe somente `RM_GAME_CREDENTIAL_FILE` com o caminho absoluto
do arquivo privado. Nunca inclua valores secretos em logs ou no Messenger.

O modo deve ser validado com habilitação temporária no banco de teste. O executor
usa MFA real e vincula sua sessão ao próprio bot por até quatro minutos. O
backend permite leitura apenas dos salvamentos do próprio bot e registra as
ações de navegação previstas. O navegador encerra a sessão após a mídia.
