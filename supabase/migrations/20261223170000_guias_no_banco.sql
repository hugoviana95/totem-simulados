-- Dados dos guias (/concursos/<cargo>) e regra de aprovado/reprovado saem do código e vão para o banco.
-- Só aditiva. Valores copiados sem alteração de src/data/guias.ts e src/lib/aprovacao.ts.

alter table public.cargos
  add column if not exists salario text,
  add column if not exists escolaridade text,
  add column if not exists taxa_inscricao text,
  add column if not exists requisitos text[],
  add column if not exists vagas_detalhe text,
  add column if not exists regra_aprovacao jsonb;

comment on column public.cargos.salario is 'Salário inicial como está no edital (texto livre).';
comment on column public.cargos.vagas_detalhe is 'Divisão das vagas (ampla, cotas), quando o edital detalha. O total fica em vagas.';
comment on column public.cargos.regra_aprovacao is 'Regra da etiqueta Aprovado/Reprovado: {criterio, minTotal, pesos?, minProva?, semZerar?, minAcertosProva?}.';

create table if not exists public.guias (
  cargo_id text primary key references public.cargos (id) on delete cascade,
  resumo text not null,
  etapas text[],
  edital_nome text not null,
  edital_data text not null,
  edital_url text,
  edital_pdf text,
  atualizado_em timestamptz not null default now()
);
alter table public.guias enable row level security;
create policy "guias leitura publica" on public.guias for select to anon, authenticated using (true);
grant select on public.guias to anon, authenticated;

update public.cargos set salario = 'R$ 6.342,07', escolaridade = 'Nível superior em qualquer área', taxa_inscricao = 'R$ 105,00', requisitos = array['Diploma de curso superior reconhecido pelo MEC', 'CNH categoria AB', 'Ter 18 anos na posse']::text[], vagas_detalhe = null where id = 'pc-ac-2026-investigador';
insert into public.guias (cargo_id, resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf) values ('pc-ac-2026-investigador', 'Concurso da Polícia Civil do Acre para Oficial Investigador de Polícia, organizado pelo IDECAN. O mesmo edital tem 139 vagas para seis cargos, e as vagas de Investigador são distribuídas por município.', array['Provas objetiva (100 questões) e discursiva em 28/02/2027 (data retificada)', 'Prova de títulos', 'Prova de aptidão física', 'Exame psicotécnico', 'Exame médico e toxicológico', 'Investigação criminal e social']::text[], 'Edital nº 001 SEAD/PCAC (IDECAN)', '05/11/2026', null, '/editais/pc-ac-2026.pdf') on conflict (cargo_id) do nothing;

update public.cargos set salario = 'R$ 4.604,13 como Cadete; R$ 10.389,61 como Aspirante; R$ 11.544,00 como 2º Tenente', escolaridade = 'Bacharel em Direito', taxa_inscricao = 'R$ 173,89', requisitos = array['Bacharel em Direito', 'Ter de 18 a 32 anos', 'Altura mínima de 1,60 m (homens) e 1,55 m (mulheres)', 'Nacionalidade brasileira ou portuguesa']::text[], vagas_detalhe = '70 ampla, 20 negros e indígenas, 10 hipossuficientes' where id = 'pmerj-cfo-2027-oficial-cfo';
insert into public.guias (cargo_id, resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf) values ('pmerj-cfo-2027-oficial-cfo', 'Concurso da Polícia Militar do Rio de Janeiro para o Curso de Formação de Oficiais (CFO), organizado pela Fundação Cesgranrio. Quem passa entra como Cadete PM e sai do curso como Aspirante a Oficial.', array['Prova objetiva (80 questões, mínimo de 60% e sem zerar matéria) em 20/02/2027', 'Prova discursiva', 'Verificação de requisitos (FIC)', 'Exame de saúde', 'Exame de requisitos físicos', 'Avaliação psicológica', 'Exame social e toxicológico', 'Avaliação documental']::text[], 'Edital de Abertura nº 001/2026 – CFO/PMERJ (Fundação Cesgranrio)', '16/12/2026', 'https://www.cesgranrio.org.br', '/editais/pmerj-cfo-2027.pdf') on conflict (cargo_id) do nothing;

update public.cargos set salario = 'R$ 5.667,92', escolaridade = 'Nível superior em qualquer área', taxa_inscricao = 'R$ 250,00', requisitos = array['Diploma de curso superior reconhecido pelo MEC', 'CNH categoria B ou superior', 'Ter 18 anos completos na posse', 'Nacionalidade brasileira ou portuguesa']::text[], vagas_detalhe = null where id = 'pcpe-2026-agente-de-policia';
insert into public.guias (cargo_id, resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf) values ('pcpe-2026-agente-de-policia', 'Concurso da Polícia Civil de Pernambuco para Agente de Polícia, organizado pelo Cebraspe. O mesmo edital tem 1.315 vagas para Agente, Escrivão e Delegado.', array['Provas objetivas e discursiva em 07/03/2027, à tarde', 'Exames médicos', 'Prova de capacidade física', 'Avaliação psicológica', 'Investigação social', 'Curso de formação profissional']::text[], 'Edital nº 1 – PC PE 2026 (Portaria Conjunta SAD/SDS nº 306, Cebraspe)', '02/10/2026', 'https://cdn.cebraspe.org.br/concursos/PC_PE_26/arquivos/19E649EFD47D414D072E0EBB585FDBE3E315F1A3D8F6C94626FB29E70ECB66FB.pdf', '/editais/pc-pe-2026.pdf') on conflict (cargo_id) do nothing;

update public.cargos set salario = 'R$ 5.667,92', escolaridade = 'Nível superior em qualquer área', taxa_inscricao = 'R$ 250,00', requisitos = array['Diploma de curso superior reconhecido pelo MEC', 'CNH categoria B ou superior', 'Ter 18 anos completos na posse', 'Nacionalidade brasileira ou portuguesa']::text[], vagas_detalhe = null where id = 'pcpe-2026-escrivao-de-policia';
insert into public.guias (cargo_id, resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf) values ('pcpe-2026-escrivao-de-policia', 'Concurso da Polícia Civil de Pernambuco para Escrivão de Polícia, organizado pelo Cebraspe. O mesmo edital tem 1.315 vagas para Agente, Escrivão e Delegado.', array['Provas objetivas e discursiva em 07/03/2027, pela manhã', 'Exames médicos', 'Prova de capacidade física', 'Prova prática de digitação', 'Avaliação psicológica', 'Investigação social', 'Curso de formação profissional']::text[], 'Edital nº 1 – PC PE 2026 (Portaria Conjunta SAD/SDS nº 306, Cebraspe)', '02/10/2026', 'https://cdn.cebraspe.org.br/concursos/PC_PE_26/arquivos/19E649EFD47D414D072E0EBB585FDBE3E315F1A3D8F6C94626FB29E70ECB66FB.pdf', '/editais/pc-pe-2026.pdf') on conflict (cargo_id) do nothing;

update public.cargos set salario = 'R$ 5.482,51 (remuneração inicial)', escolaridade = 'Ensino médio completo', taxa_inscricao = 'R$ 110,00', requisitos = array['Ser brasileiro', 'Ter de 17 a 30 anos', 'Altura mínima de 1,60 m (homens) e 1,55 m (mulheres)', 'Ensino médio completo']::text[], vagas_detalhe = null where id = 'pm-sp-2027-aluno-soldado';
insert into public.guias (cargo_id, resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf) values ('pm-sp-2027-aluno-soldado', 'Concurso da Polícia Militar do Estado de São Paulo para Aluno-Soldado PM, organizado pela Vunesp. O Corpo de Bombeiros de SP faz parte da PM, então o mesmo concurso vale para quem quer ser bombeiro.', array['Prova objetiva (60 questões) e redação', 'Exames de aptidão física', 'Exames de saúde', 'Exames psicológicos', 'Análise de documentos e investigação social']::text[], 'Edital DP-4/321/26 – Aluno-Soldado PM (Vunesp)', 'novembro de 2026', 'https://dhg1h5j42swfq.cloudfront.net/2026/11/05092636/edital-pm-sp-soldado-2026.pdf', '/editais/pm-sp-2026.pdf') on conflict (cargo_id) do nothing;

update public.cargos set salario = 'R$ 5.667,92 (vencimento-base mais gratificação de risco)', escolaridade = 'Nível superior em qualquer área', taxa_inscricao = 'R$ 250,00', requisitos = array['Diploma de curso superior reconhecido pelo MEC', 'CNH categoria B ou superior', 'Nacionalidade brasileira ou portuguesa']::text[], vagas_detalhe = null where id = 'ppen-pe-2026-policial-penal';
insert into public.guias (cargo_id, resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf) values ('ppen-pe-2026-policial-penal', 'Concurso da Secretaria de Administração Penitenciária e Ressocialização de Pernambuco (SEAP) para Policial Penal, organizado pelo Cebraspe.', array['Provas objetivas e discursiva (Cebraspe)', 'Exames médicos', 'Exame de aptidão física', 'Avaliação psicológica', 'Investigação social', 'Curso de formação profissional']::text[], 'Edital do concurso de Policial Penal de PE (Portaria Conjunta SAD/SEAP nº 320, Cebraspe)', '03/11/2026', null, '/editais/policia-penal-pe-2026.pdf') on conflict (cargo_id) do nothing;

update public.cargos set salario = 'R$ 5.617,92 (soldo inicial)', escolaridade = 'Ensino médio completo', taxa_inscricao = 'R$ 180,00', requisitos = array['Ter de 18 a 30 anos', 'Altura mínima de 1,65 m (homens) e 1,60 m (mulheres)', 'Ensino médio completo']::text[], vagas_detalhe = null where id = 'cbmpe-2026-soldado';
insert into public.guias (cargo_id, resumo, etapas, edital_nome, edital_data, edital_url, edital_pdf) values ('cbmpe-2026-soldado', 'Concurso do Corpo de Bombeiros Militar de Pernambuco para Soldado, organizado pelo Instituto AOCP. O edital é o mesmo da PM PE, mas a prova dos bombeiros é outra, em data própria.', array['Prova objetiva (60 questões, mínimo de 30% por bloco) e redação', 'Exames médicos', 'Exame de aptidão física', 'Avaliação psicológica', 'Investigação social', 'Curso de formação profissional']::text[], 'Edital do concurso PM PE e CBM PE 2026 (Instituto AOCP)', '29/09/2026', null, '/editais/pm-cbm-pe-2026.pdf') on conflict (cargo_id) do nothing;

update public.cargos set regra_aprovacao = '{"criterio":"nota de corte 2023: 42 de 60","minTotal":0.7}'::jsonb where id = 'pcpe-2026-agente-de-policia';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do edital: 30 de 60","minTotal":0.5}'::jsonb where id = 'pcpe-2026-escrivao-de-policia';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do edital: 80 de 160 pontos, sem zerar matéria","pesos":{"P3":2},"minTotal":0.5,"semZerar":["P1","P2"],"minAcertosProva":{"P3":1}}'::jsonb where id = 'pc-ac-2026-investigador';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do edital: 50%","minTotal":0.5}'::jsonb where id = 'pm-sp-2027-aluno-soldado';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do edital: 50%","minTotal":0.5}'::jsonb where id = 'ppen-pe-2026-policial-penal';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do edital: 60%, sem zerar matéria","minTotal":0.6,"semZerar":true}'::jsonb where id = 'pmerj-cfo-2027-oficial-cfo';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do edital: 30% no total e em cada prova, sem zerar matéria","minTotal":0.3,"minProva":0.3,"semZerar":true}'::jsonb where id = 'cbmpe-2026-soldado';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do último edital (2019): 60 de 100 pontos","pesos":{"P1":0.8,"P2":2},"minTotal":0.6}'::jsonb where id = 'pmba-pre-soldado';
update public.cargos set regra_aprovacao = '{"criterio":"mínimo do último edital (2025): 40% no total e 30% em cada prova","minTotal":0.4,"minProva":0.3}'::jsonb where id = 'pmpr-pre-soldado';
