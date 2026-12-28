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
  /** Nível de verificação da sessão: "aal2" depois do código do aplicativo autenticador. */
  aal: string;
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
    aal: typeof claims.aal === "string" ? claims.aal : "aal1",
  };
});

/** Exige login; sem sessão, manda para /entrar. */
export async function exigirUsuario(voltarPara = "/painel"): Promise<Usuario> {
  const usuario = await getUsuario();
  if (!usuario) redirect(`/entrar?proximo=${encodeURIComponent(voltarPara)}`);
  return usuario;
}

/** Admin que já digitou o código do aplicativo autenticador nesta sessão (duas etapas). */
export function adminVerificado(usuario: Usuario | null): boolean {
  return usuario?.papel === "admin" && usuario.aal === "aal2";
}

/** Endereço da tela do código, voltando depois para `proximo`. */
export function enderecoVerificacao(proximo = "/admin") {
  return `/admin/verificar?proximo=${encodeURIComponent(proximo)}`;
}

/**
 * Exige papel de administrador com as duas etapas: aluno logado volta para o painel,
 * e admin sem o código nesta sessão vai para /admin/verificar.
 */
export async function exigirAdmin(voltarPara = "/admin"): Promise<Usuario> {
  const usuario = await exigirUsuario(voltarPara);
  if (usuario.papel !== "admin") redirect("/painel");
  if (usuario.aal !== "aal2") redirect(enderecoVerificacao(voltarPara));
  return usuario;
}
