-- Lista oficial de matérias (pedido do Hugo, 19/12): nada de "Português" ao lado de "Língua Portuguesa".
-- A tabela disciplinas vira o catálogo: id e nome fixos + apelidos. importar_simulado aceita o id
-- ou um nome/apelido e grava sempre o id oficial; o que não bate com nada é recusado.
-- Matéria nova entra por migração (acréscimo a esta lista). Nada é apagado.

alter table public.disciplinas add column if not exists apelidos text[] not null default '{}';
comment on column public.disciplinas.apelidos is
  'Outros nomes da mesma matéria (ex.: Português). importar_simulado converte para o id oficial.';

-- Forma comparável de um nome: minúsculas, sem acento, sem "noções de", espaços simples.
create or replace function public.normalizar_nome(p text)
returns text
language sql
immutable
set search_path to ''
as $$
  select nullif(trim(regexp_replace(regexp_replace(
    translate(lower(coalesce(p, '')), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'),
    '^(nocoes( basicas)? de |conhecimentos basicos de )', ''), '[^a-z0-9]+', ' ', 'g')), '')
$$;

-- Id oficial da matéria a partir do id ou do nome/apelido; null se não está na lista.
create or replace function public.resolver_disciplina(p_id text, p_nome text)
returns text
language sql
stable
set search_path to ''
as $$
  select coalesce(
    (select d.id from public.disciplinas d where d.id = p_id),
    (select d.id from public.disciplinas d
      where public.normalizar_nome(p_nome) is not null
        and (public.normalizar_nome(d.nome) = public.normalizar_nome(p_nome)
          or exists (select 1 from unnest(d.apelidos) a where public.normalizar_nome(a) = public.normalizar_nome(p_nome)))
      order by d.id limit 1)
  )
$$;
revoke execute on function public.resolver_disciplina(text, text) from public, anon, authenticated;
grant execute on function public.resolver_disciplina(text, text) to service_role;

insert into public.disciplinas (id, nome, apelidos) values
  ('lingua-portuguesa', 'Língua Portuguesa', array['Português', 'Portugues', 'Língua Portuguesa e Interpretação de Textos', 'Interpretação de Textos', 'Gramática']::text[]),
  ('matematica', 'Matemática', array['Matemática Básica', 'Matemática Elementar']::text[]),
  ('raciocinio-logico', 'Raciocínio Lógico', array['Raciocínio Lógico-Matemático', 'Raciocínio Lógico Matemático', 'Raciocínio Lógico e Matemático', 'Lógica', 'Raciocínio Analítico']::text[]),
  ('informatica', 'Informática', array['Informática Básica', 'Tecnologia da Informação']::text[]),
  ('direito-constitucional', 'Direito Constitucional', array['Constitucional']::text[]),
  ('direito-administrativo', 'Direito Administrativo', array['Administrativo']::text[]),
  ('direito-penal', 'Direito Penal', array['Penal']::text[]),
  ('direito-processual-penal', 'Direito Processual Penal', array['Processo Penal', 'Processual Penal']::text[]),
  ('legislacao-estadual', 'Legislação Estadual', array['Legislação Específica Estadual', 'Legislação Institucional']::text[]),
  ('contabilidade-geral', 'Contabilidade Geral', array['Contabilidade']::text[]),
  ('estatistica', 'Estatística', array[]::text[]),
  ('arquivologia', 'Arquivologia', array['Arquivística']::text[]),
  ('conhecimentos-gerais', 'Conhecimentos Gerais', array['Conhecimentos Gerais e Atualidades']::text[]),
  ('administracao-publica', 'Noções de Administração Pública', array['Administração Pública']::text[]),
  ('atualidades', 'Atualidades', array['Realidade Brasileira']::text[]),
  ('direitos-humanos', 'Direitos Humanos', array[]::text[]),
  ('legislacao-especial', 'Legislação Penal Especial', array['Legislação Especial', 'Legislação Extravagante', 'Legislação Penal Extravagante', 'Leis Penais Especiais']::text[]),
  ('direito-penal-militar', 'Direito Penal Militar', array[]::text[]),
  ('direito-processual-penal-militar', 'Direito Processual Penal Militar', array['Processo Penal Militar']::text[]),
  ('direito-civil', 'Direito Civil', array[]::text[]),
  ('direito-processual-civil', 'Direito Processual Civil', array['Processo Civil']::text[]),
  ('medicina-legal', 'Medicina Legal', array[]::text[]),
  ('criminologia', 'Criminologia', array[]::text[]),
  ('legislacao-transito', 'Legislação de Trânsito', array['Código de Trânsito Brasileiro', 'CTB']::text[]),
  ('etica-servico-publico', 'Ética no Serviço Público', array['Ética', 'Ética e Conduta Pública']::text[]),
  ('administracao-geral', 'Administração Geral', array['Administração']::text[]),
  ('historia', 'História', array['História do Brasil']::text[]),
  ('geografia', 'Geografia', array['Geografia do Brasil']::text[]),
  ('fisica', 'Física', array[]::text[]),
  ('quimica', 'Química', array[]::text[]),
  ('biologia', 'Biologia', array[]::text[]),
  ('lingua-inglesa', 'Língua Inglesa', array['Inglês']::text[]),
  ('lingua-espanhola', 'Língua Espanhola', array['Espanhol']::text[]),
  ('redacao', 'Redação', array['Prova Discursiva', 'Discursiva']::text[])
on conflict (id) do update set nome = excluded.nome, apelidos = excluded.apelidos;

-- Dois nomes oficiais iguais (depois de normalizar) não podem existir.
create unique index if not exists disciplinas_nome_normalizado on public.disciplinas (public.normalizar_nome(nome));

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
  v_fora text;
  v_arquivo jsonb;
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

  -- Matérias: só as da lista oficial (tabela disciplinas). Id ou nome/apelido viram o id oficial;
  -- o que não bate com nada é recusado (para não nascer "Português" ao lado de "Língua Portuguesa").
  select string_agg(distinct coalesce(q -> 'disciplina' ->> 'nome', q -> 'disciplina' ->> 'id'), ', ')
    into v_fora
  from jsonb_array_elements(p_arquivo -> 'questoes') q
  where public.resolver_disciplina(q -> 'disciplina' ->> 'id', q -> 'disciplina' ->> 'nome') is null;
  if v_fora is not null then
    raise exception 'matéria fora da lista oficial: %. Use um id de public.disciplinas ou peça para cadastrar a matéria.', v_fora;
  end if;

  -- Reescreve o arquivo com os ids e nomes oficiais (questões e simulado.materias).
  v_arquivo := jsonb_set(p_arquivo, '{questoes}', (
    select jsonb_agg(jsonb_set(q, '{disciplina}', jsonb_build_object('id', d.id, 'nome', d.nome)) order by ord)
    from jsonb_array_elements(p_arquivo -> 'questoes') with ordinality as x(q, ord)
    join public.disciplinas d on d.id = public.resolver_disciplina(q -> 'disciplina' ->> 'id', q -> 'disciplina' ->> 'nome')
  ));
  if jsonb_typeof(s -> 'materias') = 'array' then
    s := jsonb_set(s, '{materias}', (
      select coalesce(jsonb_agg(
        case when d.id is null then m else m || jsonb_build_object('id', d.id, 'nome', d.nome) end order by ord), '[]'::jsonb)
      from jsonb_array_elements(s -> 'materias') with ordinality as x(m, ord)
      left join public.disciplinas d on d.id = public.resolver_disciplina(m ->> 'id', m ->> 'nome')
    ));
  end if;
  p_arquivo := v_arquivo;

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

