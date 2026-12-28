-- Dias de uso por aluno: uma linha por usuário e dia (fuso de São Paulo), com o primeiro e o último acesso do dia.
-- Sem IP, sem páginas visitadas. Só o admin lê (pela função uso_alunos). Excluir a conta apaga as linhas (cascade).
create table public.dias_uso (
  usuario_id uuid not null references public.perfis(id) on delete cascade,
  dia date not null,
  primeiro timestamptz not null default now(),
  ultimo timestamptz not null default now(),
  primary key (usuario_id, dia)
);
alter table public.dias_uso enable row level security;
create policy dias_uso_admin_le on public.dias_uso for select to authenticated using ((select privado.eh_admin()));
revoke all on public.dias_uso from anon, authenticated;
grant select on public.dias_uso to authenticated;
comment on table public.dias_uso is 'Dias em que cada usuário usou o site logado (fuso America/Sao_Paulo): primeiro e último acesso do dia. Gravado por registrar_dia_uso(); só o admin lê.';

-- Gravada pelo proxy do site (no máximo uma vez a cada 15 min por navegador). Só mexe na linha do próprio usuário.
create or replace function public.registrar_dia_uso()
returns void
language sql
security definer
set search_path to ''
as $$
  insert into public.dias_uso (usuario_id, dia)
  select auth.uid(), (now() at time zone 'America/Sao_Paulo')::date
  where auth.uid() is not null and exists (select 1 from public.perfis where id = auth.uid())
  on conflict (usuario_id, dia) do update set ultimo = now();
$$;
revoke all on function public.registrar_dia_uso() from public, anon;
grant execute on function public.registrar_dia_uso() to authenticated;

-- Resumo por aluno para o admin (contas de admin ficam fora). Os dias antes do registro existir
-- vêm do cadastro e das provas começadas, então são parciais (ver registro_desde).
create or replace function public.uso_alunos()
returns table (
  usuario_id uuid,
  nome text,
  email text,
  criado_em timestamptz,
  dias int,
  ultima_visita timestamptz,
  provas int,
  fez_gratis boolean,
  voltou_depois_gratis boolean,
  registro_desde date
)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not (select privado.eh_admin()) then
    raise exception 'só para admin' using errcode = '42501';
  end if;
  return query
  with dias as (
    select d.usuario_id, d.dia, d.ultimo as momento from public.dias_uso d
    union all
    select t.usuario_id, (t.iniciada_em at time zone 'America/Sao_Paulo')::date, coalesce(t.entregue_em, t.iniciada_em) from public.tentativas t
    union all
    select p.id, (p.criado_em at time zone 'America/Sao_Paulo')::date, p.criado_em from public.perfis p
  ),
  gratis as (
    select a.usuario_id, min((a.criado_em at time zone 'America/Sao_Paulo')::date) as dia
    from public.acessos a where a.origem = 'gratis' group by a.usuario_id
  )
  select p.id, p.nome, p.email, p.criado_em,
    (select count(distinct x.dia)::int from dias x where x.usuario_id = p.id),
    (select max(x.momento) from dias x where x.usuario_id = p.id),
    (select count(*)::int from public.tentativas t where t.usuario_id = p.id),
    g.usuario_id is not null,
    g.usuario_id is not null and exists (select 1 from dias x where x.usuario_id = p.id and x.dia > g.dia),
    (select min(d.dia) from public.dias_uso d)
  from public.perfis p
  left join gratis g on g.usuario_id = p.id
  where p.papel <> 'admin'
  order by 6 desc nulls last;
end;
$$;
revoke all on function public.uso_alunos() from public, anon;
grant execute on function public.uso_alunos() to authenticated;
