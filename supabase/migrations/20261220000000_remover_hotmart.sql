-- Hugo desistiu da Hotmart (pagamento agora é Pix do Mercado Pago). Apaga o que a
-- Hotmart criou (20261219000006 e 20261219000007). compras_hotmart estava vazia.
drop trigger if exists perfis_liberar_compras on public.perfis;
drop function if exists public.liberar_compras_pendentes();
drop function if exists public.hotmart_processar(jsonb);
drop table if exists public.compras_hotmart;
drop table if exists public.configuracoes;
alter table public.simulados drop column if exists hotmart_produto_id, drop column if exists hotmart_checkout;
