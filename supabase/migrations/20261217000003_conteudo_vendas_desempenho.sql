-- Tabelas do produto: conteúdo (concursos, simulados, questões), vendas e acesso
-- (pedidos, créditos, acessos) e desempenho (tentativas e respostas, com os tempos).
--
-- Regras gerais de segurança:
--   * Tudo com RLS. Nenhuma tabela aceita escrita direta do navegador: as escritas
--     passam por funções (liberar_simulado, iniciar_tentativa, salvar_respostas,
--     entregar_tentativa) ou pela chave secreta no servidor (importação, webhook do Pix).
--   * Gabarito, comentário e justificativas não são legíveis pela API. Só saem pela
--     função correcao_tentativa, depois que o aluno entrega.

-- =====================================================================
-- Conteúdo
-- =====================================================================

create table public.bancas (
  id text primary key, -- ex.: cebraspe
  nome text not null
);

create table public.concursos (
  id text primary key, -- ex.: pcpe-2026
  orgao text not null,
  orgao_curto text not null,
  cargo_id text not null,
  cargo text not null,
  banca_id text not null references public.bancas (id),
  uf text,
  ano int,
  edital text,
  situacao text not null default 'aberto' check (situacao in ('previsto', 'aberto', 'encerrado')),
  data_prova date,
  formato text, -- ex.: "60 questões de A a E · sem desconto por erro"
  criado_em timestamptz not null default now()
);

-- Notas de corte de provas anteriores do mesmo cargo (comparação enquanto não há ranking).
create table public.notas_corte (
  id bigint generated always as identity primary key,
  concurso_id text not null references public.concursos (id) on delete cascade,
  ano int not null,
  cargo text not null,
  nota numeric(6, 2) not null,
  maximo numeric(6, 2) not null,
  desconto_por_erro numeric(4, 2) not null default 0,
  criterio text,
  fonte_nome text,
  fonte_url text,
  unique (concurso_id, ano)
);

create table public.disciplinas (
  id text primary key, -- ex.: direito-penal
  nome text not null
);

-- Item do conteúdo programático do edital (base das estatísticas por assunto).
create table public.assuntos (
  id bigint generated always as identity primary key,
  concurso_id text not null references public.concursos (id) on delete cascade,
  disciplina_id text not null references public.disciplinas (id),
  codigo text not null, -- sigla + item do edital, ex.: DPE-5
  item_edital text,
  nome text not null,
  unique (concurso_id, codigo)
);
create index on public.assuntos (disciplina_id);

create table public.simulados (
  id text primary key, -- ex.: pcpe-2026-agente-1
  concurso_id text not null references public.concursos (id),
  titulo text not null,
  duracao_min int not null check (duracao_min > 0),
  gratis boolean not null default false,
  preco_creditos int not null default 1 check (preco_creditos >= 0),
  publicado boolean not null default false,
  lancamento date,
  versao text,
  detalhes jsonb not null default '{}', -- edital, provas (P1/P2), formato, nota mínima, observações
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.simulados (concurso_id);

create table public.textos_base (
  id text primary key,
  simulado_id text not null references public.simulados (id) on delete cascade,
  titulo text not null,
  conteudo text not null,
  fonte text
);
create index on public.textos_base (simulado_id);

create table public.questoes (
  id text primary key, -- id estável, ex.: pcpe-2026-agente-1-q01
  simulado_id text not null references public.simulados (id) on delete cascade,
  numero int not null,
  prova text, -- P1, P2...
  disciplina_id text not null references public.disciplinas (id),
  assunto_id bigint references public.assuntos (id),
  topico text,
  dificuldade text check (dificuldade in ('facil', 'media', 'dificil')),
  habilidade text check (habilidade in ('conhecimento', 'compreensao', 'aplicacao', 'analise')),
  formato text check (formato in ('assertiva_unica', 'julgamento_itens')),
  contexto text check (contexto in ('texto_base', 'situacao_hipotetica', 'sem_contexto')),
  referencias text[] not null default '{}',
  texto_base_id text references public.textos_base (id),
  enunciado text not null,
  gabarito text not null check (gabarito in ('A', 'B', 'C', 'D', 'E')), -- secreto até a entrega
  comentario text, -- secreto até a entrega
  origem jsonb,
  unique (simulado_id, numero)
);
create index on public.questoes (disciplina_id);
create index on public.questoes (assunto_id);
create index on public.questoes (texto_base_id);

create table public.alternativas (
  questao_id text not null references public.questoes (id) on delete cascade,
  letra text not null check (letra in ('A', 'B', 'C', 'D', 'E')),
  texto text not null,
  justificativa text, -- secreta até a entrega
  primary key (questao_id, letra)
);

-- =====================================================================
-- Vendas e acesso
-- =====================================================================

create table public.pacotes (
  id text primary key, -- avulso, pacote-5...
  nome text not null,
  creditos int not null check (creditos > 0),
  preco_centavos int check (preco_centavos > 0), -- null = preço ainda não definido
  destaque boolean not null default false,
  ativo boolean not null default true,
  ordem int not null default 0
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references public.perfis (id) on delete set null, -- o registro da venda fica
  pacote_id text not null references public.pacotes (id),
  creditos int not null check (creditos > 0),
  valor_centavos int not null check (valor_centavos > 0),
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'cancelado', 'expirado', 'estornado')),
  mp_pagamento_id text unique, -- id do pagamento no Mercado Pago
  pix_copia_e_cola text,
  pix_expira_em timestamptz,
  criado_em timestamptz not null default now(),
  pago_em timestamptz
);
create index on public.pedidos (usuario_id, criado_em desc);

-- Cada entrada (+) e saída (-) de crédito. O saldo é a soma.
create table public.creditos_extrato (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  quantidade int not null check (quantidade <> 0),
  motivo text not null check (motivo in ('compra', 'uso', 'bonus', 'ajuste', 'estorno')),
  pedido_id uuid references public.pedidos (id),
  simulado_id text references public.simulados (id),
  observacao text,
  criado_em timestamptz not null default now()
);
create index on public.creditos_extrato (usuario_id);
-- Um pedido pago credita uma vez só (protege contra webhook repetido).
create unique index creditos_extrato_uma_compra_por_pedido
  on public.creditos_extrato (pedido_id) where motivo = 'compra';

create table public.acessos (
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  simulado_id text not null references public.simulados (id) on delete cascade,
  origem text not null check (origem in ('gratis', 'credito', 'cortesia')),
  criado_em timestamptz not null default now(),
  primary key (usuario_id, simulado_id)
);
create index on public.acessos (simulado_id);

-- =====================================================================
-- Desempenho
-- =====================================================================

-- Cada vez que o aluno faz um simulado. A duração vem do relógio do servidor
-- (entregue_em - iniciada_em), igual ao cronômetro crescente da prova.
create table public.tentativas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  simulado_id text not null references public.simulados (id) on delete cascade,
  iniciada_em timestamptz not null default now(),
  entregue_em timestamptz,
  duracao_seg int check (duracao_seg >= 0),
  acertos int,
  erros int,
  em_branco int,
  nota numeric(5, 2) -- % de acertos
);
create index on public.tentativas (usuario_id, entregue_em desc);
create index on public.tentativas (simulado_id) where entregue_em is not null;
-- No máximo uma tentativa em andamento por aluno e simulado.
create unique index tentativas_uma_em_andamento
  on public.tentativas (usuario_id, simulado_id) where entregue_em is null;

-- A resposta de cada questão. tempo_seg = segundos com a questão na tela
-- (somando as vezes que o aluno voltou a ela, só com a aba visível).
create table public.respostas (
  tentativa_id uuid not null references public.tentativas (id) on delete cascade,
  questao_id text not null references public.questoes (id) on delete cascade,
  letra text check (letra in ('A', 'B', 'C', 'D', 'E')), -- null = em branco
  revisar boolean not null default false,
  tempo_seg int not null default 0 check (tempo_seg >= 0),
  correta boolean, -- preenchida na entrega
  atualizado_em timestamptz not null default now(),
  primary key (tentativa_id, questao_id)
);
create index on public.respostas (questao_id);

-- =====================================================================
-- Funções auxiliares das políticas (fora da API)
-- =====================================================================

-- true se o usuário pode ver as questões do simulado (liberou o simulado ou é admin).
create or replace function privado.tem_acesso(p_simulado text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.acessos
    where usuario_id = (select auth.uid()) and simulado_id = p_simulado
  ) or exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin'
  );
$$;
revoke execute on function privado.tem_acesso(text) from public, anon;
grant execute on function privado.tem_acesso(text) to authenticated;

-- =====================================================================
-- RLS e permissões
-- =====================================================================

alter table public.bancas enable row level security;
alter table public.concursos enable row level security;
alter table public.notas_corte enable row level security;
alter table public.disciplinas enable row level security;
alter table public.assuntos enable row level security;
alter table public.simulados enable row level security;
alter table public.textos_base enable row level security;
alter table public.questoes enable row level security;
alter table public.alternativas enable row level security;
alter table public.pacotes enable row level security;
alter table public.pedidos enable row level security;
alter table public.creditos_extrato enable row level security;
alter table public.acessos enable row level security;
alter table public.tentativas enable row level security;
alter table public.respostas enable row level security;

revoke all on
  public.bancas, public.concursos, public.notas_corte, public.disciplinas, public.assuntos,
  public.simulados, public.textos_base, public.questoes, public.alternativas, public.pacotes,
  public.pedidos, public.creditos_extrato, public.acessos, public.tentativas, public.respostas
from anon, authenticated;

-- Catálogo: público (visitante também vê).
grant select on public.bancas, public.concursos, public.notas_corte, public.disciplinas,
  public.assuntos, public.pacotes to anon, authenticated;
create policy "catálogo público" on public.bancas for select to anon, authenticated using (true);
create policy "catálogo público" on public.concursos for select to anon, authenticated using (true);
create policy "catálogo público" on public.notas_corte for select to anon, authenticated using (true);
create policy "catálogo público" on public.disciplinas for select to anon, authenticated using (true);
create policy "catálogo público" on public.assuntos for select to anon, authenticated using (true);
create policy "pacotes ativos" on public.pacotes for select to anon, authenticated using (ativo);

grant select on public.simulados to anon, authenticated;
create policy "simulados publicados" on public.simulados for select to anon
  using (publicado);
create policy "simulados publicados ou admin" on public.simulados for select to authenticated
  using (publicado or (select privado.eh_admin()));

-- Questões e textos: só quem liberou o simulado. Sem gabarito, comentário e justificativas.
grant select (id, simulado_id, numero, prova, disciplina_id, assunto_id, topico, dificuldade,
  habilidade, formato, contexto, referencias, texto_base_id, enunciado, origem)
  on public.questoes to authenticated;
create policy "questões de simulado liberado" on public.questoes for select to authenticated
  using ((select privado.tem_acesso(simulado_id)));

grant select on public.textos_base to authenticated;
create policy "textos de simulado liberado" on public.textos_base for select to authenticated
  using ((select privado.tem_acesso(simulado_id)));

grant select (questao_id, letra, texto) on public.alternativas to authenticated;
create policy "alternativas de questão visível" on public.alternativas for select to authenticated
  using (exists (select 1 from public.questoes q where q.id = questao_id));

-- Vendas, créditos, acessos e desempenho: cada aluno vê os seus; admin vê todos.
grant select on public.pedidos, public.creditos_extrato, public.acessos, public.tentativas,
  public.respostas to authenticated;
create policy "meus pedidos" on public.pedidos for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.eh_admin()));
create policy "meu extrato" on public.creditos_extrato for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.eh_admin()));
create policy "meus acessos" on public.acessos for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.eh_admin()));
create policy "minhas tentativas" on public.tentativas for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.eh_admin()));
create policy "minhas respostas" on public.respostas for select to authenticated
  using (exists (select 1 from public.tentativas t where t.id = tentativa_id));

-- =====================================================================
-- Visões (respeitam a RLS de quem consulta)
-- =====================================================================

create view public.saldos_creditos with (security_invoker = true) as
  select usuario_id, sum(quantidade)::int as saldo
  from public.creditos_extrato
  group by usuario_id;
grant select on public.saldos_creditos to authenticated;

-- Acertos e tempo médio por disciplina, por aluno, nas tentativas entregues.
create view public.desempenho_disciplinas with (security_invoker = true) as
  select
    t.usuario_id,
    q.disciplina_id,
    d.nome as disciplina,
    count(*)::int as questoes,
    count(*) filter (where r.correta)::int as acertos,
    round(100.0 * count(*) filter (where r.correta) / count(*), 1) as pct_acertos,
    round(avg(r.tempo_seg) filter (where r.tempo_seg > 0), 1) as tempo_medio_seg
  from public.respostas r
  join public.tentativas t on t.id = r.tentativa_id and t.entregue_em is not null
  join public.questoes q on q.id = r.questao_id
  join public.disciplinas d on d.id = q.disciplina_id
  group by t.usuario_id, q.disciplina_id, d.nome;
grant select on public.desempenho_disciplinas to authenticated;

-- =====================================================================
-- Funções chamadas pelo site (RPC)
-- =====================================================================

-- Quantos alunos já entregaram cada simulado (para abrir o ranking com 30).
create or replace function public.participantes_simulados()
returns table (simulado_id text, participantes int)
language sql
stable
security definer
set search_path = ''
as $$
  select t.simulado_id, count(distinct t.usuario_id)::int
  from public.tentativas t
  join public.simulados s on s.id = t.simulado_id and s.publicado
  where t.entregue_em is not null
  group by t.simulado_id;
$$;
revoke execute on function public.participantes_simulados() from public;
grant execute on function public.participantes_simulados() to anon, authenticated;

-- Libera um simulado para o aluno: grátis direto, pago descontando créditos.
-- Devolve a origem do acesso ('gratis', 'credito' ou a que já existia).
create or replace function public.liberar_simulado(p_simulado text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_sim public.simulados;
  v_origem text;
  v_saldo int;
begin
  if v_uid is null then
    raise exception 'login_necessario' using errcode = '28000';
  end if;

  select * into v_sim from public.simulados where id = p_simulado and publicado;
  if not found then
    raise exception 'simulado_indisponivel' using errcode = 'P0002';
  end if;

  -- Serializa as operações de crédito do mesmo aluno.
  perform 1 from public.perfis where id = v_uid for update;

  select origem into v_origem from public.acessos where usuario_id = v_uid and simulado_id = p_simulado;
  if found then
    return v_origem;
  end if;

  if v_sim.gratis or v_sim.preco_creditos = 0 then
    insert into public.acessos (usuario_id, simulado_id, origem) values (v_uid, p_simulado, 'gratis');
    return 'gratis';
  end if;

  select coalesce(sum(quantidade), 0) into v_saldo from public.creditos_extrato where usuario_id = v_uid;
  if v_saldo < v_sim.preco_creditos then
    raise exception 'saldo_insuficiente' using errcode = 'P0001';
  end if;

  insert into public.creditos_extrato (usuario_id, quantidade, motivo, simulado_id)
  values (v_uid, -v_sim.preco_creditos, 'uso', p_simulado);
  insert into public.acessos (usuario_id, simulado_id, origem) values (v_uid, p_simulado, 'credito');
  return 'credito';
end;
$$;
revoke execute on function public.liberar_simulado(text) from public, anon;
grant execute on function public.liberar_simulado(text) to authenticated;

-- Devolve a tentativa em andamento do aluno no simulado, ou abre uma nova.
create or replace function public.iniciar_tentativa(p_simulado text)
returns public.tentativas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_t public.tentativas;
begin
  if v_uid is null then
    raise exception 'login_necessario' using errcode = '28000';
  end if;
  if not exists (select 1 from public.acessos where usuario_id = v_uid and simulado_id = p_simulado) then
    raise exception 'sem_acesso' using errcode = '42501';
  end if;

  select * into v_t from public.tentativas
  where usuario_id = v_uid and simulado_id = p_simulado and entregue_em is null;
  if found then
    return v_t;
  end if;

  insert into public.tentativas (usuario_id, simulado_id) values (v_uid, p_simulado)
  on conflict (usuario_id, simulado_id) where entregue_em is null do nothing
  returning * into v_t;
  if v_t.id is null then -- outra aba abriu ao mesmo tempo
    select * into v_t from public.tentativas
    where usuario_id = v_uid and simulado_id = p_simulado and entregue_em is null;
  end if;
  return v_t;
end;
$$;
revoke execute on function public.iniciar_tentativa(text) from public, anon;
grant execute on function public.iniciar_tentativa(text) to authenticated;

-- Grava as respostas da tentativa em andamento.
-- p_respostas: [{"questao_id": "...", "letra": "A" | null, "revisar": false, "tempo_seg": 42}, ...]
-- tempo_seg é o total acumulado da questão (não um incremento) e nunca passa
-- do tempo decorrido desde o início da tentativa.
create or replace function public.salvar_respostas(p_tentativa uuid, p_respostas jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_t public.tentativas;
  v_max int;
begin
  select * into v_t from public.tentativas
  where id = p_tentativa and usuario_id = (select auth.uid());
  if not found then
    raise exception 'tentativa_nao_encontrada' using errcode = 'P0002';
  end if;
  if v_t.entregue_em is not null then
    raise exception 'tentativa_entregue' using errcode = 'P0001';
  end if;

  v_max := ceil(extract(epoch from now() - v_t.iniciada_em))::int + 5;

  insert into public.respostas as r (tentativa_id, questao_id, letra, revisar, tempo_seg, atualizado_em)
  select
    p_tentativa,
    q.id,
    nullif(e ->> 'letra', ''),
    coalesce((e ->> 'revisar')::boolean, false),
    least(greatest(coalesce((e ->> 'tempo_seg')::int, 0), 0), v_max),
    now()
  from jsonb_array_elements(p_respostas) e
  join public.questoes q on q.id = e ->> 'questao_id' and q.simulado_id = v_t.simulado_id
  on conflict (tentativa_id, questao_id) do update
    set letra = excluded.letra,
        revisar = excluded.revisar,
        tempo_seg = greatest(r.tempo_seg, excluded.tempo_seg),
        atualizado_em = now();
end;
$$;
revoke execute on function public.salvar_respostas(uuid, jsonb) from public, anon;
grant execute on function public.salvar_respostas(uuid, jsonb) to authenticated;

-- Entrega: corrige no servidor, completa as questões em branco e fecha a tentativa.
create or replace function public.entregar_tentativa(p_tentativa uuid)
returns public.tentativas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_t public.tentativas;
  v_total int;
  v_acertos int;
  v_branco int;
begin
  select * into v_t from public.tentativas
  where id = p_tentativa and usuario_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'tentativa_nao_encontrada' using errcode = 'P0002';
  end if;
  if v_t.entregue_em is not null then
    return v_t; -- entrega repetida (duplo clique) devolve o mesmo resultado
  end if;

  insert into public.respostas (tentativa_id, questao_id)
  select p_tentativa, q.id from public.questoes q where q.simulado_id = v_t.simulado_id
  on conflict do nothing;

  update public.respostas r
  set correta = (r.letra is not null and r.letra = q.gabarito)
  from public.questoes q
  where r.tentativa_id = p_tentativa and q.id = r.questao_id;

  select count(*), count(*) filter (where correta), count(*) filter (where letra is null)
  into v_total, v_acertos, v_branco
  from public.respostas where tentativa_id = p_tentativa;

  update public.tentativas
  set entregue_em = now(),
      duracao_seg = floor(extract(epoch from now() - iniciada_em))::int,
      acertos = v_acertos,
      em_branco = v_branco,
      erros = v_total - v_acertos - v_branco,
      nota = case when v_total > 0 then round(100.0 * v_acertos / v_total, 2) else 0 end
  where id = p_tentativa
  returning * into v_t;
  return v_t;
end;
$$;
revoke execute on function public.entregar_tentativa(uuid) from public, anon;
grant execute on function public.entregar_tentativa(uuid) to authenticated;

-- Gabarito comentado de uma tentativa já entregue (do próprio aluno, ou admin).
create or replace function public.correcao_tentativa(p_tentativa uuid)
returns table (questao_id text, numero int, gabarito text, comentario text, justificativas jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.tentativas t
    where t.id = p_tentativa and t.entregue_em is not null
      and (t.usuario_id = (select auth.uid()) or (select privado.eh_admin()))
  ) then
    raise exception 'correcao_indisponivel' using errcode = '42501';
  end if;

  return query
  select q.id, q.numero, q.gabarito, q.comentario,
         coalesce((select jsonb_object_agg(a.letra, a.justificativa) from public.alternativas a where a.questao_id = q.id), '{}'::jsonb)
  from public.tentativas t
  join public.questoes q on q.simulado_id = t.simulado_id
  where t.id = p_tentativa
  order by q.numero;
end;
$$;
revoke execute on function public.correcao_tentativa(uuid) from public, anon;
grant execute on function public.correcao_tentativa(uuid) to authenticated;

-- =====================================================================
-- Importação de simulado (formato totem-simulado@2). Só com a chave secreta.
--   select public.importar_simulado('<json>'::jsonb, true);
-- Atualiza o que já existe pelo id estável; não apaga questões.
-- =====================================================================

create or replace function public.importar_simulado(p_arquivo jsonb, p_publicar boolean default false)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s jsonb := p_arquivo -> 'simulado';
  v_concurso text := s ->> 'concursoId';
  v_simulado text := s ->> 'id';
begin
  if p_arquivo ->> 'formato' is distinct from 'totem-simulado@2' then
    raise exception 'formato não suportado: %', p_arquivo ->> 'formato';
  end if;

  insert into public.bancas (id, nome) values (s ->> 'bancaId', s ->> 'banca')
  on conflict (id) do update set nome = excluded.nome;

  insert into public.concursos (id, orgao, orgao_curto, cargo_id, cargo, banca_id, ano, edital)
  values (v_concurso, coalesce(s ->> 'orgao', s ->> 'concurso'), s ->> 'concursoCurto', s ->> 'cargoId',
          s ->> 'cargo', s ->> 'bancaId', (s ->> 'ano')::int, s ->> 'edital')
  on conflict (id) do update set
    orgao = excluded.orgao, orgao_curto = excluded.orgao_curto, cargo_id = excluded.cargo_id,
    cargo = excluded.cargo, banca_id = excluded.banca_id, ano = excluded.ano, edital = excluded.edital;

  insert into public.disciplinas (id, nome)
  select distinct q -> 'disciplina' ->> 'id', q -> 'disciplina' ->> 'nome'
  from jsonb_array_elements(p_arquivo -> 'questoes') q
  on conflict (id) do update set nome = excluded.nome;

  insert into public.assuntos (concurso_id, disciplina_id, codigo, item_edital, nome)
  select distinct on (q -> 'assunto' ->> 'id')
    v_concurso, q -> 'disciplina' ->> 'id', q -> 'assunto' ->> 'id',
    q -> 'assunto' ->> 'itemEdital', q -> 'assunto' ->> 'nome'
  from jsonb_array_elements(p_arquivo -> 'questoes') q
  where q -> 'assunto' ->> 'id' is not null
  on conflict (concurso_id, codigo) do update set
    disciplina_id = excluded.disciplina_id, item_edital = excluded.item_edital, nome = excluded.nome;

  insert into public.simulados (id, concurso_id, titulo, duracao_min, gratis, publicado, versao, detalhes)
  values (
    v_simulado, v_concurso, s ->> 'titulo', (s ->> 'duracaoMin')::int,
    coalesce(s ->> 'status', '') = 'gratis', p_publicar, s ->> 'versao',
    jsonb_strip_nulls(jsonb_build_object(
      'edital', s -> 'edital', 'formato', s -> 'formato', 'notaMinima', s -> 'notaMinima',
      'observacaoDuracao', s -> 'observacaoDuracao', 'provas', s -> 'provas', 'materias', s -> 'materias'))
  )
  on conflict (id) do update set
    concurso_id = excluded.concurso_id, titulo = excluded.titulo, duracao_min = excluded.duracao_min,
    gratis = excluded.gratis, publicado = public.simulados.publicado or excluded.publicado,
    versao = excluded.versao, detalhes = excluded.detalhes, atualizado_em = now();

  insert into public.textos_base (id, simulado_id, titulo, conteudo, fonte)
  select t ->> 'id', v_simulado, t ->> 'titulo', t ->> 'conteudo', t ->> 'fonte'
  from jsonb_array_elements(coalesce(p_arquivo -> 'textosBase', '[]')) t
  on conflict (id) do update set
    titulo = excluded.titulo, conteudo = excluded.conteudo, fonte = excluded.fonte;

  insert into public.questoes (id, simulado_id, numero, prova, disciplina_id, assunto_id, topico,
    dificuldade, habilidade, formato, contexto, referencias, texto_base_id, enunciado, gabarito, comentario, origem)
  select
    q ->> 'id', v_simulado, (q ->> 'numero')::int, q ->> 'prova', q -> 'disciplina' ->> 'id',
    (select a.id from public.assuntos a where a.concurso_id = v_concurso and a.codigo = q -> 'assunto' ->> 'id'),
    q ->> 'topico', q ->> 'dificuldade', q ->> 'habilidade', q ->> 'formato', q ->> 'contexto',
    coalesce(array(select jsonb_array_elements_text(q -> 'referencias')), '{}'),
    q ->> 'textoBase', q ->> 'enunciado', q ->> 'gabarito', q ->> 'comentario', q -> 'origem'
  from jsonb_array_elements(p_arquivo -> 'questoes') q
  on conflict (id) do update set
    numero = excluded.numero, prova = excluded.prova, disciplina_id = excluded.disciplina_id,
    assunto_id = excluded.assunto_id, topico = excluded.topico, dificuldade = excluded.dificuldade,
    habilidade = excluded.habilidade, formato = excluded.formato, contexto = excluded.contexto,
    referencias = excluded.referencias, texto_base_id = excluded.texto_base_id,
    enunciado = excluded.enunciado, gabarito = excluded.gabarito, comentario = excluded.comentario,
    origem = excluded.origem;

  insert into public.alternativas (questao_id, letra, texto, justificativa)
  select q ->> 'id', a ->> 'letra', a ->> 'texto', q -> 'justificativas' ->> (a ->> 'letra')
  from jsonb_array_elements(p_arquivo -> 'questoes') q,
       jsonb_array_elements(q -> 'alternativas') a
  on conflict (questao_id, letra) do update set
    texto = excluded.texto, justificativa = excluded.justificativa;

  return v_simulado;
end;
$$;
revoke execute on function public.importar_simulado(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.importar_simulado(jsonb, boolean) to service_role;

-- =====================================================================
-- Dados iniciais: pacotes e notas de corte da PC PE (Agente)
-- =====================================================================

insert into public.pacotes (id, nome, creditos, preco_centavos, destaque, ordem) values
  ('avulso', 'Avulso', 1, 999, false, 1),
  ('pacote-5', 'Pacote 5 créditos', 5, null, true, 2),
  ('pacote-10', 'Pacote 10 créditos', 10, null, false, 3);

insert into public.bancas (id, nome) values ('cebraspe', 'Cebraspe'), ('vunesp', 'Vunesp');

insert into public.concursos (id, orgao, orgao_curto, cargo_id, cargo, banca_id, uf, ano, situacao, formato) values
  ('pcpe-2026', 'Polícia Civil de Pernambuco', 'PC PE', 'agente-de-policia', 'Agente de Polícia', 'cebraspe',
   'PE', 2026, 'aberto', '60 questões de A a E · sem desconto por erro');

insert into public.notas_corte (concurso_id, ano, cargo, nota, maximo, desconto_por_erro, criterio, fonte_nome, fonte_url) values
  ('pcpe-2026', 2023, 'Agente de Polícia', 42, 60, 0,
   'Menor nota da ampla concorrência entre os 1.425 candidatos que tiveram a redação corrigida.',
   'Edital nº 5 (PC PE 2023), resultado final nas objetivas',
   'https://cdn.cebraspe.org.br/concursos/pc_pe_23/arquivos/ED_5_2023_PC_PE_RES_FINAL_OBJ_PROV_DISC.PDF'),
  ('pcpe-2026', 2016, 'Agente de Polícia', 39.25, 60, 0.25,
   'Menor nota da ampla concorrência entre os 1.940 candidatos que tiveram a redação corrigida. Em 2016 cada erro descontava 0,25.',
   'Edital nº 7 (SDS PE 2016), resultado final nas objetivas',
   'https://cdn.cebraspe.org.br/concursos/SDS_PE_16_Civil/arquivos/ED_7_2016_SDS_PE_16_CIVIL_FINAL_OBJ_PROV_DISC_AGENTE_E_ESCRIVAO.PDF');
