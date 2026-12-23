// Testa a contagem de dias no horário de Brasília. Rodar: npx tsx scripts/testar-datas.ts
import { diasAte, hojeBrasilia, diaMesBrasilia } from "../src/lib/datas";

const casos: [string, string, string, number][] = [
  // [descrição, instante (UTC), data da prova, dias esperados]
  ["22/12 20h59 Brasília", "2026-12-22T23:59:00Z", "28/02/2027", 68],
  ["22/12 21h00 Brasília", "2026-12-23T00:00:00Z", "28/02/2027", 68],
  ["22/12 23h59 Brasília", "2026-12-23T02:59:00Z", "28/02/2027", 68],
  ["23/12 00h00 Brasília", "2026-12-23T03:00:00Z", "28/02/2027", 67],
  ["27/02 23h59 Brasília", "2027-02-28T02:59:00Z", "28/02/2027", 1],
  ["28/02 00h00 Brasília (dia da prova)", "2027-02-28T03:00:00Z", "28/02/2027", 0],
  ["28/02 21h30 Brasília (dia da prova)", "2027-03-01T00:30:00Z", "28/02/2027", 0],
  ["01/03 00h00 Brasília (passou)", "2027-03-01T03:00:00Z", "28/02/2027", -1],
];
let falhas = 0;
for (const [nome, instante, prova, esperado] of casos) {
  const r = diasAte(prova, Date.parse(instante));
  const ok = r === esperado;
  if (!ok) falhas++;
  console.log(`${ok ? "ok  " : "FALHA"} ${nome}: ${r} (esperado ${esperado})`);
}
const h = [hojeBrasilia(Date.parse("2026-12-23T00:00:00Z")), hojeBrasilia(Date.parse("2026-12-23T03:00:00Z"))];
if (h[0] !== "2026-12-22" || h[1] !== "2026-12-23") { falhas++; console.log("FALHA hojeBrasilia", h); }
if (diaMesBrasilia("2026-12-23T01:00:00Z") !== "22/12") { falhas++; console.log("FALHA diaMesBrasilia"); }
console.log(falhas ? `${falhas} falha(s)` : "todos os testes passaram");
process.exit(falhas ? 1 : 0);
