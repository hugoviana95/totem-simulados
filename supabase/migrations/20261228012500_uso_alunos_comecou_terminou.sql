-- Uso da plataforma: "provas" vira "comecou" (tentativas que existem no banco, entregues ou não) e "terminou" (entregues).
-- "Fez o grátis" passa a contar só com a prova do simulado grátis ENTREGUE, e "voltou" é um dia de uso depois dessa entrega.
drop function if exists public.uso_alunos();
create function public.uso_alunos()
returns table (
  usuario_id uuid,
  nome text,
  email text,
  criado_em timestamptz,
  dias int,
  ultima_visita timestamptz,
  comecou int,
  terminou int,
  fez_gratis boolean,
  voltou_depois_gratis boolean,
  registro_desde date,
  provas int -- igual a comecou; fica até a produção ler as colunas novas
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
    select t.usuario_id, min((t.entregue_em at time zone 'America/Sao_Paulo')::date) as dia
    from public.tentativas t
    join public.acessos a on a.usuario_id = t.usuario_id and a.simulado_id = t.simulado_id and a.origem = 'gratis'
    where t.entregue_em is not null
    group by t.usuario_id
  )
  select p.id, p.nome, p.email, p.criado_em,
    (select count(distinct x.dia)::int from dias x where x.usuario_id = p.id),
    (select max(x.momento) from dias x where x.usuario_id = p.id),
    (select count(*)::int from public.tentativas t where t.usuario_id = p.id),
    (select count(*)::int from public.tentativas t where t.usuario_id = p.id and t.entregue_em is not null),
    g.usuario_id is not null,
    g.usuario_id is not null and exists (select 1 from dias x where x.usuario_id = p.id and x.dia > g.dia),
    (select min(d.dia) from public.dias_uso d),
    (select count(*)::int from public.tentativas t where t.usuario_id = p.id)
  from public.perfis p
  left join gratis g on g.usuario_id = p.id
  where p.papel <> 'admin'
  order by 6 desc nulls last;
end;
$$;
revoke all on function public.uso_alunos() from public, anon;
grant execute on function public.uso_alunos() to authenticated;
