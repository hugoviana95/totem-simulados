-- Cronograma dos concursos (/noticias/cronograma/<concurso>). Aditiva: só cria a tabela nova.
-- Cada ponto é um fato com data. "Aconteceu" é calculado na tela (data passada e não previsto).
-- Público lê só os publicados; o admin vê também os não publicados (prévia). Sem escrita pelo navegador.
create table public.eventos_concurso (
  id uuid primary key default gen_random_uuid(),
  concurso_id text not null references public.concursos (id) on delete cascade,
  data date not null,
  -- Fim de um período (ex.: locais de prova de 15 a 19/02). Nulo = um dia só.
  data_fim date check (data_fim is null or data_fim >= data),
  -- 'mes' para previsões sem dia certo (mostra "fev 2027").
  precisao text not null default 'dia' check (precisao in ('dia', 'mes')),
  -- 'marcado' = data no edital ou fato já ocorrido; 'previsto' = sem data oficial (imprensa).
  situacao text not null default 'marcado' check (situacao in ('marcado', 'previsto')),
  -- Para a fase atual e o JSON-LD: edital, inscricao_inicio, inscricao_fim, prova ou outro.
  tipo text not null default 'outro' check (tipo in ('edital', 'inscricao_inicio', 'inscricao_fim', 'prova', 'outro')),
  titulo text not null,
  origem text not null check (origem in ('oficial', 'imprensa')),
  veiculo text check (origem = 'oficial' or veiculo is not null),
  fonte_url text not null check (fonte_url ~ '^https://'),
  -- Nome do documento citado (ex.: "Edital DP-4/321/26"), mostrado como dica do link.
  fonte_nome text,
  noticia_slug text references public.noticias (slug) on delete set null,
  publicado boolean not null default false,
  criado_em timestamptz not null default now()
);

create index eventos_concurso_idx on public.eventos_concurso (concurso_id, data);

alter table public.eventos_concurso enable row level security;

-- Duas políticas: o anon não pode executar privado.eh_admin().
create policy "eventos: publicados para todos"
  on public.eventos_concurso for select to anon, authenticated
  using (publicado);

create policy "eventos: não publicados para o admin"
  on public.eventos_concurso for select to authenticated
  using ((select privado.eh_admin()));

revoke insert, update, delete on public.eventos_concurso from anon, authenticated;
grant select on public.eventos_concurso to anon, authenticated;
