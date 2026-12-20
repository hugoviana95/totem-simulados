-- Avaliação dos simulados (1 a 5 estrelas + comentário) e erros reportados por questão.
-- Escritas só por RPC; o aluno vê o que é dele, o admin vê tudo. Média pública só com 5+ avaliações.

create table public.avaliacoes (
  simulado_id text not null references public.simulados (id) on delete cascade,
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  estrelas smallint not null check (estrelas between 1 and 5),
  comentario text check (char_length(comentario) <= 500),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (simulado_id, usuario_id)
);
alter table public.avaliacoes enable row level security;
create policy "ver a própria avaliação ou admin vê todas"
  on public.avaliacoes for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.eh_admin()));

create table public.erros_reportados (
  id bigint generated always as identity primary key,
  questao_id text not null references public.questoes (id) on delete cascade,
  usuario_id uuid references public.perfis (id) on delete set null,
  tipo text not null check (tipo in ('gabarito', 'enunciado', 'alternativas', 'comentario', 'outro')),
  descricao text check (char_length(descricao) <= 1000),
  resolvido boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on public.erros_reportados (resolvido, criado_em desc);
alter table public.erros_reportados enable row level security;
create policy "ver os próprios reportes ou admin vê todos"
  on public.erros_reportados for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.eh_admin()));

-- Só avalia quem entregou ao menos uma tentativa do simulado. Avaliar de novo substitui.
create or replace function public.avaliar_simulado(p_simulado text, p_estrelas int, p_comentario text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then raise exception 'login necessário'; end if;
  if p_estrelas not between 1 and 5 then raise exception 'estrelas de 1 a 5'; end if;
  if not exists (
    select 1 from public.tentativas
    where usuario_id = v_usuario and simulado_id = p_simulado and entregue_em is not null
  ) then
    raise exception 'entregue o simulado antes de avaliar';
  end if;
  insert into public.avaliacoes (simulado_id, usuario_id, estrelas, comentario)
  values (p_simulado, v_usuario, p_estrelas, nullif(left(trim(coalesce(p_comentario, '')), 500), ''))
  on conflict (simulado_id, usuario_id) do update
    set estrelas = excluded.estrelas, comentario = excluded.comentario, atualizado_em = now();
end;
$$;
revoke execute on function public.avaliar_simulado(text, int, text) from public, anon;
grant execute on function public.avaliar_simulado(text, int, text) to authenticated;

-- Só reporta quem entregou uma tentativa do simulado da questão (é quando vê o gabarito).
create or replace function public.reportar_erro(p_questao text, p_tipo text, p_descricao text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then raise exception 'login necessário'; end if;
  if not exists (
    select 1 from public.questoes q
    join public.tentativas t on t.simulado_id = q.simulado_id
    where q.id = p_questao and t.usuario_id = v_usuario and t.entregue_em is not null
  ) then
    raise exception 'questão não encontrada';
  end if;
  if (select count(*) from public.erros_reportados
      where usuario_id = v_usuario and criado_em > now() - interval '1 day') >= 30 then
    raise exception 'muitos reportes hoje';
  end if;
  insert into public.erros_reportados (questao_id, usuario_id, tipo, descricao)
  values (p_questao, v_usuario, p_tipo, nullif(left(trim(coalesce(p_descricao, '')), 1000), ''));
end;
$$;
revoke execute on function public.reportar_erro(text, text, text) from public, anon;
grant execute on function public.reportar_erro(text, text, text) to authenticated;

-- Média por simulado, só a partir de 5 avaliações (público, inclusive sem login).
create or replace function public.medias_avaliacoes()
returns table (simulado_id text, media numeric, total int)
language sql
stable
security definer
set search_path = ''
as $$
  select a.simulado_id, round(avg(a.estrelas)::numeric, 1), count(*)::int
  from public.avaliacoes a
  join public.simulados s on s.id = a.simulado_id and s.publicado
  group by a.simulado_id
  having count(*) >= 5;
$$;
grant execute on function public.medias_avaliacoes() to anon, authenticated;

-- Admin marca erro como resolvido.
create or replace function public.resolver_erro(p_id bigint, p_resolvido boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select privado.eh_admin()) then raise exception 'só admin'; end if;
  update public.erros_reportados set resolvido = p_resolvido where id = p_id;
end;
$$;
revoke execute on function public.resolver_erro(bigint, boolean) from public, anon;
grant execute on function public.resolver_erro(bigint, boolean) to authenticated;
