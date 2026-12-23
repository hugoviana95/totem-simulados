"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type EstadoConta = { ok?: string; erro?: string } | undefined;

/** Nome, WhatsApp e avisos. Grava só as colunas que o aluno pode alterar (grants em perfis). */
export async function salvarDados(_: EstadoConta, form: FormData): Promise<EstadoConta> {
  const usuario = await exigirUsuario("/conta");
  const nome = String(form.get("nome") ?? "").trim().slice(0, 80);
  const whatsapp = String(form.get("whatsapp") ?? "").replace(/[^\d+()\s-]/g, "").trim().slice(0, 20);
  const avisos = form.get("avisos") === "on";
  if (nome.length < 2) return { erro: "Escreva seu nome." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("perfis")
    .update({ nome, whatsapp: whatsapp || null, aceita_avisos: avisos })
    .eq("id", usuario.id);
  if (error) return { erro: "Não deu para salvar agora. Tente de novo em instantes." };
  revalidatePath("/", "layout");
  return { ok: "Dados salvos." };
}

/** Troca de e-mail: o Supabase manda um link de confirmação para o endereço novo. */
export async function trocarEmail(_: EstadoConta, form: FormData): Promise<EstadoConta> {
  const usuario = await exigirUsuario("/conta");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { erro: "Confira o e-mail digitado." };
  if (email === usuario.email.toLowerCase()) return { erro: "Esse já é o seu e-mail." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.updateUser({ email });
  if (error) {
    return {
      erro: error.message.toLowerCase().includes("already")
        ? "Já existe uma conta com esse e-mail."
        : "Não deu para trocar agora. Tente de novo em instantes.",
    };
  }
  return { ok: `Enviamos um link de confirmação para ${email}. A troca só vale depois que você clicar nele.` };
}

/** Senha nova (também serve para quem entrou com o Google e quer ter senha). */
export async function trocarSenha(_: EstadoConta, form: FormData): Promise<EstadoConta> {
  await exigirUsuario("/conta");
  const senha = String(form.get("senha") ?? "");
  const confirmar = String(form.get("confirmar") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (senha !== confirmar) return { erro: "As duas senhas não são iguais." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    const msg = error.message.toLowerCase();
    return {
      erro: msg.includes("different")
        ? "Escolha uma senha diferente da atual."
        : msg.includes("reauth")
          ? "Por segurança, saia e entre de novo antes de trocar a senha."
          : "Não deu para trocar agora. Tente de novo em instantes.",
    };
  }
  return { ok: "Senha alterada." };
}

/**
 * Exclui a conta. Apaga o usuário no Supabase Auth: o perfil, as tentativas, as respostas e os acessos
 * somem em cascata; os pedidos ficam (usuario_id vira nulo), porque o registro da venda é obrigação fiscal.
 */
export async function excluirConta(_: EstadoConta, form: FormData): Promise<EstadoConta> {
  const usuario = await exigirUsuario("/conta");
  if (String(form.get("confirmacao") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    return { erro: "Digite EXCLUIR para confirmar." };
  }
  const admin = criarClienteAdmin();
  if (!admin) return { erro: "Não deu para excluir agora. Tente de novo em instantes." };

  // Pix ainda não pago não deve liberar nada depois.
  await admin.from("pedidos").update({ status: "cancelado" }).eq("usuario_id", usuario.id).eq("status", "pendente");
  const { error } = await admin.auth.admin.deleteUser(usuario.id);
  if (error) return { erro: "Não deu para excluir agora. Tente de novo em instantes." };

  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/?conta=excluida");
}
