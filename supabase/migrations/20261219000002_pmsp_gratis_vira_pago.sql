-- Decisão do Hugo (19/12): o simulado da PM SP também passa a ser pago (o único grátis é o de exemplo).
update public.simulados set gratis = false where id = 'pm-sp-2027-aluno-soldado-1';
