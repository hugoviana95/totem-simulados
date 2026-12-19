import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseConfigurado } from "./supabase/config";
import { criarClienteServidor } from "./supabase/servidor";

export type Papel = "aluno" | "admin";

export type Usuario = {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
};

/**
 * Usuário logado ou null. O token é conferido pela assinatura (getClaims) e o
 * resultado vale para a requisição inteira (cache do React): cabeçalho e página
 * não repetem as idas ao Supabase.
 */
export const getUsuario = cache(async (): Promise<Usuario | null> => {
  await cookies(); // sempre por requisição, mesmo sem Supabase configurado
  if (!supabaseConfigurado) return null;
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: perfil } = await supabase
    .from("perfis")
    .select("nome, papel")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    id: claims.sub,
    email: claims.email ?? "",
    nome: perfil?.nome || (claims.user_metadata?.nome as string | undefined) || "",
    papel: perfil?.papel === "admin" ? "admin" : "aluno",
  };
});

/** Exige login; sem sessão, manda para /entrar. */
export async function exigirUsuario(voltarPara = "/painel"): Promise<Usuario> {
  const usuario = await getUsuario();
  if (!usuario) redirect(`/entrar?proximo=${encodeURIComponent(voltarPara)}`);
  return usuario;
}

/** Exige papel de administrador; aluno logado volta para o painel. */
export async function exigirAdmin(): Promise<Usuario> {
  const usuario = await exigirUsuario("/admin");
  if (usuario.papel !== "admin") redirect("/painel");
  return usuario;
}
