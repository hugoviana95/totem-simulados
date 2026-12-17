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

## Login (Supabase Auth)

O login usa o Supabase. Sem as chaves no `.env.local`, o site abre em modo prévia (o formulário avisa que não está ligado ao banco).

1. Copie `.env.example` para `.env.local` e preencha com os dados do projeto (Project Settings > API Keys).
2. Aplique as tabelas de `supabase/migrations/` no projeto (SQL Editor ou `npx supabase db push`).
3. Em Authentication > URL Configuration, coloque o endereço do site em **Site URL** e adicione
   `http://localhost:3000/**` (e depois o domínio de produção, ex. `https://seusite.com.br/**`) em **Redirect URLs**.
   Sem isso, os links de “Esqueci minha senha” e de confirmação de e-mail não voltam para o site.
4. Crie o administrador: `npm run criar-admin -- voce@email.com "Seu Nome"`. Se a conta não existir,
   ela é criada com uma senha provisória mostrada uma única vez no terminal; troque-a em “Esqueci minha senha”.

- Quem é admin fica na coluna `papel` da tabela `perfis`. O aluno não consegue mudar o próprio papel (RLS + permissão por coluna).
- Áreas que exigem login: `/painel`, `/comprar`, `/simulados/*` e `/admin` (só admin). A regra fica em `src/proxy.ts`.
- Para rodar um Supabase local (precisa de Docker): `npx supabase start`, e use a URL e as chaves que ele mostrar.

## Telas

| Rota | O que é |
| --- | --- |
| `/` | Página inicial: chamada, como funciona, lista de simulados, preços |
| `/entrar` | Entrar / criar conta / esqueci a senha (`?cadastro=1` abre direto no cadastro) |
| `/redefinir-senha` | Criar senha nova (chega aqui pelo link do e-mail) |
| `/admin` | Administração: contas criadas (só para admin) |
| `/painel` | Área do aluno: nota, ranking, evolução, desempenho por matéria, meus simulados |
| `/comprar` | Compra de créditos com Pix (`?pacote=pacote-5`) |
| `/simulados/[id]` | Tela de prova: cronômetro, cartão-resposta, marcar para revisar, entrega |
| `/simulados/[id]/resultado` | Nota, acertos por matéria e gabarito comentado |

## Onde mexer

- **Cores e tema:** `src/app/globals.css` (variáveis para claro e escuro).
- **Logo (pião):** `src/components/logo.tsx`.
- **Simulados, preços e pacotes:** `src/lib/dados.ts`. Os valores `[PREÇO]` dos pacotes de 5 e 10 créditos ainda não estão definidos.

## Simulados prontos

Cada simulado pronto é um JSON em `src/data/simulados/` no formato `totem-simulado@2`:

- `simulado`: concurso, órgão, cargo, banca, ano, edital, duração, provas (P1, P2...) e matérias, com ids (`concursoId`, `cargoId`, `bancaId`);
- `dicionario`: os valores aceitos em cada campo de classificação;
- `textosBase`: textos e situações hipotéticas compartilhados por várias questões, com id estável;
- `questoes`: cada uma com os campos abaixo.

| Campo | Para que serve nas estatísticas |
| --- | --- |
| `id` | id estável da questão (ex.: `pcpe-2026-agente-1-q12`), para guardar respostas e comparar desempenho |
| `prova` | P1, P2... (nota por prova e corte do edital) |
| `disciplina` | `{id, nome}` (desempenho por matéria) |
| `assunto` | `{id, itemEdital, nome}`: item do conteúdo programático do edital (ex.: `DPE-5`, Crimes contra o patrimônio) |
| `topico` | recorte mais fino dentro do assunto |
| `dificuldade` | `facil`, `media`, `dificil` (estimativa; recalibrar pelo % de acerto real) |
| `habilidade` | `conhecimento`, `compreensao`, `aplicacao`, `analise` (edital, item 22.1.1) |
| `formato` | `assertiva_unica` ou `julgamento_itens` (itens I, II, III...) |
| `contexto` | `texto_base`, `situacao_hipotetica` ou `sem_contexto` |
| `referencias` | artigos de lei e julgados cobrados |
| `origem` | concurso, cargo, banca, autoria e versão da questão |

Além disso: `textoBase` (id), `enunciado`, `alternativas` A–E, `gabarito`, `comentario` e `justificativas` de cada alternativa.

Hoje há o `pcpe-2026-agente-1` (PC PE 2026, Agente, Cebraspe, 60 questões).

## O que ainda é de mentira (prévia)

- Créditos, ranking e questões ainda são dados de exemplo em `src/lib/dados.ts` (o login já é de verdade).
- A tentativa de prova fica salva no navegador (`src/lib/tentativa.ts`); no produto real, cada resposta vai para o banco e a correção roda no servidor.
- O Pix mostra um QR de exemplo e um botão "Simular pagamento confirmado"; no produto real, a confirmação vem pelo webhook do Mercado Pago.
