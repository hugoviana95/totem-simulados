-- Subtópicos: um nível entre a disciplina e o assunto do edital (ex.: História > História de Pernambuco).
-- Pedido do Hugo em 29/12/2026 (lista aprovada: /mnt/project-files/dev/subtopicos/proposta.md).
-- Só aditiva: tabela nova, coluna nova em assuntos e gatilho que classifica assunto novo.

create table if not exists public.subtopicos (
  id bigint generated always as identity primary key,
  disciplina_id text not null references public.disciplinas(id),
  nome text not null,
  ordem int not null default 0,
  unique (disciplina_id, nome)
);
alter table public.subtopicos enable row level security;
create policy "catálogo público" on public.subtopicos for select to anon, authenticated using (true);
grant select on public.subtopicos to anon, authenticated;

alter table public.assuntos add column if not exists subtopico_id bigint references public.subtopicos(id);
create index if not exists assuntos_subtopico on public.assuntos (subtopico_id);

-- Regra que dá o subtópico pelo nome do assunto do edital (null = matéria sem subtópico).
create or replace function privado.subtopico_padrao(c text, d text, nome text)
returns text language sql immutable set search_path = '' as $$
  select case
    when d='historia' and c in ('pmpe-2026','cbmpe-2026') then 'História de Pernambuco'
    when d='historia' and c in ('pmac-pre','pc-ac-2026') then 'História do Acre'
    when d='historia' and c='pcto-2026' then 'História do Tocantins'
    when d='historia' and n ~ 'bahia|baiana' then 'História da Bahia'
    when d='historia' and n ~ 'paraná|erva-mate|contestado' then 'História do Paraná'
    when d='historia' and n ~ 'história geral|guerra fria|globaliza' then 'História Geral'
    when d='historia' then 'História do Brasil'
    when d='geografia' and c in ('pmac-pre','pc-ac-2026') then 'Geografia do Acre'
    when d='geografia' and c='pcto-2026' then 'Geografia do Tocantins'
    when d='geografia' and n ~ 'bahia' then 'Geografia da Bahia'
    when d='geografia' and n ~ 'geral|mundial|blocos' then 'Geografia Geral'
    when d='geografia' and n ~ 'escala|coordenada|cartogra' then 'Cartografia'
    when d='geografia' then 'Geografia do Brasil'
    when d='conhecimentos-gerais' and n ~ 'história geral' then 'História Geral'
    when d='conhecimentos-gerais' and n ~ 'história do brasil' then 'História do Brasil'
    when d='conhecimentos-gerais' and n ~ 'geografia geral' then 'Geografia Geral'
    when d='conhecimentos-gerais' and n ~ 'geografia do brasil' then 'Geografia do Brasil'
    when d='conhecimentos-gerais' then 'Atualidades'
    when d='atualidades' and n ~ 'ambient|clim|ecolog|sustent|desastre|defesa civil' then 'Meio ambiente'
    when d='atualidades' and n ~ 'tecnolog' then 'Ciência e tecnologia'
    when d='atualidades' and n ~ 'mundo|global|internacion|mercosul|latina' then 'Mundo'
    when d='atualidades' then 'Brasil: política e sociedade'
    when d='lingua-portuguesa' and n ~ 'redação oficial|correspondência oficial|expedientes|tipo de documento' then 'Redação oficial'
    when d='lingua-portuguesa' and n ~ 'crase' and n !~ 'regência' then 'Crase'
    when d='lingua-portuguesa' and n ~ 'regência' then 'Regência'
    when d='lingua-portuguesa' and n ~ 'concordância' then 'Concordância'
    when d='lingua-portuguesa' and n ~ 'colocação' then 'Colocação pronominal'
    when d='lingua-portuguesa' and n ~ 'pontuação' then 'Pontuação'
    when d='lingua-portuguesa' and n ~ 'ortografia|acentuação' then 'Ortografia e acentuação'
    when d='lingua-portuguesa' and n ~ 'reescri|substituição|reorganização' then 'Reescrita de frases'
    when d='lingua-portuguesa' and n ~ 'coesão|coesiv|referencia|conect|coerência' then 'Coesão e coerência'
    when d='lingua-portuguesa' and n ~ 'gênero|tipolog|tipos textuais|tipos e' then 'Tipos e gêneros textuais'
    when d='lingua-portuguesa' and n ~ 'signific|semântic|sinôn|denota|figura|sentido próprio|variação' then 'Semântica e vocabulário'
    when d='lingua-portuguesa' and n ~ 'classes de palavras|verbo|formação de palavras|que” e|que\" e' then 'Morfologia'
    when d='lingua-portuguesa' and n ~ 'sintax|oraç|morfossint|subordina|coordena|períod' then 'Sintaxe'
    when d='lingua-portuguesa' then 'Interpretação de texto'
    when d='informatica' and n ~ 'osint|evidência|investiga|crimes ciber|legislação aplicada|metadados' then 'Informática na investigação'
    when d='informatica' and n ~ 'segurança|criptogra|certifica|malware|vírus' then 'Segurança da informação'
    when d='informatica' and n ~ 'backup|armazenamento|nuvem' and n !~ 'internet' then 'Backup e nuvem'
    when d='informatica' and n ~ 'excel|planilha|calc|word|writer|powerpoint|apresenta|editor|office|edição|aplicativos de edição|teams|workspace' then 'Editores de texto e planilhas'
    when d='informatica' and n ~ 'windows|linux|sistema operacional|sistemas operacionais|arquivos|pastas|explorer|prompt' then 'Sistemas operacionais e arquivos'
    when d='informatica' and n ~ 'internet|intranet|navega|correio|e-mail|redes|tcp|busca' then 'Internet, redes e e-mail'
    when d='informatica' then 'Conceitos de computação'
    when d='direito-constitucional' and n ~ 'segurança pública|defesa do estado|forças armadas|militares dos estados|militares' then 'Segurança pública e defesa do Estado'
    when d='direito-constitucional' and n ~ 'direitos|garantias|nacionalidade|sociais' then 'Direitos e garantias fundamentais'
    when d='direito-constitucional' and n ~ 'administração pública|servidores' then 'Administração pública na CF'
    when d='direito-constitucional' and n ~ 'poder (executivo|legislativo|judiciário)|poderes|funções essenciais|ministério público|defensoria|tribunais' then 'Organização dos Poderes'
    when d='direito-constitucional' and n ~ 'organização|estado federal|competências|intervenção' then 'Organização do Estado'
    when d='direito-constitucional' and n ~ 'controle|ações constitucionais|súmula' then 'Controle de constitucionalidade'
    when d='direito-constitucional' and n ~ 'estatuto|maria da penha' then 'Outras leis'
    when d='direito-constitucional' then 'Teoria e princípios da Constituição'
    when d='direito-penal' and n ~ 'lei nº|lei de|abuso|ambientais|tortura|trânsito|hediondos|preconceito|estatuto|organizações|drogas|violência doméstica' then 'Leis penais especiais'
    when d='direito-penal' and n ~ 'crimes contra|praticados por funcionário' then 'Crimes em espécie (Parte Especial)'
    when d='direito-penal' and n ~ 'prescrição|ação penal|\mpenas?\M' then 'Penas e extinção da punibilidade'
    when d='direito-penal' and n ~ 'princípio|fontes|lei penal|territorial|tempo e lugar|disposições constitucionais' then 'Princípios e aplicação da lei penal'
    when d='direito-penal' then 'Teoria do crime'
    when d='direito-processual-penal' and n ~ 'inquérito|investigação' then 'Inquérito e investigação'
    when d='direito-processual-penal' and n ~ 'prisão|custódia|liberdade' and n !~ 'cadeia' then 'Prisões e medidas cautelares'
    when d='direito-processual-penal' and n ~ 'prova|intercepta' then 'Provas'
    when d='direito-processual-penal' and n ~ 'ação penal|não persecução|juizados|9.099' then 'Ação penal e juizados'
    when d='direito-processual-penal' and n ~ 'recurso|revisão|citações|competência' then 'Processo, competência e recursos'
    when d='direito-processual-penal' then 'Princípios e aplicação da lei processual'
    when d='direito-administrativo' and n ~ 'agente|servidor|cargo' then 'Agentes públicos'
    when d='direito-administrativo' and n ~ 'improbidade' then 'Improbidade administrativa'
    when d='direito-administrativo' and n ~ 'controle|responsabilidade' then 'Controle e responsabilidade do Estado'
    when d='direito-administrativo' and n ~ 'ato' then 'Atos administrativos'
    when d='direito-administrativo' and n ~ 'poder' then 'Poderes administrativos'
    when d='direito-administrativo' and n ~ 'licita|contrato|concessão|serviços públicos' then 'Licitações, contratos e serviços públicos'
    when d='direito-administrativo' and n ~ 'direta|organiza|terceiro setor' then 'Organização administrativa'
    when d='direito-administrativo' and n ~ 'processo|acesso à informação' then 'Processo administrativo'
    when d='direito-administrativo' and n ~ 'bens|desapropria' then 'Bens públicos e intervenção na propriedade'
    when d='direito-administrativo' then 'Princípios e regime jurídico'
    when d='legislacao-especial' and n ~ 'execução penal|7.210|11.671' then 'Execução penal'
    when d='legislacao-especial' and n ~ 'drogas' then 'Lei de Drogas'
    when d='legislacao-especial' and n ~ 'maria da penha|11.340|violência doméstica' then 'Lei Maria da Penha'
    when d='legislacao-especial' and n ~ 'abuso' then 'Abuso de autoridade'
    when d='legislacao-especial' and n ~ 'desarmamento' then 'Estatuto do Desarmamento'
    when d='legislacao-especial' and n ~ 'hediondo|tortura' then 'Crimes hediondos e tortura'
    when d='legislacao-especial' and n ~ 'organiza|lavagem|intercepta|anticrime|12.830|orgânica' then 'Crime organizado e investigação'
    when d='legislacao-especial' and n ~ 'criança|juventude|idosa|10.741|8.069|eca' then 'ECA e estatutos'
    when d='legislacao-especial' then 'Outras leis penais'
    when d='legislacao-estadual' and n ~ 'constituição do estado' then 'Constituição Estadual'
    when d='legislacao-estadual' and c like 'pcpe%' and n ~ '6.123|servidor' then 'Estatuto do Servidor'
    when d='legislacao-estadual' and n ~ '6.425|lc 129|137/2008|14.751|lei complementar' then 'Lei orgânica e estatuto da polícia'
    when d='legislacao-estadual' and n ~ '5.406|disciplin|penalidade|violação|valor militar' then 'Regime disciplinar'
    when d='legislacao-estadual' then 'Estatuto dos militares'
    when d='estatistica' and n ~ 'probabilidade|axioma' then 'Probabilidade'
    when d='estatistica' and n ~ 'amostra' then 'Amostragem'
    when d='estatistica' and n ~ 'correlação' then 'Correlação e regressão'
    when d='estatistica' and n ~ 'medidas|descritiva|conceitos fundamentais' then 'Estatística descritiva'
    when d='estatistica' then 'Análise de dados e inteligência'
    when d='direitos-humanos' and n ~ 'vulner|deficiência|idosa|lgbt|indígena|minoria|afirmativ|mulher' then 'Grupos vulneráveis'
    when d='direitos-humanos' and n ~ 'convenção|declaração|sistema|tratado|caso|incorporação' then 'Tratados e sistemas de proteção'
    when d='direitos-humanos' and n ~ 'segurança pública|policial|conduta|letalidade' then 'Direitos humanos e atividade policial'
    when d='direitos-humanos' then 'Teoria geral e história'
    when d='contabilidade-geral' and n ~ 'demonstra|balanço|balancete|resultado' then 'Demonstrações contábeis'
    when d='contabilidade-geral' and n ~ 'escritura|contabiliza|conta|atos e fatos' then 'Escrituração e contas'
    when d='contabilidade-geral' and n ~ 'financeir|bancário' then 'Operações financeiras'
    when d='contabilidade-geral' then 'Conceitos e patrimônio'
    when d='arquivologia' and n ~ 'protocolo|recebimento' then 'Protocolo'
    when d='arquivologia' and n ~ 'preserva|acondiciona|microfilm' then 'Preservação e conservação'
    when d='arquivologia' and n ~ 'digita|informatizad|metadados|requisitos' then 'Documentos digitais'
    when d='arquivologia' and n ~ 'gestão|avaliação|ciclo|arquivamento|tipolog|funções|legislação|acesso|sistemas' then 'Gestão de documentos'
    when d='arquivologia' then 'Conceitos e princípios'
    when d='direito-penal-militar' and n ~ 'crimes contra|motim|crimes militares|propriamente' then 'Crimes militares em espécie'
    when d='direito-penal-militar' and n ~ '\mpenas?\M|ação penal|suspensão' then 'Penas e ação penal'
    when d='direito-penal-militar' then 'Aplicação da lei penal militar'
    when d='igualdade-racial-genero' and n ~ 'maria da penha' then 'Gênero e violência contra a mulher'
    when d='igualdade-racial-genero' and n ~ 'constituição' then 'Igualdade na Constituição'
    when d='igualdade-racial-genero' then 'Igualdade racial e crimes de preconceito'
    else null end
  from (select lower(nome) as n) x
$$;
revoke all on function privado.subtopico_padrao(text, text, text) from public, anon, authenticated;

-- Assunto novo (importar_simulado) ganha o subtópico pela regra.
create or replace function privado.assunto_subtopico()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_nome text;
begin
  if new.subtopico_id is null then
    v_nome := privado.subtopico_padrao(new.concurso_id, new.disciplina_id, new.nome);
    if v_nome is not null then
      insert into public.subtopicos (disciplina_id, nome) values (new.disciplina_id, v_nome)
      on conflict (disciplina_id, nome) do nothing;
      select s.id into new.subtopico_id from public.subtopicos s
      where s.disciplina_id = new.disciplina_id and s.nome = v_nome;
    end if;
  end if;
  return new;
end $$;
revoke all on function privado.assunto_subtopico() from public, anon, authenticated;

drop trigger if exists assuntos_subtopico on public.assuntos;
create trigger assuntos_subtopico before insert on public.assuntos
  for each row execute function privado.assunto_subtopico();

-- Carga inicial: cria os subtópicos (ordem = mais questões primeiro) e liga os assuntos que já existem.
with cls as (
  select a.id, a.disciplina_id, privado.subtopico_padrao(a.concurso_id, a.disciplina_id, a.nome) as sub
  from public.assuntos a
), cont as (
  select c.disciplina_id, c.sub, count(q.id) as n
  from cls c left join public.questoes q on q.assunto_id = c.id
  where c.sub is not null group by 1, 2
)
insert into public.subtopicos (disciplina_id, nome, ordem)
select disciplina_id, sub, row_number() over (partition by disciplina_id order by n desc, sub)
from cont
on conflict (disciplina_id, nome) do nothing;

update public.assuntos a set subtopico_id = s.id
from public.subtopicos s
where a.subtopico_id is null
  and s.disciplina_id = a.disciplina_id
  and s.nome = privado.subtopico_padrao(a.concurso_id, a.disciplina_id, a.nome);
