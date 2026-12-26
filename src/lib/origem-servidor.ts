import "server-only";
import { cookies } from "next/headers";
import { COOKIE_ORIGEM, lerOrigem } from "./origem";
import { criarClienteAdmin } from "./supabase/admin";

/**
 * Grava de onde veio a conta nova (tabela origens_conta), a partir do cookie da 1ª visita.
 * Chamada só logo depois de criar a conta. Nunca derruba o cadastro: falhou, segue sem origem.
 */
export async function registrarOrigem(usuarioId: string, bruto?: string) {
  try {
    const o = lerOrigem(bruto ?? (await cookies()).get(COOKIE_ORIGEM)?.value);
    const db = criarClienteAdmin();
    if (!db) return;
    const em = o?.em && !Number.isNaN(Date.parse(o.em)) ? o.em : null;
    await db.from("origens_conta").upsert(
      {
        usuario_id: usuarioId,
        utm_source: o?.utm_source ?? null,
        utm_medium: o?.utm_medium ?? null,
        utm_campaign: o?.utm_campaign ?? null,
        utm_content: o?.utm_content ?? null,
        utm_term: o?.utm_term ?? null,
        gclid: o?.gclid ?? null,
        fbclid: o?.fbclid ?? null,
        pagina_entrada: o?.pagina ?? null,
        referencia: o?.ref ?? null,
        primeira_visita: em,
      },
      { onConflict: "usuario_id", ignoreDuplicates: true },
    );
  } catch {}
}
