-- Decisão do Hugo (19/12): os simulados grátis da PC PE passam a ser pagos (o grátis agora é o de exemplo).
-- Quem já liberou continua com acesso (tabela acessos não muda).
update public.simulados set gratis = false
where id in ('pcpe-2026-agente-1', 'pcpe-2026-escrivao-1');
