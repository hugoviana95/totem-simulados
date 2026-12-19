-- Simulado de exemplo: um único simulado grátis (genérico) para quem quer testar a plataforma.
-- Ele fica fora do catálogo de concursos e aparece em destaque na página inicial e em /simulados.
-- O JSON marca com simulado.exemplo = true.

alter table public.simulados add column if not exists exemplo boolean not null default false;
comment on column public.simulados.exemplo is
  'true = simulado de exemplo grátis (fora do catálogo de concursos, em destaque para quem chega).';

create or replace function public.importar_simulado(p_arquivo jsonb, p_publicar boolean default false)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  s jsonb := p_arquivo -> 'simulado';
  v_concurso text := s ->> 'concursoId';
  v_simulado text := s ->> 'id';
  v_cargo text := (s ->> 'concursoId') || '-' || (s ->> 'cargoId');
begin
  if p_arquivo ->> 'formato' is distinct from 'totem-simulado@2' then
    raise exception 'formato não suportado: %', p_arquivo ->> 'formato';
  end if;
  if s ->> 'fase' is not null and s ->> 'fase' not in ('pre-edital', 'pos-edital') then
    raise exception 'simulado.fase deve ser "pre-edital" ou "pos-edital" (veio %)', s ->> 'fase';
  end if;

  insert into public.bancas (id, nome) values (s ->> 'bancaId', s ->> 'banca')
  on conflict (id) do update set nome = excluded.nome;

  insert into public.concursos (id, orgao, orgao_curto, banca_id, ano, edital, orgao_id)
  values (v_concurso, coalesce(s ->> 'orgao', s ->> 'concurso'), s ->> 'concursoCurto',
          s ->> 'bancaId', (s ->> 'ano')::int, s ->> 'edital', s ->> 'orgaoId')
  on conflict (id) do update set
    orgao = excluded.orgao, orgao_curto = excluded.orgao_curto,
    banca_id = excluded.banca_id, ano = excluded.ano, edital = excluded.edital,
    orgao_id = coalesce(excluded.orgao_id, public.concursos.orgao_id);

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

  insert into public.simulados (id, concurso_id, cargo_id, titulo, duracao_min, gratis, publicado, versao, detalhes, fase, exemplo)
  values (
    v_simulado, v_concurso, v_cargo, s ->> 'titulo', (s ->> 'duracaoMin')::int,
    coalesce(s ->> 'status', '') = 'gratis', p_publicar, s ->> 'versao',
    jsonb_strip_nulls(jsonb_build_object(
      'edital', s -> 'edital', 'formato', s -> 'formato', 'notaMinima', s -> 'notaMinima',
      'observacaoDuracao', s -> 'observacaoDuracao', 'provas', s -> 'provas', 'materias', s -> 'materias')),
    coalesce(s ->> 'fase', 'pos-edital'),
    coalesce((s ->> 'exemplo')::boolean, false)
  )
  on conflict (id) do update set
    concurso_id = excluded.concurso_id, cargo_id = excluded.cargo_id, titulo = excluded.titulo, duracao_min = excluded.duracao_min,
    gratis = excluded.gratis, publicado = public.simulados.publicado or excluded.publicado,
    versao = excluded.versao, detalhes = excluded.detalhes,
    fase = coalesce(s ->> 'fase', public.simulados.fase),
    exemplo = coalesce((s ->> 'exemplo')::boolean, public.simulados.exemplo),
    atualizado_em = now();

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
$function$;
