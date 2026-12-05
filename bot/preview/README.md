# Executor do preview protegido

Execute separadamente para Sentinel e Tester em um host de teste com Node 22,
Playwright e Chromium instalados. O executor consome uma verificação de entrada
da fila por vez. Use `node bot/preview/run.mjs sentinel` ou
`node bot/preview/run.mjs tester`.

Configure no gerenciador de segredos do executor:

- `RM_WORKER_TOKEN` com a credencial individual do bot.
- `RM_TEST_PUBLISHABLE_KEY` com a chave publicável do projeto de teste.
- `VERCEL_OIDC_TOKEN` com o token de uma identidade confiável que tenha acesso
  ao preview protegido.

Emita uma credencial aleatória de 32 bytes em hexadecimal, exclusiva por bot.
Calcule o SHA-256 da representação hexadecimal em UTF-8. Na sessão administrativa
do Messenger de teste, autenticada com segundo fator, chame
`rm_preview_worker_configure` com `p_bot` e o hash em `p_sha256`.
Entregue o segredo original somente ao executor correspondente.

A credencial expira em 24 horas. Para renovar, pare o executor, gere outro
segredo, registre o novo hash, atualize o segredo no executor e reinicie.
O banco substitui o hash anterior imediatamente. Para revogar, chame a mesma
RPC com `p_sha256` igual a nulo. Nenhuma chave administrativa do Supabase é
necessária no executor.

A evidência textual vai ao Messenger pela RPC existente. As capturas PNG e as
gravações WebM ficam no host em `bot/reports/<bot>/<tarefa>/`. Use um diretório
de trabalho privado fora de qualquer diretório servido por HTTP para essas
saídas. Esta credencial tem escopo de verificação da fila HTTP. A autenticação
do jogo e a entrega de mídia ao Messenger requerem integrações próprias.
