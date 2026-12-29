-- Subtópicos de cada simulado publicado, para a página do concurso (ex.: "História: História de Pernambuco").
-- Só metadados (matéria e nomes dos subtópicos), como as matérias que a página já mostra.
-- Devolve um jsonb só ({"simulado|disciplina": ["subtópico", ...]}), porque a API corta listas em 1.000 linhas.
drop function if exists public.subtopicos_simulados();
create or replace function public.subtopicos_simulados()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(chave, nomes), '{}'::jsonb)
  from (
    select chave, jsonb_agg(nome order by ordem) as nomes
    from (
      select distinct sq.simulado_id || '|' || q.disciplina_id as chave, st.nome, st.ordem
      from public.simulado_questoes sq
      join public.simulados s on s.id = sq.simulado_id and s.publicado
      join public.questoes q on q.id = sq.questao_id
      join public.assuntos a on a.id = q.assunto_id
      join public.subtopicos st on st.id = a.subtopico_id
    ) d
    group by chave
  ) x;
$$;
revoke all on function public.subtopicos_simulados() from public;
grant execute on function public.subtopicos_simulados() to anon, authenticated, service_role;
