"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import type { EstadoForm } from "../entrar/acoes";

export async function redefinirSenha(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const senha = String(form.get("senha") ?? "");
  const confirmar = String(form.get("confirmar") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (senha !== confirmar) return { erro: "As duas senhas não são iguais." };

  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { erro: "O link expirou. Peça um novo em “Esqueci minha senha”." };

  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    return {
      erro: error.message.toLowerCase().includes("different")
        ? "Escolha uma senha diferente da atual."
        : "Não deu certo agora. Tente de novo em instantes.",
    };
  }
  redirect("/painel");
}
