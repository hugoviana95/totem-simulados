"use client";

import { Analytics } from "@vercel/analytics/next";

/** Contagem de visitas da Vercel (sem cookies). A área do admin fica fora da contagem. */
export function ContagemVisitas() {
  return <Analytics beforeSend={(e) => (new URL(e.url).pathname.startsWith("/admin") ? null : e)} />;
}
