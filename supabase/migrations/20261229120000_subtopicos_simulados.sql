-- Subtópicos de cada simulado publicado, para a página do concurso (ex.: "História: História de Pernambuco").
-- Só metadados (matéria, subtópico e quantas questões), como as matérias que a página já mostra.
create or replace function public.subtopicos_simulados()
returns table(simulado_id text, disciplina_id text, subtopico text, questoes integer)
language sql stable security definer set search_path = '' as $$
  select sq.simulado_id, q.disciplina_id, st.nome, count(*)::integer
  from public.simulado_questoes sq
  join public.simulados s on s.id = sq.simulado_id and s.publicado
  join public.questoes q on q.id = sq.questao_id
  join public.assuntos a on a.id = q.assunto_id
  join public.subtopicos st on st.id = a.subtopico_id
  group by sq.simulado_id, q.disciplina_id, st.nome, st.ordem
  order by sq.simulado_id, q.disciplina_id, st.ordem;
$$;
revoke all on function public.subtopicos_simulados() from public;
grant execute on function public.subtopicos_simulados() to anon, authenticated, service_role;
