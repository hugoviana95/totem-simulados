import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { SUPABASE_CHAVE_PUBLICA, SUPABASE_URL } from "./config";

/**
 * Cliente do Supabase para Server Components, Server Actions e Route Handlers.
 * Crie um por requisição: ele lê e grava a sessão nos cookies do usuário.
 */
export async function criarClienteServidor() {
  const cookieStore = await cookies();
  // O cliente do Supabase lê o relógio (validade da sessão). io() deixa isso para a hora da requisição.
  await io();
  return createServerClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesParaGravar) {
        try {
          cookiesParaGravar.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Chamado de um Server Component (só leitura): o proxy renova a sessão.
        }
      },
    },
  });
}
