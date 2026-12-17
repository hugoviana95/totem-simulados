# Totem · simulados para concursos

Interface do site de simulados (nome provisório **Totem**), feita a partir do protótipo aprovado:
monocromático escuro (#09090B → #FAFAFA), roxo #8B5CF6 como cor principal, lima #A3E635 para positivo,
âmbar #F59E0B para atenção, com modo claro e escuro.

## Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Telas

| Rota | O que é |
| --- | --- |
| `/` | Página inicial: chamada, como funciona, lista de simulados, preços |
| `/entrar` | Entrar / criar conta (`?cadastro=1` abre direto no cadastro) |
| `/painel` | Área do aluno: nota, ranking, evolução, desempenho por matéria, meus simulados |
| `/comprar` | Compra de créditos com Pix (`?pacote=pacote-5`) |
| `/simulados/[id]` | Tela de prova: cronômetro, cartão-resposta, marcar para revisar, entrega |
| `/simulados/[id]/resultado` | Nota, acertos por matéria e gabarito comentado |

## Onde mexer

- **Cores e tema:** `src/app/globals.css` (variáveis para claro e escuro).
- **Logo (pião):** `src/components/logo.tsx`.
- **Simulados, preços e pacotes:** `src/lib/dados.ts`. Os valores `[PREÇO]` dos pacotes de 5 e 10 créditos ainda não estão definidos.

## Simulados prontos

Cada simulado pronto é um JSON em `src/data/simulados/` no formato `totem-simulado@1`:

- `simulado`: concurso, cargo, banca, edital, duração, provas (P1, P2...) e matérias;
- `textosBase`: textos e situações hipotéticas compartilhados por várias questões;
- `questoes`: número, prova, matéria, assunto do edital, dificuldade, `textoBase` (id), enunciado,
  alternativas A–E, gabarito, comentário e justificativa de cada alternativa.

É o mesmo formato que será importado para o banco. Hoje há o `pcpe-2026-agente-1` (PC PE 2026, Agente, Cebraspe, 60 questões).

## O que ainda é de mentira (prévia)

- Login, créditos, ranking e questões são dados de exemplo em `src/lib/dados.ts`; o próximo passo é ligar ao Supabase.
- A tentativa de prova fica salva no navegador (`src/lib/tentativa.ts`); no produto real, cada resposta vai para o banco e a correção roda no servidor.
- O Pix mostra um QR de exemplo e um botão "Simular pagamento confirmado"; no produto real, a confirmação vem pelo webhook do Mercado Pago.
