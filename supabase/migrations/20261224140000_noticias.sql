-- Notícias de concursos (/noticias). Aditiva: só cria a tabela nova.
-- O público lê só as publicadas; o admin também vê os rascunhos (prévia na testes).
-- Sem escrita pelo navegador: as notícias entram por SQL/script com a chave de serviço.
create table public.noticias (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  concurso_id text not null references public.concursos (id) on delete cascade,
  -- Cargo principal: botão "Fazer simulado grátis" e link para o guia.
  cargo_id text references public.cargos (id) on delete set null,
  -- Texto da etiqueta ao lado do órgão (ex.: "Agente e Escrivão").
  cargos_rotulo text,
  titulo text not null,
  resumo text not null,
  corpo_md text not null,
  fonte_url text not null check (fonte_url ~ '^https://'),
  fonte_nome text not null,
  publicada boolean not null default false,
  publicada_em timestamptz,
  atualizada_em timestamptz not null default now(),
  criada_em timestamptz not null default now()
);

create index noticias_concurso_idx on public.noticias (concurso_id);
create index noticias_publicadas_idx on public.noticias (publicada_em desc) where publicada;

alter table public.noticias enable row level security;

create policy "noticias: publicadas para todos, rascunhos só admin"
  on public.noticias for select
  using (publicada or (select privado.eh_admin()));

revoke insert, update, delete on public.noticias from anon, authenticated;
grant select on public.noticias to anon, authenticated;
