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

## 3. Manter o conteúdo igual ao site
Sempre que mudar serviços, dados da empresa ou o Radar normativo: `npm run gen:assistente` e faça commit do `knowledge.ts`.

## Limites que você precisa conhecer
- Plano gratuito do Groq (gpt-oss-120b): 30 pedidos/min, 1.000/dia, **8.000 tokens/min**, 200.000 tokens/dia. Cada resposta gasta ~2.500 tokens, então cabem uns 3 pedidos por minuto no total. Passou disso, o chat mostra o WhatsApp.
- A proteção contra abuso é em memória (por instância). Barra o básico, não um ataque.
- O texto é limpo de CPF/CNPJ/e-mail/telefone antes de ir para a IA. Nada é salvo no banco.
- A IA pode errar. As regras do prompt proíbem decidir enquadramento, prometer prazo ou preço.
