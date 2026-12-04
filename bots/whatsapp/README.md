# WhatsApp dos bots — configuração de teste

O webhook e o processador estão instalados no projeto Supabase `syowzuezyhpowklpyntl`. Use um único número WhatsApp Business de teste. A mesma conversa aceita `/guardian`, `/sentinel`, `/tester`, `/status`, `/relatorio` e `/ajuda`. Também aceita o nome dos três bots, com ou sem RM.

## Configuração pelo titular da conta

1. Abra **Meus apps** na Meta. Use um app com o produto **WhatsApp** ligado à conta WhatsApp Business e abra **WhatsApp → API Setup**. Selecione o número de teste. Copie o **Phone Number ID**, que é diferente do número exibido em formato de telefone. Na lista de destinatários de teste, adicione o seu telefone e confirme o código recebido. [Meta — Meus apps](https://developers.facebook.com/apps/)
2. Na seção **Configurações do app → Básico**, recupere o **App Secret**. Para a primeira validação, use o **Access Token** gerado em **WhatsApp → API Setup**. Para execução contínua, o administrador da conta pode provisionar um token de usuário de sistema com acesso ao número e permissão `whatsapp_business_messaging`. Configure a versão da Graph API usada no próprio exemplo do painel. [Visão geral oficial da WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/)
3. Gere dois valores aleatórios independentes no seu gerenciador de senhas. Use um valor como token de verificação do webhook e o outro como token do processador. Coloque os valores diretamente no painel de teste. [Segredos das Edge Functions de teste](https://supabase.com/dashboard/project/syowzuezyhpowklpyntl/functions/secrets)

| Nome no Supabase | Valor |
|---|---|
| `WHATSAPP_APP_SECRET` | App Secret da Meta |
| `WHATSAPP_ACCESS_TOKEN` | Token da Cloud API |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone Number ID da Meta |
| `WHATSAPP_GRAPH_VERSION` | Versão do painel, no formato `vNN.N` |
| `WHATSAPP_ALLOWED_SENDERS` | Seu telefone aprovado com DDI, somente dígitos. Use vírgulas se adicionar outros testadores |
| `WHATSAPP_VERIFY_TOKEN` | Primeiro segredo gerado por você |
| `WHATSAPP_WORKER_TOKEN` | Segundo segredo, com pelo menos 32 caracteres |

4. Abra o **Vault** do Supabase de teste e crie `whatsapp_worker_token`. Use exatamente o mesmo valor de `WHATSAPP_WORKER_TOKEN`. O agendamento no banco só chama o processador se houver uma solicitação pendente e um token configurado. [Vault do projeto de teste](https://supabase.com/dashboard/project/syowzuezyhpowklpyntl/integrations/vault/secrets)
5. No app da Meta, abra **WhatsApp → Configuration → Webhooks**. Use o callback `https://syowzuezyhpowklpyntl.supabase.co/functions/v1/whatsapp-bots` e o valor de `WHATSAPP_VERIFY_TOKEN`. Valide, habilite o campo **messages** e confirme que o app está inscrito na conta WhatsApp Business usada para o teste. [Webhooks da Meta](https://developers.facebook.com/docs/graph-api/webhooks/)
6. Envie `/ajuda` do telefone autorizado ao número de teste e aguarde a execução do processador. Em seguida, envie `/guardian` para conferir o resumo da auditoria. Use o mesmo número para todos os bots. `/sentinel` e `/tester` ainda respondem que suas fontes de status não foram conectadas. Confirme o recebimento da resposta no seu próprio telefone.

## Estado operacional

A fila persiste e deduplica o ID de cada mensagem recebida da Meta. O processador reserva uma mensagem por vez e marca falhas ou resultados ambíguos para revisão, sem reenviar automaticamente. Respostas ficam restritas à lista de telefones autorizados. Para alertas proativos fora da janela de atendimento, será preciso aprovar templates na Meta e conectar o disparo desses alertas ao processador. O upload de mídia existe no módulo de transporte, mas as respostas do processador atual são de texto.

Os testes usam webhook assinado com credencial fictícia e transações SQL revertidas. O primeiro recebimento e envio reais dependem das configurações acima. Os segredos devem ficar exclusivamente nos painéis de configuração.
