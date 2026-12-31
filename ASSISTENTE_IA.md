# Assistente de IA da Axis — como ligar

O chat já está no site (botão "Tirar dúvida com a IA"). Ele só responde depois que a função `assistente` estiver publicada com uma chave. Sem isso, ele mostra o botão de WhatsApp com o caso escrito.

## 1. Chave gratuita (Groq)
1. Crie conta em https://console.groq.com e gere uma chave em **API Keys**.
2. No Supabase do site: **Edge Functions → Secrets** e crie:
   - `AI_API_KEY` = a chave do Groq
   - (opcional) `ALLOWED_ORIGINS` = `https://seu-dominio.com.br`
3. Publique a função `supabase/functions/assistente` (o Lovable publica as funções da pasta `supabase/functions`; confirme em Edge Functions que `assistente` aparece).

## 2. Trocar de provedor
Mude só os secrets: `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`. Qualquer endpoint compatível com OpenAI serve (OpenRouter, Google Gemini, Mistral...).
Atenção: o plano gratuito do Gemini usa o conteúdo das conversas para melhorar produtos do Google. Para um site que recebe dados de clientes, prefira o Groq ou um plano pago.

### Usar o Claude (Anthropic) no lugar do Groq
A assinatura do app Claude (Pro/Max) não vem com chave de API. A API é cobrada à parte, por uso, numa conta do Claude Console (https://platform.claude.com).
1. Crie a conta no Console, coloque crédito e gere uma chave.
2. Nos secrets da função: `AI_BASE_URL` = `https://api.anthropic.com/v1`, `AI_API_KEY` = a chave do Console, `AI_MODEL` = um modelo Claude da lista em https://platform.claude.com/docs/en/models/overview (o Haiku é o mais barato, por exemplo `claude-haiku-5-5`).
3. A função já detecta o Claude e não manda `temperature`, que os modelos novos recusam.

A Anthropic diz que essa camada compatível com OpenAI serve para testar e comparar, e não é considerada solução de longo prazo para produção. Se o Claude virar o provedor fixo, o certo é trocar a chamada para a API nativa (`/v1/messages`), uma mudança pequena nesta função.

## 3. Como saber se a função está no ar
Abra no navegador `https://<project-ref>.supabase.co/functions/v1/assistente` com o header `apikey` (ou peça para o Lovable testar). A resposta `{"ok":true,"configured":true}` quer dizer que está publicada e com chave. `configured:false` quer dizer que falta o `AI_API_KEY`. Erro 404 quer dizer que a função não foi publicada nesse projeto.
Os erros do provedor aparecem nos logs da função (Edge Functions → assistente → Logs) com o status e a mensagem do provedor.

## 4. Manter o conteúdo igual ao site
Sempre que mudar serviços, dados da empresa ou o Radar normativo: `npm run gen:assistente` e faça commit do `knowledge.ts`.

## Limites que você precisa conhecer
- Plano gratuito do Groq (gpt-oss-120b): 30 pedidos/min, 1.000/dia, **8.000 tokens/min**, 200.000 tokens/dia. Cada resposta gasta ~2.500 tokens, então cabem uns 3 pedidos por minuto no total. Passou disso, o chat mostra o WhatsApp.
- A proteção contra abuso é em memória (por instância). Barra o básico, não um ataque.
- O texto é limpo de CPF/CNPJ/e-mail/telefone antes de ir para a IA. Nada é salvo no banco.
- A IA pode errar. As regras do prompt proíbem decidir enquadramento, dar parecer, prometer prazo ou preço e citar norma que não esteja no Radar normativo.
- A base tem os serviços, os dados da empresa e o Radar normativo (com o que muda e a fonte). Ela não tem o texto das leis. Pergunta sobre norma fora do Radar recebe "não tenho essa informação confirmada" e vai para o engenheiro. Para o assistente saber mais, acrescente itens revisados em `src/data/legalUpdates.ts` e rode `npm run gen:assistente`.
- Cada item novo no Radar aumenta o tamanho de cada pedido. Hoje a base tem uns 1.800 tokens.

# Aviso de orçamento por e-mail (função `notify-lead`)

Cada pedido de orçamento ou contato gravado no banco dispara um e-mail pelo Resend.

1. Crie conta no Resend (https://resend.com) **com o e-mail que vai receber os avisos**. Sem domínio próprio verificado, o Resend só entrega para o e-mail dono da conta, com remetente `onboarding@resend.dev`.
2. Gere uma API key em **API Keys** (permissão "Sending access" basta).
3. Nos secrets das Edge Functions do Supabase do site:
   - `RESEND_API_KEY` = a chave do Resend
   - `NOTIFY_EMAIL` = o e-mail da conta Resend
   - `WEBHOOK_SECRET` = uma senha longa qualquer
   - `FROM_EMAIL` não precisa por enquanto (padrão `onboarding@resend.dev`)
4. Publique a função `notify-lead`. O `supabase/config.toml` já desliga a exigência de JWT dela, porque ela confere o `WEBHOOK_SECRET`.
5. Em **Database → Webhooks**, crie um webhook no INSERT da tabela `ORÇAMENTOS` (e outro na `CONTATOS`, se existir) apontando para a função `notify-lead`, com o header `x-supabase-webhook-secret` = o mesmo `WEBHOOK_SECRET`.
6. Teste mandando um pedido pelo site. Se não chegar, veja Edge Functions → notify-lead → Logs. "Resend recusou (403)" quer dizer que o `NOTIFY_EMAIL` não é o e-mail da conta Resend.

Quando a Axis tiver domínio próprio, verifique o domínio em https://resend.com/domains e troque `FROM_EMAIL` para um endereço dele. Aí o aviso pode ir para qualquer e-mail.
