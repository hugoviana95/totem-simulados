# Banco de dados (Supabase)

Documento de referência do banco do Totem. Gerado a partir do banco real em 23/12/2026 (projeto único, usado pela produção e pelos testes). **Atualize este arquivo no mesmo PR de toda migração.**

## Regras gerais

- Toda tabela tem RLS. O navegador só lê; nenhuma escrita direta. Escritas passam por funções (RPC) que conferem o usuário logado, ou pelo servidor com a chave secreta (páginas do admin, webhook do Pix, importação).
- `questoes.gabarito`, `questoes.comentario` e `alternativas.justificativa` não saem pela API antes da entrega; só por `correcao_tentativa`.
- Nota e duração da prova são calculadas no servidor com o relógio do banco.
- Esquema `privado`: funções auxiliares, não expostas pela API.

## Tabelas

### Catálogo (leitura pública)

| Tabela | Para que serve | Colunas principais |
|---|---|---|
| `carreiras` | Grupos do menu (PM, bombeiros, PC, penal, PF, PRF) | id, nome, ordem |
| `orgaos` | Órgãos (id = sigla minúscula: pcpe, pmesp…). **Fonte do nome do órgão no site** | id, sigla, nome, nome_curto (como o site mostra: "PM SP", "Polícia Penal PE"), uf, carreira_id → carreiras |
| `bancas` | Bancas organizadoras | id, nome |
| `concursos` | Um edital (ou um "pré-edital") | id, orgao, orgao_curto (reserva, só sem orgao_id), banca_id → bancas, orgao_id → orgaos, uf, ano, edital, situacao (antigo, ainda lido pela produção), status (só autorizado / banca_contratada / edital_publicado), visivel (aparece na produção), previa (aparece na testes antes de o Hugo liberar), inscricoes_ate, etiqueta (texto no lugar do status, ex. "Base: edital 2025" para concurso ainda não autorizado), aviso (frase na página do concurso) |
| `cargos` | Cargo dentro do concurso (id = concurso-cargo) | id, concurso_id → concursos, nome, vagas, vagas_detalhe, data_prova, formato, visivel, salario, escolaridade, taxa_inscricao, requisitos (text[]), regra_aprovacao (jsonb da etiqueta Aprovado/Reprovado: minTotal, pesos por prova, pesosDisciplina por matéria, materias para juntar disciplinas, semZerar...; tipo Regra em src/lib/aprovacao.ts) |
| `guias` | Texto do guia /concursos/<cargo> (um por cargo) | cargo_id → cargos (chave), resumo, etapas (text[]), edital_nome, edital_data, edital_url, edital_pdf |
| `notas_corte` | Notas de corte de anos anteriores | cargo_id → cargos, ano, nota, maximo, desconto_por_erro, criterio, fonte |
| `disciplinas` | Lista oficial de matérias (nome único, sem duplicata) | id, nome, apelidos[] |
| `assuntos` | Itens do edital por concurso | concurso_id → concursos, disciplina_id → disciplinas, codigo, item_edital, nome, subtopico_id → subtopicos |
| `subtopicos` | Recorte da matéria entre a disciplina e o assunto (ex.: História > História de Pernambuco) | disciplina_id → disciplinas, nome, ordem. Assunto novo ganha o subtópico pelo gatilho `assuntos_subtopico` (regra em `privado.subtopico_padrao`). Matérias pequenas (Física, Medicina Legal etc.) ficam sem subtópico |

### Notícias (públicas só quando publicadas)

| Tabela | Para que serve | Colunas principais |
|---|---|---|
| `noticias` | Notícias de /noticias. RLS: duas políticas, publicadas para todos e rascunhos só para o admin logado (anon não executa privado.eh_admin(), então não junte as duas numa só). Sem escrita pelo navegador | slug (chave), concurso_id → concursos, cargo_id → cargos (botão do simulado e guia), cargos_rotulo, titulo, resumo ("Em resumo" e description), corpo_md (Markdown simples), fonte_url, fonte_nome, publicada, publicada_em, atualizada_em |

| `eventos_concurso` | Cronograma de cada concurso (/noticias e /noticias/cronograma/<concurso>). Datas do fato, não da nossa publicação. RLS: duas políticas, publicados para todos e não publicados só para o admin. Sem escrita pelo navegador | id, concurso_id → concursos, data, data_fim (intervalo), precisao ('dia' ou 'mes'), situacao ('marcado' = no edital ou na fonte; 'previsto' = sem data oficial; "aconteceu" é calculado quando a data passa), tipo (edital, inscricao_inicio, inscricao_fim, prova, outro), titulo, origem ('oficial' ou 'imprensa'; imprensa exige veiculo), fonte_url (https), fonte_nome, noticia_slug → noticias, publicado, criado_em |

Para publicar eventos (só com o ok do Hugo): `update eventos_concurso set publicado = true where concurso_id = '...'`. Aparece em 1 a 2 minutos; o concurso entra no sitemap e passa a ser indexado.

Para publicar (só com o ok do Hugo): `update noticias set publicada = true, publicada_em = now(), atualizada_em = now() where slug = '...'`. Aparece no site em 1 a 2 minutos.

### Simulados e questões

| Tabela | Para que serve | Colunas principais |
|---|---|---|
| `simulados` | Um simulado vendido | id, concurso_id, cargo_id, titulo, duracao_min, gratis, publicado, preco_centavos, fase (pre-edital/pos-edital), exemplo, detalhes |
| `questoes` | Banco de questões | id, simulado_id (simulado de origem), disciplina_id, assunto_id, dificuldade, habilidade, formato, contexto, texto_base_id, enunciado, gabarito*, comentario*, origem, curadoria (pendente/aprovada/excluida), curadoria_em/por/nota |
| `simulado_questoes` | Quais questões estão em cada simulado e em que ordem (uma questão pode estar em vários) | simulado_id, questao_id → questoes, numero, prova |
| `alternativas` | Alternativas A–E | questao_id → questoes, letra, texto, justificativa* |
| `textos_base` | Textos de apoio | id, simulado_id, titulo, conteudo, fonte |
| `receitas` | Receita de montagem por cargo (só admin, sem acesso pela API) | cargo_id → cargos, banca, uf, itens (disciplina × dificuldade × quantidade) |

\* só depois da entrega, por `correcao_tentativa`.

Leitura: simulado publicado é visível a todos; questões, alternativas, textos e ligações só para quem tem acesso ao simulado (`privado.tem_acesso`) ou é admin.

### Caderno de erros (cada um vê só o seu; escrita só por RPC)

| Tabela | Para que serve | Colunas principais |
|---|---|---|
| `caderno_itens` | Anotação e revisão espaçada por aluno e questão | usuario_id, questao_id (chave), regra, diagnostico (conteudo/atencao/pegadinha/cansaco), etapa (0=24h, 1=7d, 2=30d), proxima_revisao, arquivada_em, ciclo_desde |
| `caderno_revisoes` | Cada resposta dada na revisão (não entra em nota nem ranking) | usuario_id, questao_id, letra, correta, versao_questao, respondida_em |

`respostas.versao_questao` guarda o hash da questão quando a letra foi salva (gatilho `gravar_versao_resposta`), para o caderno saber se a questão foi reescrita depois.

### Alunos e vendas (cada um vê só o seu; admin vê tudo)

| Tabela | Para que serve | Colunas principais |
|---|---|---|
| `perfis` | Um por usuário do Auth | id → auth.users, email, nome, whatsapp, aceita_avisos, papel (aluno/admin), cargo_alvo → cargos |
| `acessos` | Quem pode fazer qual simulado | usuario_id, simulado_id, origem (gratis/compra/cortesia) |
| `pedidos` | Compras por Pix (Mercado Pago). `tipo` avulso (um simulado) ou pacote (cargo_id + fase + simulados_pacote, simulado_id nulo); o pagamento libera todos os da lista (gravada na hora do pedido). simulado_id é obrigatório só no avulso (pedidos_avulso_tem_simulado, 20261228004500). Um aluno pode ter mais de um pacote pago do mesmo cargo e fase (sem índice único desde 20261228003500) | usuario_id, tipo, simulado_id, cargo_id, fase, simulados_pacote, valor_centavos, status, mp_pagamento_id, pix_copia_e_cola, pago_em, rastreio (fbp, fbc, ip, ua, url para a Meta; só com aceite de cookies e com META_CAPI_TOKEN; apagado depois do envio, no cancelamento, no Pix vencido e 7 dias após o pagamento), meta_compra_em (compra enviada à API de Conversões; um envio por pedido) |
| `config_vendas` | Preços do pacote (uma linha, todos leem; muda sem deploy) | desconto_pacote_pct (10), preco_pos_com_pre_centavos (1999), simulados_por_pacote (sem uso desde 28/12: o pacote leva todos os que faltam, mínimo 2) |
| `pedidos_mais_simulados` | "Quero mais um simulado deste concurso" (um por aluno, cargo e fase; RPC `pedir_mais_simulado`) | usuario_id, cargo_id, fase, criado_em |
| `tentativas` | Cada vez que o aluno faz um simulado | usuario_id, simulado_id, iniciada_em, entregue_em, duracao_seg, acertos, erros, em_branco, pontos (acertos menos os erros que descontam), nota (100 × pontos / itens; pode ser negativa em Certo ou Errado) |
| `respostas` | Resposta por questão | tentativa_id, questao_id, letra, revisar, tempo_seg, correta |
| `avaliacoes` | 1 a 5 estrelas por aluno e simulado | simulado_id, usuario_id, estrelas, comentario |
| `erros_reportados` | Erro em questão apontado pelo aluno | questao_id, usuario_id, tipo, descricao, resolvido |
| `origens_conta` | De onde veio cada conta nova (1ª visita): só o admin lê; gravada pelo servidor no cadastro (e-mail, Google ou confirmação), sem sobrescrever | usuario_id → auth.users (apaga junto), utm_source, utm_medium, utm_campaign, utm_content, utm_term, gclid, fbclid, pagina_entrada, referencia, primeira_visita |
| `dias_uso` | Dias em que cada usuário usou o site logado (fuso de São Paulo), sem IP nem páginas. Gravada por `registrar_dia_uso()` (o proxy chama no máximo a cada 15 min por navegador, depois da resposta); só o admin lê | usuario_id → perfis (apaga junto), dia, primeiro, ultimo (PK usuario_id+dia) |
| `pedidos_inclusao` | "Solicite a inclusão" de concurso (visitantes) | orgao, cargo, uf, origem, resolvido |

Visões: `desempenho_disciplinas` (acertos por matéria do aluno), `desempenho_subtopicos` (acertos por subtópico) e `desempenho_simulado_materias` (acertos, soma do tempo e respostas com tempo por simulado, matéria e subtópico; a tela de desempenho filtra pelos simulados do concurso escolhido). Tabela técnica: `_import_tmp` (importação em partes; deve ficar vazia).

## Ligações (chaves estrangeiras)

- carreiras ← orgaos ← concursos → bancas; concursos ← cargos ← notas_corte, receitas, guias
- concursos/cargos ← simulados ← acessos, tentativas, avaliacoes, pedidos, textos_base
- simulados ← questoes (origem); simulado_questoes → questoes (o simulado_id é conferido por gatilho, sem chave estrangeira, para não criar um segundo caminho questoes↔simulados)
- questoes ← alternativas, respostas, erros_reportados; questoes → disciplinas, assuntos, textos_base
- perfis ← acessos, tentativas, avaliacoes, erros_reportados, pedidos; tentativas ← respostas
- Apagar um simulado apaga em cascata acessos, tentativas, avaliações, textos e questões de origem.
- **Atenção:** não crie outra chave estrangeira entre uma tabela de ligação e `simulados`/`questoes` sem conferir as consultas aninhadas (o PostgREST recusa quando há dois caminhos). Apagar um simulado apaga suas ligações por gatilho.

## Funções (RPC)

- Catálogo: `subtopicos_simulados()` (subtópicos e quantas questões de cada matéria nos simulados publicados; só metadados).
- Caderno de erros: `caderno_erros(p_cargo)` (devolve também o subtópico), `caderno_pendentes(p_cargo)`, `caderno_questao(p_questao)` (sem gabarito), `responder_revisao(p_questao, p_letra)`, `caderno_correcao(p_questao)`, `salvar_caderno(p_questao, p_regra, p_diagnostico)`, `arquivar_item(p_questao, p_arquivar, p_reiniciar)`. Só aceitam questão errada ou em branco em tentativa entregue do próprio aluno.

| Função | Quem chama | O que faz |
|---|---|---|
| `liberar_simulado(p_simulado)` | aluno | Libera simulado grátis |
| `gratis_disponivel()` | aluno | Diz se o aluno ainda tem o 1º simulado grátis |
| `resgatar_primeiro_gratis(p_simulado)` | aluno | Usa o 1º grátis da conta (simulado 1 do cargo) |
| `iniciar_tentativa(p_simulado)` | aluno | Abre tentativa (confere acesso) |
| `salvar_respostas(p_tentativa, p_respostas)` | aluno | Grava respostas e tempo |
| `entregar_tentativa(p_tentativa)` | aluno | Fecha, corrige e calcula a nota no servidor. Item `certo_errado` (Cebraspe): erro desconta 1 ponto, em branco vale 0 |
| `descartar_tentativa(p_tentativa)` | aluno | Apaga tentativa não entregue |
| `correcao_tentativa(p_tentativa)` | aluno | Devolve gabarito e comentários após a entrega |
| `avaliar_simulado(...)` | aluno | Grava avaliação |
| `reportar_erro(...)` | aluno que entregou | Reporta erro em questão |
| `definir_cargo_alvo(p_cargo)` | aluno | Escolhe o concurso do painel |
| `pedir_inclusao(...)` | qualquer um | Pede concurso novo |
| `pedir_mais_simulado(p_cargo, p_fase)` | aluno | Registra "quero mais um simulado deste concurso" |
| `medias_avaliacoes()` | público | Médias com 5+ avaliações |
| `participantes_simulados()` | público | Contagem de participantes |
| `resolver_erro`, `resolver_pedido_inclusao` | admin | Marcar como resolvido |
| `registrar_dia_uso()` | aluno logado (proxy) | Grava ou atualiza a linha do dia em `dias_uso` |
| `uso_alunos()` | admin | Resumo por aluno (sem admins): dias de uso, última visita, provas começadas (as descartadas pelo botão Sair não ficam) e terminadas, entregou o grátis e voltou depois. Dias antes do registro vêm do cadastro e das provas (parciais) |
| `admin_aluno(p_usuario)` | admin | Tudo de um aluno em JSON, para /admin/alunos/<id>: perfil e conta (último login, provedores), dias de uso, origem (sem gclid/fbclid, só se veio de anúncio), acessos, tentativas (com as questões certas e a regra do cargo, para a etiqueta do mínimo), desempenho por matéria, pedidos (sem Pix copia e cola e sem rastreio), caderno de erros (contagens), avaliações, erros reportados e pedidos de mais simulados. Migrações `20261228160000_admin_aluno.sql` e `20261228170000_admin_aluno_cargo_com_orgao.sql` (o cargo vem com o órgão, por `privado.rotulo_cargo`) |
| `importar_simulado(p_arquivo, p_publicar)` | só servidor | Importa JSON `totem-simulado@2` |
| `resolver_disciplina(p_id, p_nome)` | só servidor | Troca apelido pelo id oficial |
| `normalizar_nome(p)` | interna | Normaliza nomes para comparação |
| `criar_perfil_novo_usuario()` | gatilho | Cria perfil ao cadastrar |

Esquema `privado`: `eh_admin()` (papel admin **e** sessão `aal2`, com o código do aplicativo autenticador; ver docs/admin-duas-etapas.md), `tem_acesso(p_simulado)`, `eh_primeiro_do_cargo(p_simulado)`, `ligar_questao_origem()` (gatilho que cria a ligação em `simulado_questoes` ao inserir questão), `conferir_simulado_da_ligacao()` e `apagar_ligacoes_do_simulado()` (substituem a chave simulado_questoes → simulados).

## Dados de concurso que mudam sem deploy

Banca, status, inscrições, prova, vagas, salário, taxa, requisitos, etapas, edital e regra de aprovação vêm todos do banco. Mudou no banco, aparece no site em cerca de 1 a 2 minutos (cache `minutes` do catálogo e dos guias), sem deploy.

## Como manter

1. Toda migração em `supabase/migrations/` atualiza este arquivo no mesmo PR.
2. Para conferir com o banco real: `information_schema.columns`, `pg_constraint` (contype='f'), `pg_policies` e `pg_proc` dos esquemas `public` e `privado`.
