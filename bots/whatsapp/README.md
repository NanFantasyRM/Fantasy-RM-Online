# WhatsApp Business Cloud API — ambiente de teste

O módulo `cloud-api.mjs` processa o desafio do webhook, verifica a assinatura do corpo bruto, restringe remetente e número de negócio e produz comandos de leitura. Os comandos habilitados são `/guardian`, `/sentinel` e `/tester`. O cliente de saída prepara texto, templates e mídia por ID após upload. O módulo é exercitado com uma Meta simulada.

## Configuração da conta Meta

O titular ou administrador da conta precisa disponibilizar um app com o produto WhatsApp, uma conta WhatsApp Business, o ID de um número de teste e o destinatário autorizado. Cadastre os segredos da aplicação e o token de acesso no ambiente de teste por um canal seguro. Aprove ou disponibilize templates de alerta proativo conforme necessário.

## Integração do runtime

Exponha apenas o endpoint de webhook no ambiente de teste. Configure o callback HTTPS e o campo `messages` no app Meta. Passe o segredo do app, token de verificação, ID do número e lista de destinatários aprovados ao módulo. Conecte uma fila durável cujo identificador único seja o ID da mensagem recebida. O consumidor deve ler somente relatórios permitidos e enviar respostas por meio do cliente. A configuração atual ainda não tem endpoint publicado, fila conectada ou credenciais da Meta. Use MP4 para vídeo de saída. Os vídeos WebM gravados pelo Playwright requerem conversão antes do envio.
