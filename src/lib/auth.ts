import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseConfigurado } from "./supabase/config";
import { criarClienteServidor } from "./supabase/servidor";

export type Papel = "aluno" | "admin";

export type Usuario = {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
};

/** Usuário logado (validado no servidor do Supabase) ou null. */
export async function getUsuario(): Promise<Usuario | null> {
  await cookies(); // sempre por requisição, mesmo sem Supabase configurado
  if (!supabaseConfigurado) return null;
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const { data: perfil } = await supabase
    .from("perfis")
    .select("nome, papel")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email ?? "",
    nome: perfil?.nome || (user.user_metadata?.nome as string | undefined) || "",
    papel: perfil?.papel === "admin" ? "admin" : "aluno",
  };
}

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
