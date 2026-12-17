#!/usr/bin/env node
/**
 * Importa (ou atualiza) um simulado no formato totem-simulado@2 no Supabase.
 *
 *   npm run importar-simulado -- src/data/simulados/pcpe-2026-agente-1.json [--publicar]
 *
 * Precisa no .env.local: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY.
 * Usa a função public.importar_simulado do banco, que só a chave secreta pode chamar.
 * Atualiza pelo id estável de cada questão; não apaga nada.
 */
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const arquivo = args.find((a) => !a.startsWith("--"));
const publicar = args.includes("--publicar");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chaveSecreta = process.env.SUPABASE_SECRET_KEY;

if (!arquivo) {
  console.error("Uso: npm run importar-simulado -- caminho/do/simulado.json [--publicar]");
  process.exit(1);
}
if (!url || !chaveSecreta) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e/ou SUPABASE_SECRET_KEY no .env.local.");
  process.exit(1);
}

const json = JSON.parse(await readFile(arquivo, "utf8"));
const supabase = createClient(url, chaveSecreta, { auth: { autoRefreshToken: false, persistSession: false } });
const { data, error } = await supabase.rpc("importar_simulado", { p_arquivo: json, p_publicar: publicar });
if (error) throw error;
console.log(`✔ ${data} importado (${json.questoes.length} questões)${publicar ? " e publicado" : ""}.`);
