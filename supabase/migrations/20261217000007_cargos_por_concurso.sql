-- Um concurso (edital) pode ter vários cargos. Ex.: PC PE 2026 tem Agente e Escrivão.
-- Antes cada linha de `concursos` era um cargo; agora o cargo vai para a tabela `cargos`,
-- e simulados e notas de corte apontam para o cargo.

create table public.cargos (
  id text primary key, -- concurso + cargo, ex.: pcpe-2026-escrivao-de-policia
  concurso_id text not null references public.concursos (id) on delete cascade,
  cargo_id text not null, -- ex.: escrivao-de-policia
  nome text not null, -- ex.: Escrivão de Polícia
  vagas int,
  data_prova date,
  formato text, -- ex.: "60 questões de A a E · sem desconto por erro"
  visivel boolean not null default true, -- false esconde só este cargo da página inicial
  criado_em timestamptz not null default now(),
  unique (concurso_id, cargo_id)
);

create index on public.cargos (concurso_id);

alter table public.cargos enable row level security;
revoke all on public.cargos from anon, authenticated;
grant select on public.cargos to anon, authenticated;
create policy "catálogo público" on public.cargos for select to anon, authenticated using (true);

-- Os cargos que hoje estão em `concursos`.
insert into public.cargos (id, concurso_id, cargo_id, nome, data_prova, formato)
select c.id || '-' || c.cargo_id, c.id, c.cargo_id, c.cargo, c.data_prova, c.formato
from public.concursos c;

update public.cargos set vagas = v.vagas
from (values
  ('pcpe-2026-agente-de-policia', 1200),
  ('ppen-pe-2026-policial-penal', 700),
  ('pmerj-cfo-2027-oficial-cfo', 100),
  ('pc-ac-2026-investigador', 74),
  ('pm-sp-2027-aluno-soldado', 2000)
) as v (id, vagas)
where public.cargos.id = v.id;

-- PC PE 2026: Escrivão de Polícia (70 vagas, mesmo edital, Cebraspe).
insert into public.cargos (id, concurso_id, cargo_id, nome, vagas)
values ('pcpe-2026-escrivao-de-policia', 'pcpe-2026', 'escrivao-de-policia', 'Escrivão de Polícia', 70);

-- Simulados passam a apontar para o cargo.
alter table public.simulados add column cargo_id text references public.cargos (id);
update public.simulados s set cargo_id = s.concurso_id || '-' || c.cargo_id
from public.concursos c where c.id = s.concurso_id;
alter table public.simulados alter column cargo_id set not null;
create index on public.simulados (cargo_id);

-- Notas de corte são de um cargo.
alter table public.notas_corte add column cargo_id text references public.cargos (id) on delete cascade;
update public.notas_corte n set cargo_id = n.concurso_id || '-' || c.cargo_id
from public.concursos c where c.id = n.concurso_id;
alter table public.notas_corte alter column cargo_id set not null;
alter table public.notas_corte drop constraint notas_corte_concurso_id_ano_key;
alter table public.notas_corte drop column concurso_id;
alter table public.notas_corte add constraint notas_corte_cargo_id_ano_key unique (cargo_id, ano);

-- O que era do cargo sai de `concursos`.
alter table public.concursos drop column cargo_id, drop column cargo, drop column data_prova, drop column formato;

-- Importação: o arquivo traz concursoId + cargoId; o cargo é criado se não existir.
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
  v_cargo text := (s ->> 'concursoId') || '-' || (s ->> 'cargoId');
begin
  if p_arquivo ->> 'formato' is distinct from 'totem-simulado@2' then
    raise exception 'formato não suportado: %', p_arquivo ->> 'formato';
  end if;

  insert into public.bancas (id, nome) values (s ->> 'bancaId', s ->> 'banca')
  on conflict (id) do update set nome = excluded.nome;

  insert into public.concursos (id, orgao, orgao_curto, banca_id, ano, edital)
  values (v_concurso, coalesce(s ->> 'orgao', s ->> 'concurso'), s ->> 'concursoCurto',
          s ->> 'bancaId', (s ->> 'ano')::int, s ->> 'edital')
  on conflict (id) do update set
    orgao = excluded.orgao, orgao_curto = excluded.orgao_curto,
    banca_id = excluded.banca_id, ano = excluded.ano, edital = excluded.edital;

  insert into public.cargos (id, concurso_id, cargo_id, nome)
  values (v_cargo, v_concurso, s ->> 'cargoId', s ->> 'cargo')
  on conflict (id) do update set nome = excluded.nome;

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

  insert into public.simulados (id, concurso_id, cargo_id, titulo, duracao_min, gratis, publicado, versao, detalhes)
  values (
    v_simulado, v_concurso, v_cargo, s ->> 'titulo', (s ->> 'duracaoMin')::int,
    coalesce(s ->> 'status', '') = 'gratis', p_publicar, s ->> 'versao',
    jsonb_strip_nulls(jsonb_build_object(
      'edital', s -> 'edital', 'formato', s -> 'formato', 'notaMinima', s -> 'notaMinima',
      'observacaoDuracao', s -> 'observacaoDuracao', 'provas', s -> 'provas', 'materias', s -> 'materias'))
  )
  on conflict (id) do update set
    concurso_id = excluded.concurso_id, cargo_id = excluded.cargo_id, titulo = excluded.titulo, duracao_min = excluded.duracao_min,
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

-- PC PE visível: assim o Escrivão (ainda sem simulado) aparece na página inicial.
update public.concursos set visivel = true where id = 'pcpe-2026';
