-- Menu de carreiras (pedido do Hugo, 18/12): carreiras e todos os órgãos de cada uma.
-- Aditiva: concursos ganha orgao_id (opcional) e os 5 concursos atuais são ligados ao seu órgão.
-- Em SP o Corpo de Bombeiros faz parte da PM (o concurso é o da PMESP), então não há CBMSP.

create table if not exists public.carreiras (
  id text primary key,
  nome text not null,
  ordem int not null default 0
);

create table if not exists public.orgaos (
  id text primary key,
  sigla text not null,
  nome text not null,
  uf text,
  carreira_id text not null references public.carreiras (id)
);
create index if not exists orgaos_carreira_idx on public.orgaos (carreira_id);

alter table public.carreiras enable row level security;
alter table public.orgaos enable row level security;
grant select on public.carreiras, public.orgaos to anon, authenticated;
create policy "catálogo público" on public.carreiras for select to anon, authenticated using (true);
create policy "catálogo público" on public.orgaos for select to anon, authenticated using (true);

alter table public.concursos add column if not exists orgao_id text references public.orgaos (id);
create index if not exists concursos_orgao_idx on public.concursos (orgao_id);

insert into public.carreiras (id, nome, ordem) values
  ('pm', 'Polícia Militar', 1),
  ('bombeiros', 'Corpo de Bombeiros', 2),
  ('pc', 'Polícia Civil', 3),
  ('penal', 'Polícia Penal', 4),
  ('pf', 'Polícia Federal', 5),
  ('prf', 'Polícia Rodoviária Federal', 6)
on conflict (id) do update set nome = excluded.nome, ordem = excluded.ordem;

insert into public.orgaos (id, sigla, nome, uf, carreira_id) values
  ('pmac', 'PMAC', 'Polícia Militar do Acre', 'AC', 'pm'),
  ('pmal', 'PMAL', 'Polícia Militar de Alagoas', 'AL', 'pm'),
  ('pmap', 'PMAP', 'Polícia Militar do Amapá', 'AP', 'pm'),
  ('pmam', 'PMAM', 'Polícia Militar do Amazonas', 'AM', 'pm'),
  ('pmba', 'PMBA', 'Polícia Militar da Bahia', 'BA', 'pm'),
  ('pmce', 'PMCE', 'Polícia Militar do Ceará', 'CE', 'pm'),
  ('pmdf', 'PMDF', 'Polícia Militar do Distrito Federal', 'DF', 'pm'),
  ('pmes', 'PMES', 'Polícia Militar do Espírito Santo', 'ES', 'pm'),
  ('pmgo', 'PMGO', 'Polícia Militar de Goiás', 'GO', 'pm'),
  ('pmma', 'PMMA', 'Polícia Militar do Maranhão', 'MA', 'pm'),
  ('pmmt', 'PMMT', 'Polícia Militar de Mato Grosso', 'MT', 'pm'),
  ('pmms', 'PMMS', 'Polícia Militar de Mato Grosso do Sul', 'MS', 'pm'),
  ('pmmg', 'PMMG', 'Polícia Militar de Minas Gerais', 'MG', 'pm'),
  ('pmpa', 'PMPA', 'Polícia Militar do Pará', 'PA', 'pm'),
  ('pmpb', 'PMPB', 'Polícia Militar da Paraíba', 'PB', 'pm'),
  ('pmpr', 'PMPR', 'Polícia Militar do Paraná', 'PR', 'pm'),
  ('pmpe', 'PMPE', 'Polícia Militar de Pernambuco', 'PE', 'pm'),
  ('pmpi', 'PMPI', 'Polícia Militar do Piauí', 'PI', 'pm'),
  ('pmerj', 'PMERJ', 'Polícia Militar do Estado do Rio de Janeiro', 'RJ', 'pm'),
  ('pmrn', 'PMRN', 'Polícia Militar do Rio Grande do Norte', 'RN', 'pm'),
  ('bmrs', 'BMRS', 'Brigada Militar do Rio Grande do Sul', 'RS', 'pm'),
  ('pmro', 'PMRO', 'Polícia Militar de Rondônia', 'RO', 'pm'),
  ('pmrr', 'PMRR', 'Polícia Militar de Roraima', 'RR', 'pm'),
  ('pmsc', 'PMSC', 'Polícia Militar de Santa Catarina', 'SC', 'pm'),
  ('pmesp', 'PMESP', 'Polícia Militar do Estado de São Paulo', 'SP', 'pm'),
  ('pmse', 'PMSE', 'Polícia Militar de Sergipe', 'SE', 'pm'),
  ('pmto', 'PMTO', 'Polícia Militar do Tocantins', 'TO', 'pm'),
  ('cbmac', 'CBMAC', 'Corpo de Bombeiros Militar do Acre', 'AC', 'bombeiros'),
  ('cbmal', 'CBMAL', 'Corpo de Bombeiros Militar de Alagoas', 'AL', 'bombeiros'),
  ('cbmap', 'CBMAP', 'Corpo de Bombeiros Militar do Amapá', 'AP', 'bombeiros'),
  ('cbmam', 'CBMAM', 'Corpo de Bombeiros Militar do Amazonas', 'AM', 'bombeiros'),
  ('cbmba', 'CBMBA', 'Corpo de Bombeiros Militar da Bahia', 'BA', 'bombeiros'),
  ('cbmce', 'CBMCE', 'Corpo de Bombeiros Militar do Ceará', 'CE', 'bombeiros'),
  ('cbmdf', 'CBMDF', 'Corpo de Bombeiros Militar do Distrito Federal', 'DF', 'bombeiros'),
  ('cbmes', 'CBMES', 'Corpo de Bombeiros Militar do Espírito Santo', 'ES', 'bombeiros'),
  ('cbmgo', 'CBMGO', 'Corpo de Bombeiros Militar de Goiás', 'GO', 'bombeiros'),
  ('cbmma', 'CBMMA', 'Corpo de Bombeiros Militar do Maranhão', 'MA', 'bombeiros'),
  ('cbmmt', 'CBMMT', 'Corpo de Bombeiros Militar de Mato Grosso', 'MT', 'bombeiros'),
  ('cbmms', 'CBMMS', 'Corpo de Bombeiros Militar de Mato Grosso do Sul', 'MS', 'bombeiros'),
  ('cbmmg', 'CBMMG', 'Corpo de Bombeiros Militar de Minas Gerais', 'MG', 'bombeiros'),
  ('cbmpa', 'CBMPA', 'Corpo de Bombeiros Militar do Pará', 'PA', 'bombeiros'),
  ('cbmpb', 'CBMPB', 'Corpo de Bombeiros Militar da Paraíba', 'PB', 'bombeiros'),
  ('cbmpr', 'CBMPR', 'Corpo de Bombeiros Militar do Paraná', 'PR', 'bombeiros'),
  ('cbmpe', 'CBMPE', 'Corpo de Bombeiros Militar de Pernambuco', 'PE', 'bombeiros'),
  ('cbmpi', 'CBMPI', 'Corpo de Bombeiros Militar do Piauí', 'PI', 'bombeiros'),
  ('cbmerj', 'CBMERJ', 'Corpo de Bombeiros Militar do Estado do Rio de Janeiro', 'RJ', 'bombeiros'),
  ('cbmrn', 'CBMRN', 'Corpo de Bombeiros Militar do Rio Grande do Norte', 'RN', 'bombeiros'),
  ('cbmrs', 'CBMRS', 'Corpo de Bombeiros Militar do Rio Grande do Sul', 'RS', 'bombeiros'),
  ('cbmro', 'CBMRO', 'Corpo de Bombeiros Militar de Rondônia', 'RO', 'bombeiros'),
  ('cbmrr', 'CBMRR', 'Corpo de Bombeiros Militar de Roraima', 'RR', 'bombeiros'),
  ('cbmsc', 'CBMSC', 'Corpo de Bombeiros Militar de Santa Catarina', 'SC', 'bombeiros'),
  ('cbmse', 'CBMSE', 'Corpo de Bombeiros Militar de Sergipe', 'SE', 'bombeiros'),
  ('cbmto', 'CBMTO', 'Corpo de Bombeiros Militar do Tocantins', 'TO', 'bombeiros'),
  ('pcac', 'PCAC', 'Polícia Civil do Acre', 'AC', 'pc'),
  ('pcal', 'PCAL', 'Polícia Civil de Alagoas', 'AL', 'pc'),
  ('pcap', 'PCAP', 'Polícia Civil do Amapá', 'AP', 'pc'),
  ('pcam', 'PCAM', 'Polícia Civil do Amazonas', 'AM', 'pc'),
  ('pcba', 'PCBA', 'Polícia Civil da Bahia', 'BA', 'pc'),
  ('pcce', 'PCCE', 'Polícia Civil do Ceará', 'CE', 'pc'),
  ('pcdf', 'PCDF', 'Polícia Civil do Distrito Federal', 'DF', 'pc'),
  ('pces', 'PCES', 'Polícia Civil do Espírito Santo', 'ES', 'pc'),
  ('pcgo', 'PCGO', 'Polícia Civil de Goiás', 'GO', 'pc'),
  ('pcma', 'PCMA', 'Polícia Civil do Maranhão', 'MA', 'pc'),
  ('pcmt', 'PCMT', 'Polícia Civil de Mato Grosso', 'MT', 'pc'),
  ('pcms', 'PCMS', 'Polícia Civil de Mato Grosso do Sul', 'MS', 'pc'),
  ('pcmg', 'PCMG', 'Polícia Civil de Minas Gerais', 'MG', 'pc'),
  ('pcpa', 'PCPA', 'Polícia Civil do Pará', 'PA', 'pc'),
  ('pcpb', 'PCPB', 'Polícia Civil da Paraíba', 'PB', 'pc'),
  ('pcpr', 'PCPR', 'Polícia Civil do Paraná', 'PR', 'pc'),
  ('pcpe', 'PCPE', 'Polícia Civil de Pernambuco', 'PE', 'pc'),
  ('pcpi', 'PCPI', 'Polícia Civil do Piauí', 'PI', 'pc'),
  ('pcerj', 'PCERJ', 'Polícia Civil do Estado do Rio de Janeiro', 'RJ', 'pc'),
  ('pcrn', 'PCRN', 'Polícia Civil do Rio Grande do Norte', 'RN', 'pc'),
  ('pcrs', 'PCRS', 'Polícia Civil do Rio Grande do Sul', 'RS', 'pc'),
  ('pcro', 'PCRO', 'Polícia Civil de Rondônia', 'RO', 'pc'),
  ('pcrr', 'PCRR', 'Polícia Civil de Roraima', 'RR', 'pc'),
  ('pcsc', 'PCSC', 'Polícia Civil de Santa Catarina', 'SC', 'pc'),
  ('pcsp', 'PCSP', 'Polícia Civil do Estado de São Paulo', 'SP', 'pc'),
  ('pcse', 'PCSE', 'Polícia Civil de Sergipe', 'SE', 'pc'),
  ('pcto', 'PCTO', 'Polícia Civil do Tocantins', 'TO', 'pc'),
  ('ppac', 'PPAC', 'Polícia Penal do Acre', 'AC', 'penal'),
  ('ppal', 'PPAL', 'Polícia Penal de Alagoas', 'AL', 'penal'),
  ('ppap', 'PPAP', 'Polícia Penal do Amapá', 'AP', 'penal'),
  ('ppam', 'PPAM', 'Polícia Penal do Amazonas', 'AM', 'penal'),
  ('ppba', 'PPBA', 'Polícia Penal da Bahia', 'BA', 'penal'),
  ('ppce', 'PPCE', 'Polícia Penal do Ceará', 'CE', 'penal'),
  ('ppdf', 'PPDF', 'Polícia Penal do Distrito Federal', 'DF', 'penal'),
  ('ppes', 'PPES', 'Polícia Penal do Espírito Santo', 'ES', 'penal'),
  ('ppgo', 'PPGO', 'Polícia Penal de Goiás', 'GO', 'penal'),
  ('ppma', 'PPMA', 'Polícia Penal do Maranhão', 'MA', 'penal'),
  ('ppmt', 'PPMT', 'Polícia Penal de Mato Grosso', 'MT', 'penal'),
  ('ppms', 'PPMS', 'Polícia Penal de Mato Grosso do Sul', 'MS', 'penal'),
  ('ppmg', 'PPMG', 'Polícia Penal de Minas Gerais', 'MG', 'penal'),
  ('pppa', 'PPPA', 'Polícia Penal do Pará', 'PA', 'penal'),
  ('pppb', 'PPPB', 'Polícia Penal da Paraíba', 'PB', 'penal'),
  ('pppr', 'PPPR', 'Polícia Penal do Paraná', 'PR', 'penal'),
  ('pppe', 'PPPE', 'Polícia Penal de Pernambuco', 'PE', 'penal'),
  ('pppi', 'PPPI', 'Polícia Penal do Piauí', 'PI', 'penal'),
  ('pprj', 'PPRJ', 'Polícia Penal do Estado do Rio de Janeiro', 'RJ', 'penal'),
  ('pprn', 'PPRN', 'Polícia Penal do Rio Grande do Norte', 'RN', 'penal'),
  ('pprs', 'PPRS', 'Polícia Penal do Rio Grande do Sul', 'RS', 'penal'),
  ('ppro', 'PPRO', 'Polícia Penal de Rondônia', 'RO', 'penal'),
  ('pprr', 'PPRR', 'Polícia Penal de Roraima', 'RR', 'penal'),
  ('ppsc', 'PPSC', 'Polícia Penal de Santa Catarina', 'SC', 'penal'),
  ('ppsp', 'PPSP', 'Polícia Penal do Estado de São Paulo', 'SP', 'penal'),
  ('ppse', 'PPSE', 'Polícia Penal de Sergipe', 'SE', 'penal'),
  ('ppto', 'PPTO', 'Polícia Penal do Tocantins', 'TO', 'penal'),
  ('ppf', 'PPF', 'Polícia Penal Federal', null, 'penal'),
  ('pf', 'PF', 'Polícia Federal', null, 'pf'),
  ('prf', 'PRF', 'Polícia Rodoviária Federal', null, 'prf')
on conflict (id) do update set sigla = excluded.sigla, nome = excluded.nome, uf = excluded.uf, carreira_id = excluded.carreira_id;

update public.concursos set orgao_id = m.orgao
from (values ('pc-ac-2026', 'pcac'), ('pcpe-2026', 'pcpe'), ('pm-sp-2027', 'pmesp'),
             ('pmerj-cfo-2027', 'pmerj'), ('ppen-pe-2026', 'pppe')) as m (concurso, orgao)
where public.concursos.id = m.concurso and public.concursos.orgao_id is null;

-- importar_simulado passa a ler simulado.orgaoId (opcional, id de public.orgaos, ex.: "pcpe").
-- Sem o campo, a reimportação mantém o órgão que já estava ligado ao concurso.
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

  insert into public.simulados (id, concurso_id, cargo_id, titulo, duracao_min, gratis, publicado, versao, detalhes, fase)
  values (
    v_simulado, v_concurso, v_cargo, s ->> 'titulo', (s ->> 'duracaoMin')::int,
    coalesce(s ->> 'status', '') = 'gratis', p_publicar, s ->> 'versao',
    jsonb_strip_nulls(jsonb_build_object(
      'edital', s -> 'edital', 'formato', s -> 'formato', 'notaMinima', s -> 'notaMinima',
      'observacaoDuracao', s -> 'observacaoDuracao', 'provas', s -> 'provas', 'materias', s -> 'materias')),
    coalesce(s ->> 'fase', 'pos-edital')
  )
  on conflict (id) do update set
    concurso_id = excluded.concurso_id, cargo_id = excluded.cargo_id, titulo = excluded.titulo, duracao_min = excluded.duracao_min,
    gratis = excluded.gratis, publicado = public.simulados.publicado or excluded.publicado,
    versao = excluded.versao, detalhes = excluded.detalhes,
    fase = coalesce(s ->> 'fase', public.simulados.fase),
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
