-- Compra avisada à Meta pelo servidor (API de Conversões), só para quem aceitou os cookies.
-- rastreio: o que o navegador tinha na hora de gerar o Pix (cookies _fbp/_fbc da Meta, IP, navegador e página),
-- gravado só com o aceite de cookies. meta_compra_em: hora do envio (um envio por pedido).
alter table public.pedidos add column if not exists rastreio jsonb;
alter table public.pedidos add column if not exists meta_compra_em timestamptz;
comment on column public.pedidos.rastreio is 'Dados para a Meta juntar a compra ao anúncio: fbp, fbc, ip, ua, url. Só com o aceite de cookies; gravado no servidor ao gerar o Pix.';
comment on column public.pedidos.meta_compra_em is 'Quando a compra foi enviada à Meta pela API de Conversões (nulo = não enviada). Garante um envio por pedido.';
