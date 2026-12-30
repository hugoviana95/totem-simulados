-- Desempenho por simulado (aditivo): a tela /painel/desempenho conta só os simulados do concurso escolhido.
-- Uma linha por aluno, simulado, matéria e subtópico (subtópico nulo quando a matéria não tem).
-- O tempo vem como soma e quantidade para o site tirar a média de vários simulados juntos.
create or replace view public.desempenho_simulado_materias with (security_invoker = true) as
select t.usuario_id,
       t.simulado_id,
       q.disciplina_id,
       d.nome as disciplina,
       st.nome as subtopico,
       st.ordem,
       count(*)::integer as questoes,
       (count(*) filter (where r.correta))::integer as acertos,
       coalesce(sum(r.tempo_seg) filter (where r.tempo_seg > 0), 0)::integer as tempo_soma_seg,
       (count(*) filter (where r.tempo_seg > 0))::integer as com_tempo
from public.respostas r
join public.tentativas t on t.id = r.tentativa_id and t.entregue_em is not null
join public.questoes q on q.id = r.questao_id
join public.disciplinas d on d.id = q.disciplina_id
left join public.assuntos a on a.id = q.assunto_id
left join public.subtopicos st on st.id = a.subtopico_id
group by t.usuario_id, t.simulado_id, q.disciplina_id, d.nome, st.nome, st.ordem;
grant select on public.desempenho_simulado_materias to authenticated;
revoke all on public.desempenho_simulado_materias from anon;
