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
- A administração exige **duas etapas** (código de um aplicativo autenticador, TOTP do Supabase Auth): `exigirAdmin()` só deixa passar sessão `aal2`; sem o código, manda para `/admin/verificar`, que na primeira vez mostra o QR code. Os alunos não são afetados. Como recuperar o acesso se perder o celular: [docs/admin-duas-etapas.md](docs/admin-duas-etapas.md).
- Áreas que exigem login: `/painel`, `/comprar`, `/simulados/*` (prova e resultado), `/caderno`, `/conta` e `/admin` (só admin). O catálogo `/simulados` é público: a conta só é pedida ao começar ou comprar, e o login volta para o simulado escolhido. Quem já entrou e abre a página inicial (`/`) ou `/entrar` vai direto para o `/painel`. A regra fica em `src/proxy.ts`.
- Para rodar um Supabase local (precisa de Docker): `npx supabase start`, e use a URL e as chaves que ele mostrar.

## Telas

| Rota | O que é |
| --- | --- |
| `/` | Página inicial: chamada, menu de carreiras com a grade de órgãos, escolha do edital, como funciona, lista de simulados, preço por simulado |
| `/entrar` | Entrar / criar conta / esqueci a senha (`?cadastro=1` abre direto no cadastro) |
| `/redefinir-senha` | Criar senha nova (chega aqui pelo link do e-mail) |
| `/admin` | Administração: contas criadas (só para admin) |
| `/admin/uso` | Uso da plataforma: dias de uso por aluno, última visita, quem voltou, quem sumiu há mais de 7 dias e quem entregou o grátis e voltou, provas começadas e terminadas (tabela `dias_uso`, RPC `uso_alunos`). Só admin |
| `/admin/alunos/<id>` | Página de um aluno, aberta pela busca por nome ou e-mail em `/admin`: perfil, último login, dias de uso, origem, simulados liberados, tentativas com nota e mínimo do edital, desempenho por matéria, pedidos Pix, caderno de erros, avaliações, erros reportados e pedidos de mais simulados (RPC `admin_aluno`). Só leitura, só admin com duas etapas |
| `/admin/verificar` | Código de 6 números do aplicativo autenticador (na primeira vez, QR code para cadastrar). Toda página e ação de admin exige ter passado por aqui na sessão |
| `/admin/simulados` | Gerenciar simulados: envia o JSON, mostra a prévia (questões por matéria, gabarito, avisos) e publica ou salva como rascunho; na lista, Publicar/Despublicar com um clique (só para admin) |
| `/admin/avaliacoes` | Avaliações dos alunos (estrelas e comentários, média por simulado) e erros reportados por questão, com Marcar resolvido (só para admin). Tabelas `avaliacoes` e `erros_reportados`; RPCs `avaliar_simulado`, `reportar_erro`, `resolver_erro`; média pública por `medias_avaliacoes()` só com 5+ avaliações. Também os pedidos de inclusão de concurso da página inicial (tabela `pedidos_inclusao`, RPC `pedir_inclusao` sem login com limite por hash do IP, `resolver_pedido_inclusao`) |
| `/admin/questoes` | Banco de questões: curadoria questão por questão (enunciado, alternativas, gabarito, justificativas, comentário, matéria, assunto, dificuldade, banca, origem), com filtros; Aprovar, Excluir (com confirmação) e Voltar a pendente. Coluna `questoes.curadoria` (pendente/aprovada/excluida). Só admin |
| `/admin/montagem` | Montar simulados pelo banco: receita por cargo (tabela `receitas`: prova × matéria × dificuldade, banca e UF), mostra quantas aprovadas há e quantas faltam, e monta um rascunho sorteando aprovadas que ainda não estão em simulado do cargo. Questões ligadas pela tabela `simulado_questoes` (a mesma questão pode estar em vários simulados). Só admin |
| `/admin/simulados/acessos?id=` | Libera um simulado para um aluno pelo e-mail (acesso `cortesia`), lista quem tem acesso e permite revogar (só para admin) |
| `/painel` | Área do aluno: seletor "Meu concurso" (perfis.cargo_alvo, RPC `definir_cargo_alvo`; sem escolha, vale o concurso do último simulado comprado/feito ou o escolhido na página inicial), uma ação principal e três quadros (meus simulados, desempenho, disponíveis), sempre do concurso do aluno |
| `/painel/simulados` | Lista dos simulados do aluno (resultado, refazer, começar, PDF) |
| `/painel/desempenho` | Nota, evolução, acertos e tempo por matéria |
| `/caderno` | Caderno de erros do concurso escolhido: anotação (regra + diagnóstico), revisão espaçada 24h/7/30 dias e arquivo |
| `/concursos`, `/concursos/<cargo>` | Públicas (SEO): lista de concursos e página de cada cargo com simulados, preço, matérias e nota de corte; entram no sitemap |
| `/bancas/<banca>` | Pública (SEO): concursos da banca com simulado no ar e como é a prova em cada um (Certo ou Errado ou múltipla escolha). Sai do banco: toda banca com 2 ou mais concursos com simulado ganha a página e entra no sitemap |
| `/noticias`, `/noticias/cronograma/<concurso>`, `/noticias/<slug>` | Públicas (SEO): cronograma dos concursos (tabela `eventos_concurso`; uma página por concurso, com fase atual, próximo passo e JSON-LD Event; sem data publicada fica fora do Google). `/noticias` (no menu, "Cronograma") abre com a escolha do concurso e as últimas notícias; quem está logado com concurso vai direto ao cronograma dele, que muda junto quando ele troca o concurso no topo (`?concurso=todos` mostra a escolha); notícias (tabela `noticias`), fonte oficial e JSON-LD NewsArticle; só as publicadas entram no sitemap. Rascunhos aparecem só para o admin logado |
| `/conta` | Minha conta: nome, WhatsApp e avisos; troca de e-mail (com confirmação) e de senha; compras pagas; excluir a conta (apaga o usuário; pedidos ficam com usuario_id nulo) |
| `/termos` e `/privacidade` | Termos de uso e Política de privacidade (LGPD). Links no rodapé; o cadastro exige marcar o aceite. O responsável aparece de forma genérica (sem nome/CPF) até haver CNPJ |
| `/comprar` | Página "Comprar simulado": resumo e Pix do Mercado Pago (QR Code e copia e cola), que libera o simulado sozinho quando o pagamento cai. Simulado pago não comprado em `/simulados/<id>` cai direto aqui (`?simulado=pcpe-2026-agente-2`). Pacote: `?pacote=<cargo>&fase=pre-edital|pos-edital` (todos os simulados pagos da fase à venda que faltam ao aluno, no mínimo 2; o Simulado 1 entra só se o aluno já usou o grátis em outro concurso; preço = soma menos `config_vendas.desconto_pacote_pct`; o pós sai por `preco_pos_com_pre_centavos` para quem tem o pré; quando o cargo tem pacote pós, o pré sai da venda). Regra em `src/lib/pacotes.ts` |
| `/api/mercadopago` | Webhook do Mercado Pago: confere o pagamento na API (com `MERCADOPAGO_ACCESS_TOKEN`) e, se aprovado, marca o pedido como pago e libera o acesso. Depois da resposta, avisa a compra à Meta pela API de Conversões (`src/lib/meta-capi.ts`, variável `META_CAPI_TOKEN`; opcional `META_CAPI_TESTE` com o código de teste do Gerenciador de Eventos), uma vez por pedido e só para quem aceitou os cookies. Sem a variável, não envia |
| `/simulados` | Três níveis: uma barra por carreira (com imagem própria, sem brasões); `?carreira=<id>` mostra os blocos dos órgãos (um por estado); `?orgao=<id>` mostra os simulados do órgão por edital e vaga. `?cargo=<id>` abre uma vaga só. O último órgão aberto fica no navegador (atalho no topo) |
| `/simulados/[id]` | Antes de abrir a tentativa, tela de avisos (papel e caneta, sem interrupções, aba visível) com o botão "iniciar" (`?iniciar=1`). Recarregar a página (ou o celular recarregar a aba sozinho) retoma a mesma tentativa: respostas, questão na tela, anotações e o tempo pelo relógio do banco. Cada marcação é salva no navegador na hora e no banco em seguida; ao fechar ou recarregar, um `sendBeacon` para `/simulados/[id]/salvar` manda o que faltar. Sair pelo botão (com confirmação) descarta a tentativa. Voltar aos avisos com uma tentativa aberta ainda dentro do tempo da prova (+30 min) retoma essa tentativa; depois disso ela é descartada. Tela de prova: cronômetro, cartão-resposta, marcar para revisar, grifar texto, riscar alternativas, caneta em toda a tela, inclusive nas laterais (anotações só no navegador), botão Abandonar (descarta a tentativa), entrega |
| `/simulados/[id]/resultado` | Nota, acertos por matéria e gabarito comentado |

## Onde mexer

- **Cores e tema:** `src/app/globals.css` (variáveis para claro e escuro).
- **Logo (pião):** `src/components/logo.tsx`.
- **Preço de cada simulado:** coluna `simulados.preco_centavos` no banco (padrão 999 = R$ 9,99). Não há créditos nem pacotes: o aluno compra o acesso a cada simulado.
- **Dados de exemplo (prévia sem banco):** `src/lib/dados.ts`.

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
| `disciplina` | `{id, nome}` (desempenho por matéria). Só matérias da lista oficial (tabela `disciplinas`): use o id oficial; um nome ou apelido conhecido (ex.: "Português") é trocado por ele, e matéria desconhecida faz a importação ser recusada. Matéria nova entra por migração. |
| `assunto` | `{id, itemEdital, nome}`: item do conteúdo programático do edital (ex.: `DPE-5`, Crimes contra o patrimônio) |
| `topico` | recorte mais fino dentro do assunto |
| `dificuldade` | `facil`, `media`, `dificil` (estimativa; recalibrar pelo % de acerto real) |
| `habilidade` | `conhecimento`, `compreensao`, `aplicacao`, `analise` (edital, item 22.1.1) |
| `formato` | `assertiva_unica`, `julgamento_itens` (itens I, II, III...) ou `certo_errado` (Cebraspe: alternativas C = Certo e E = Errado; cada erro desconta 1 ponto, em branco vale 0) |
| `contexto` | `texto_base`, `situacao_hipotetica` ou `sem_contexto` |
| `referencias` | artigos de lei e julgados cobrados |
| `origem` | concurso, cargo, banca, autoria e versão da questão |

Além disso: `textoBase` (id), `enunciado`, `alternativas` A–E, `gabarito`, `comentario` e `justificativas` de cada alternativa.

Simulados da PC PE 2026 (Cebraspe, 60 questões cada):

| Arquivo | Cargo | Acesso | No Supabase |
| --- | --- | --- | --- |
| `pcpe-2026-agente-1` | Agente de Polícia | pago (grátis até 19/12) | importado e publicado |
| `pcpe-2026-agente-2` | Agente de Polícia | pago | importado e publicado |
| `pcpe-2026-agente-3` | Agente de Polícia | pago | importado e publicado |
| `pcpe-2026-escrivao-1` | Escrivão de Polícia (P2 com Arquivologia no lugar de Contabilidade) | pago (grátis até 19/12) | importado e publicado |
| `totem-exemplo-policial` | Simulado de exemplo (carreiras policiais, 20 questões) | grátis (`exemplo: true`) | a importar |

**Certo ou Errado (Cebraspe):** cada item é uma questão com `formato: "certo_errado"`, alternativas `C` (Certo) e `E` (Errado) e gabarito `C` ou `E`. Na prova aparecem só os dois botões, e tocar de novo deixa em branco. A nota (`tentativas.pontos` e `nota`) desconta 1 ponto por erro, e a etiqueta usa a regra do cargo com `minPontosProva` (ex.: PM AL, 10 em P1, 21 em P2 e 36 no total). Formato completo em `/mnt/project-files/dev/certo-errado/formato-json.md`.

O acesso vem do campo `simulado.status` (`gratis` = grátis; outro valor = pago, preço em `simulados.preco_centavos`).

O órgão do concurso vem do campo opcional `simulado.orgaoId` (id em `orgaos`, ex.: `pcpe`); sem ele, a reimportação mantém o órgão já ligado.

A etiqueta **pré-edital / pós-edital** vem do campo `simulado.fase`: `pre-edital` (feito antes do edital sair, com base no anterior) ou `pos-edital` (feito sobre o edital publicado). Vai para `simulados.fase`; sem o campo, um simulado novo entra como pós-edital e a reimportação mantém o valor que já estava. A etiqueta aparece na lista de simulados, na página inicial e na tela de avisos.

**Simulado de exemplo:** o grátis do site é um só, genérico, para quem quer testar a plataforma. O JSON dele leva `simulado.exemplo: true` e `status: "gratis"` (vai para `simulados.exemplo`). Ele fica fora do catálogo de concursos e aparece em destaque na página inicial, em /simulados e no painel de quem ainda não o começou. Os simulados de concurso são pagos.

Para levar um simulado novo (ou uma correção) para o banco, o jeito mais simples é a página **/admin/simulados** (logado como admin): escolha o arquivo, confira a prévia e clique em Publicar. A página confere o arquivo (`src/lib/simulado-arquivo.ts`), avisa se o simulado já existe e chama `importar_simulado` no servidor com a chave secreta (`src/lib/supabase/admin.ts`). Pelo terminal:

```bash
npm run importar-simulado -- src/data/simulados/arquivo.json --publicar
```

Precisa de `SUPABASE_SECRET_KEY` no `.env.local`. O script chama a função `importar_simulado` do banco,
que atualiza pelo id estável de cada questão e não apaga nada. Sem `--publicar`, o simulado entra como rascunho.

## Banco de dados (Supabase)

Migração principal: `supabase/migrations/20261217000003_conteudo_vendas_desempenho.sql`.

| Grupo | Tabelas |
| --- | --- |
| Conteúdo | `carreiras` (PM, Bombeiros, PC, Polícia Penal, PF, PRF) e `orgaos` (todos os órgãos de cada carreira, ex.: `pcpe`, `pmesp`; `concursos.orgao_id` liga o edital ao órgão), `bancas`, `concursos` (o edital), `cargos` (cada cargo do edital; simulados e notas de corte apontam para o cargo), `notas_corte`, `disciplinas` (lista oficial de matérias, com `apelidos`; nomes únicos), `assuntos` (itens do edital), `simulados`, `textos_base`, `questoes`, `alternativas` |
| Vendas e acesso | `pedidos` (um Pix do Mercado Pago por pedido: `mp_pagamento_id`, copia e cola, validade de 30 min; status `pago` libera o acesso), `acessos` (quem tem qual simulado; origem `gratis`, `compra` ou `cortesia`). Preço em `simulados.preco_centavos` |
| Desempenho | `tentativas` (início, entrega, `duracao_seg`, nota), `respostas` (letra, revisar, `tempo_seg` por questão, se acertou) |

Visões: `desempenho_disciplinas` (acertos e tempo médio por matéria) , `desempenho_subtopicos` (acertos por subtópico, ex.: História de Pernambuco) e `desempenho_simulado_materias` (o mesmo por simulado, para o desempenho do concurso escolhido), respeitando a RLS de quem consulta.

O modelo de créditos foi retirado em 18/12/2026 (`20261218000000_compra_por_simulado.sql` e a limpeza `20261218000001_remover_creditos.sql`). `liberar_simulado` só libera simulado grátis; o pago é liberado quando o pagamento do pedido for confirmado: pelo webhook, pela tela do Pix (que confere a cada 5 s e, ao reabrir, já mostra o Pix pendente) ou pelo proxy, que até 24 h depois de gerar um Pix (cookie `totem_pix`) confere os pendentes do aluno no Mercado Pago, no máximo uma vez por minuto, em qualquer página.

Segurança:

- Tudo com RLS. O navegador não escreve direto em nenhuma tabela: as escritas passam pelas funções
  `liberar_simulado`, `iniciar_tentativa`, `salvar_respostas` e `entregar_tentativa`, que conferem o usuário logado.
- Questões só aparecem para quem liberou o simulado. `gabarito`, `comentario` e `justificativa` não podem ser lidos pela API;
  saem só por `correcao_tentativa`, depois da entrega.
- A correção e a duração da prova são calculadas no servidor (relógio do banco). O tempo por questão vem do navegador
  e é limitado ao tempo decorrido desde o início da tentativa.

## O que ainda é de mentira (prévia)

- Com o Supabase configurado, prova, entrega, resultado, painel e compras já usam o banco (`src/lib/banco.ts`).
  Simulados que só existem em `src/lib/dados.ts` (GM Campinas, PM SP) continuam como prévia, com questões de exemplo e respostas no navegador.
- A página inicial mostra só o que está no banco (`src/lib/catalogo.ts`, cache de 1 minuto): concursos e simulados publicados, com o preço de cada um.
  A lista é por cargo (ex.: PC PE Agente e PC PE Escrivão). Entra o cargo que tem simulado publicado, ou cujo concurso e cargo estão com `visivel = true` (aparece com a etiqueta "Simulado em breve").
  Para anunciar um concurso novo, cadastre o edital em `concursos` e cada cargo em `cargos`; para tirar, `visivel = false` no concurso (todos os cargos) ou só no cargo.
  Sem Supabase configurado, a página inicial fica sem concursos (não há mais dados de exemplo nela).
- A tela de compra (`/comprar?simulado=<id>`) mostra o simulado e o preço do banco; simulado grátis ou já comprado vai direto para a prova.
- O ranking está escondido por enquanto (`RANKING_VISIVEL = false` em `src/lib/dados.ts`); quando voltar, abre com 30 participantes e a posição ainda é de exemplo.
- O pagamento é por Pix do Mercado Pago (`src/lib/mercadopago.ts`, `src/app/comprar/acoes.ts`); a tela consulta o pedido a cada 5 s e abre a prova quando ele é pago.
