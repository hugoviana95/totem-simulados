#!/usr/bin/env node
/**
 * Cria (ou promove) um usuário administrador no Supabase.
 *
 *   npm run criar-admin -- voce@email.com "Seu Nome"
 *
 * Precisa no .env.local: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY
 * (Project Settings > API Keys > Secret key). A chave secreta nunca vai para o navegador.
 *
 * Se a conta não existir, ela é criada já confirmada, com uma senha aleatória
 * mostrada uma única vez aqui no terminal. Se já existir, só vira admin
 * (a senha continua a mesma). Troque a senha depois em "Esqueci minha senha".
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, ...resto] = process.argv.slice(2);
const nome = resto.join(" ").trim() || "Administrador";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chaveSecreta = process.env.SUPABASE_SECRET_KEY;

if (!email || !email.includes("@")) {
  console.error('Uso: npm run criar-admin -- voce@email.com "Seu Nome"');
  process.exit(1);
}
if (!url || !chaveSecreta) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e/ou SUPABASE_SECRET_KEY no .env.local.");
  process.exit(1);
}

const supabase = createClient(url, chaveSecreta, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function acharUsuario(email) {
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u) return u;
    if (data.users.length < 1000) return null;
  }
}

let usuario = await acharUsuario(email);
let senha = null;

if (!usuario) {
  senha = randomBytes(12).toString("base64url");
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome },
  });
  if (error) throw error;
  usuario = data.user;
}

const { error } = await supabase
  .from("perfis")
  .upsert({ id: usuario.id, email: usuario.email, nome, papel: "admin" }, { onConflict: "id" });
if (error) throw error;

console.log(`\n✔ ${email} agora é administrador.`);
if (senha) {
  console.log(`\n  Senha provisória: ${senha}`);
  console.log("  Ela não fica salva em lugar nenhum: anote agora e troque depois em “Esqueci minha senha”.\n");
} else {
  console.log("  A conta já existia; a senha não mudou.\n");
}
