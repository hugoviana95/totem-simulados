-- Subtópicos no desempenho e no caderno de erros (29/12/2026). Nada é apagado:
-- a visão é nova e caderno_erros ganha a coluna subtopico no fim (por isso é recriada).

create or replace view public.desempenho_subtopicos with (security_invoker = true) as
select t.usuario_id,
       q.disciplina_id,
       d.nome as disciplina,
       st.id as subtopico_id,
       st.nome as subtopico,
       st.ordem,
       count(*)::integer as questoes,
       (count(*) filter (where r.correta))::integer as acertos,
       round(100.0 * (count(*) filter (where r.correta))::numeric / count(*)::numeric, 1) as pct_acertos
from public.respostas r
join public.tentativas t on t.id = r.tentativa_id and t.entregue_em is not null
join public.questoes q on q.id = r.questao_id
join public.disciplinas d on d.id = q.disciplina_id
join public.assuntos a on a.id = q.assunto_id
join public.subtopicos st on st.id = a.subtopico_id
group by t.usuario_id, q.disciplina_id, d.nome, st.id, st.nome, st.ordem;
grant select on public.desempenho_subtopicos to authenticated;

drop function if exists public.caderno_erros(text);
create function public.caderno_erros(p_cargo text default null)
returns table(questao_id text, simulado_id text, simulado_titulo text, errou_em timestamptz, vezes_errou integer,
              disciplina text, assunto text, topico text, regra text, diagnostico text, etapa smallint,
              proxima_revisao date, arquivada boolean, atualizada boolean, subtopico text)
language sql stable security definer set search_path to ''
as $function$
  with respondidas as (
    select sq.questao_id, t.simulado_id, t.entregue_em,
           coalesce(r.correta, false) as correta,
           r.letra, r.versao_questao
    from public.tentativas t
    join public.simulados s on s.id = t.simulado_id
    join public.simulado_questoes sq on sq.simulado_id = t.simulado_id
    left join public.respostas r on r.tentativa_id = t.id and r.questao_id = sq.questao_id
    where t.usuario_id = (select auth.uid())
      and t.entregue_em is not null
      and (p_cargo is null or s.cargo_id = p_cargo)
  ),
  erros as (
    select distinct on (e.questao_id)
           e.questao_id, e.simulado_id, e.entregue_em, e.letra, e.versao_questao,
           count(*) over (partition by e.questao_id) as vezes
    from respondidas e
    where not e.correta
    order by e.questao_id, e.entregue_em desc
  )
  select e.questao_id, e.simulado_id, s.titulo, e.entregue_em, e.vezes::integer,
         d.nome, a.nome, q.topico,
         i.regra, i.diagnostico,
         case when vivo then i.etapa else 0::smallint end,
         case when vivo then i.proxima_revisao else ((e.entregue_em at time zone 'America/Sao_Paulo')::date + 1) end,
         case when vivo then i.arquivada_em is not null else false end,
         (not vivo) and e.letra is not null and e.versao_questao is distinct from privado.versao_questao(e.questao_id),
         st.nome
  from erros e
  join public.questoes q on q.id = e.questao_id
  join public.simulados s on s.id = e.simulado_id
  left join public.disciplinas d on d.id = q.disciplina_id
  left join public.assuntos a on a.id = q.assunto_id
  left join public.subtopicos st on st.id = a.subtopico_id
  left join public.caderno_itens i on i.usuario_id = (select auth.uid()) and i.questao_id = e.questao_id
  cross join lateral (select i.usuario_id is not null and i.ciclo_desde >= e.entregue_em as vivo) v
  order by 12, e.entregue_em desc;
$function$;
revoke all on function public.caderno_erros(text) from public, anon;
grant execute on function public.caderno_erros(text) to authenticated, service_role;
