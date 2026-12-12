# Academia Norte — demonstração CRIVO

Painel de academia com app do aluno, feito para a vitrine de demos da CRIVO. Origem e decisões: ficha `entradas/medora-dashboard-clinico/` do repositório `crivo-vitrine-demos`.

## Pilha
- Vite + React + TypeScript, CSS próprio (paleta âmbar sobre concreto, Manrope), Motion e View Transitions.
- Shaders WebGL nos cards: aura que condensa, onda de pulso, brilho de vidro (`src/base/CardFx.tsx`).
- Cloudflare Worker com Hono e banco D1 (`worker/`). Cada visitante ganha uma cópia dos dados de exemplo por 24 h (cookie `sb`); "Recomeçar" volta ao início. Nenhuma mensagem real é enviada.

## Rodar
```
npm install
npm run dev        # http://localhost:5180
npm run typecheck
npm run build
```
O Worker cria as tabelas sozinho na primeira requisição. A configuração do plugin está em `cloudflare.config.ts`; o `wrangler.jsonc` serve às migrações locais (`npm run db:local`).

## Publicar
Ainda não publicado. Criar o banco D1 na Cloudflare e publicar exigem o sim do responsável; conferir antes o script `deploy` com o formato novo do plugin.
