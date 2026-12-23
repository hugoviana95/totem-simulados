# Totem · regras para o agente

Site de simulados para concursos públicos de qualquer área (não só carreiras policiais). Next.js 16 (App Router, `cacheComponents`), React 19, Tailwind 4, Supabase (Auth + Postgres). Leia também @AGENTS.md: esta versão do Next.js tem mudanças em relação ao que você conhece; consulte `node_modules/next/dist/docs/` antes de escrever código.

## Branches e deploy

- Trabalhe numa branch própria e abra o PR **contra `testes`**, nunca contra `main`.
- `testes` → https://testes-totem.vercel.app (cada push atualiza). `main` → https://totem-simulados.vercel.app (produção).
- Levar `testes` para `main`: PR `testes` → `main` com **merge commit** (não squash), para as duas branches não divergirem. Só quando o Hugo pedir.
- Antes de abrir o PR: `npm run lint` e `npm run build` sem erros.

## Segurança do banco

- Tudo tem RLS. O navegador **não escreve direto** em nenhuma tabela: escritas só por RPC (`liberar_simulado`, `iniciar_tentativa`, `salvar_respostas`, `entregar_tentativa`, `descartar_tentativa`, `avaliar_simulado`, `reportar_erro`), que conferem o usuário logado.
- `gabarito`, `comentario` e `justificativa` nunca saem pela API antes da entrega; só por `correcao_tentativa`.
- Nota e duração da prova são calculadas no servidor (relógio do banco), nunca confiando no navegador.
- `SUPABASE_SECRET_KEY` só em scripts/servidor (`server-only`), nunca em código do cliente nem com prefixo `NEXT_PUBLIC_`.

## Migrações

- Toda mudança de esquema vira arquivo em `supabase/migrations/` (`AAAAMMDDHHMMSS_nome.sql`), no mesmo PR do código que a usa.
- Migração destrutiva (apagar tabela, coluna ou dados) **pede confirmação do Hugo** antes de ser aplicada no Supabase.
- Há um só projeto Supabase para produção e testes: aplicar uma migração afeta os dois sites.
- A documentação do banco fica em `docs/banco-de-dados.md`: toda migração atualiza esse arquivo no mesmo PR.

## Dados e páginas

- A página inicial mostra **só o que está no banco** (`src/lib/catalogo.ts`): concursos, cargos e simulados publicados (com o preço de cada um). Não há créditos nem pacotes: o aluno compra cada simulado. Nada de dados de exemplo.
- Simulados entram pelo JSON `totem-simulado@2` em `src/data/simulados/` e `npm run importar-simulado -- arquivo.json --publicar` (formato no README).

## Código

- Supabase no servidor: use `criarClienteServidor()` (`src/lib/supabase/servidor.ts`). Ele faz `await io()` antes de criar o cliente; mantenha isso, senão o `cacheComponents` acusa erro de `Date.now`.
- Rotas protegidas (`/painel`, `/comprar`, `/simulados/*`, `/admin`, `/conta`) ficam em `src/proxy.ts`.
- Visual: cores em `src/app/globals.css`. Site em tons de preto (botões e logo neutros, referência: site da Claude); cor só nas etiquetas (`--tag`, roxo), gráficos (`--grafico`, #2C67C5) e estados (lima positivo, âmbar atenção). Modo claro e escuro, fonte Inter (nada de fonte mono; números com `tabular-nums`). Botões todos iguais (borda fina, fundo de bloco, `hover:bg-line`); no celular, botões com ícone claro mostram só o ícone (prop `icone`).
- Interface sempre com os componentes do shadcn/ui (`src/components/shadcn`, alias `@/components/shadcn`); só crie componente próprio quando o shadcn não tiver um equivalente.
- Todo botão que dispara algo demorado (download, pagamento, envio, salvar, publicar) mostra a animação de carregamento (`carregando` do `Botao`) e fica desativado até a ação começar ou terminar. Se falhar, volta a funcionar e mostra uma mensagem de erro clara.

## Idioma

- Todo texto da interface em **português do Brasil**. Nomes no código seguem o padrão do repositório (em português).
- Ao atualizar algo documentado no README (rotas, tabelas, o que ainda é prévia), atualize o README no mesmo PR.
