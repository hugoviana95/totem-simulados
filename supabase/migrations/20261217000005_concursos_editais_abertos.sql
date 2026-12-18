-- Concursos policiais com inscrições abertas em 17/12/2026 (levantamento de 16/12/2026,
-- a partir de portais de notícias de concursos; conferir datas no edital oficial).
-- Todos visíveis na página inicial; os sem simulado aparecem como "Simulado em breve".
-- Fora: PM PB CFO (seleção pela nota do Enem, sem prova).

alter table public.concursos add column inscricoes_ate date;

comment on column public.concursos.inscricoes_ate is 'Último dia de inscrição no edital.';

insert into public.bancas (id, nome) values
  ('idib', 'IDIB'),
  ('unifil', 'Instituto UniFil'),
  ('fadesp', 'Fadesp'),
  ('consulpam', 'Consulpam'),
  ('inepam', 'Inepam'),
  ('inep-brasil', 'INEP Brasil'),
  ('abcp', 'ABCP'),
  ('cesgranrio', 'Cesgranrio'),
  ('idecan', 'Idecan'),
  ('inqc', 'INQC'),
  ('igecs', 'IGECS'),
  ('igeduc', 'IGEDUC'),
  ('nao-informada', 'Banca não informada')
on conflict (id) do nothing;

insert into public.concursos
  (id, orgao, orgao_curto, cargo_id, cargo, banca_id, uf, ano, situacao, inscricoes_ate, data_prova, visivel) values
  ('gm-angra-dos-reis-2026', 'Guarda Civil Municipal de Angra dos Reis', 'GM Angra dos Reis', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'idib', 'RJ', 2026, 'aberto', '2026-12-21', null, true),
  ('gm-senges-2026', 'Guarda Civil Municipal de Sengés', 'GM Sengés', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'unifil', 'PR', 2026, 'aberto', '2026-12-21', '2027-01-17', true),
  ('gm-maraba-2026', 'Guarda Municipal de Marabá', 'GM Marabá', 'guarda-municipal', 'Guarda Municipal', 'fadesp', 'PA', 2026, 'aberto', '2026-12-28', '2027-01-24', true),
  ('gm-mucambo-2026', 'Guarda Municipal de Mucambo', 'GM Mucambo', 'guarda-municipal', 'Guarda Municipal', 'consulpam', 'CE', 2026, 'aberto', '2026-12-28', '2027-02-21', true),
  ('gm-pilar-do-sul-2026', 'Guarda Civil Municipal de Pilar do Sul', 'GM Pilar do Sul', 'guarda-civil-municipal-feminina', 'Guarda Civil Municipal (feminina)', 'nao-informada', 'SP', 2026, 'aberto', '2026-12-28', null, true),
  ('gm-brotas-2026', 'Guarda Civil Municipal de Brotas', 'GM Brotas', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'inepam', 'SP', 2026, 'aberto', '2027-01-01', '2027-01-31', true),
  ('ppen-pe-2026', 'Polícia Penal de Pernambuco', 'Polícia Penal PE', 'policial-penal', 'Policial Penal', 'cebraspe', 'PE', 2026, 'aberto', '2027-01-04', '2027-03-21', true),
  ('gm-charqueada-2026', 'Guarda Civil Municipal de Charqueada', 'GM Charqueada', 'guarda-civil', 'Guarda Civil', 'inepam', 'SP', 2026, 'aberto', '2027-01-06', '2027-01-31', true),
  ('gm-costa-rica-2026', 'Guarda Civil Municipal de Costa Rica', 'GM Costa Rica', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'inep-brasil', 'MS', 2026, 'aberto', '2027-01-10', '2027-01-31', true),
  ('gm-sao-roque-2026', 'Guarda Civil Municipal de São Roque', 'GM São Roque', 'gcm-3-classe', 'GCM 3ª Classe', 'abcp', 'SP', 2026, 'aberto', '2027-01-11', null, true),
  ('pmerj-cfo-2027', 'Polícia Militar do Rio de Janeiro', 'PMERJ', 'oficial-cfo', 'Oficial (CFO)', 'cesgranrio', 'RJ', 2027, 'aberto', '2027-01-12', '2027-02-20', true),
  ('pc-ac-2026', 'Polícia Civil do Acre', 'PC AC', 'investigador', 'Investigador de Polícia', 'idecan', 'AC', 2026, 'aberto', '2027-01-14', '2027-02-28', true),
  ('gm-sapucaia-do-sul-2026', 'Guarda Municipal de Sapucaia do Sul', 'GM Sapucaia do Sul', 'guarda-municipal', 'Guarda Municipal', 'inqc', 'RS', 2026, 'aberto', '2027-01-17', '2027-02-28', true),
  ('gm-borborema-2026', 'Guarda Civil Municipal de Borborema', 'GM Borborema', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'abcp', 'SP', 2026, 'aberto', '2027-01-18', '2027-01-31', true),
  ('gm-monte-mor-2026', 'Guarda Civil Municipal de Monte Mor', 'GM Monte Mor', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'igecs', 'SP', 2026, 'aberto', '2027-01-25', '2027-02-21', true),
  ('gm-gloria-do-goita-2026', 'Guarda Municipal de Glória do Goitá', 'GM Glória do Goitá', 'guarda-municipal', 'Guarda Municipal', 'igeduc', 'PE', 2026, 'aberto', '2027-02-15', '2027-03-14', true),
  ('gm-leopoldina-2026', 'Guarda Civil Municipal de Leopoldina', 'GM Leopoldina', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'nao-informada', 'MG', 2026, 'aberto', '2027-02-23', null, true),
  ('gm-parnaiba-2026', 'Guarda Civil Municipal de Parnaíba', 'GM Parnaíba', 'guarda-civil-municipal', 'Guarda Civil Municipal', 'igeduc', 'PI', 2026, 'aberto', '2027-03-01', '2027-04-11', true)
on conflict (id) do nothing;

-- Já cadastrados: dados do edital.
update public.concursos set inscricoes_ate = '2026-12-16' where id = 'pcpe-2026'; -- provas em 07 e 14/03/2027 (dia por cargo a confirmar)
update public.concursos set cargo = 'Aluno-Soldado', cargo_id = 'aluno-soldado', situacao = 'aberto', inscricoes_ate = '2027-01-07', formato = null where id = 'pm-sp-2027';
update public.concursos set cargo = 'Guarda Municipal 3ª Classe', cargo_id = 'guarda-municipal-3-classe', inscricoes_ate = '2027-01-08', formato = '50 questões' where id = 'gm-campinas-2027';
