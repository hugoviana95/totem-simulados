import { buscar, indice, normalizar } from "../src/lib/busca-concurso";
import fs from "fs";
const os: [string,string,string,string|null,string][] = JSON.parse(fs.readFileSync("scripts/orgaos-teste.json","utf8"));
const EST: Record<string,string> = {AC:"acre",AL:"alagoas",AP:"amapa",AM:"amazonas",BA:"bahia",CE:"ceara",DF:"distrito federal",ES:"espirito santo",GO:"goias",MA:"maranhao",MT:"mato grosso",MS:"mato grosso do sul",MG:"minas gerais",PA:"para",PB:"paraiba",PR:"parana",PE:"pernambuco",PI:"piaui",RJ:"rio de janeiro",RN:"rio grande do norte",RS:"rio grande do sul",RO:"rondonia",RR:"roraima",SC:"santa catarina",SP:"sao paulo",SE:"sergipe",TO:"tocantins"};
const idx = os.map(([id,sigla,nome,uf]) => indice({orgaoCurto: sigla, orgao: nome, cargo:"", banca:"", uf: uf ?? "", orgaoId: id}));
let falhas=0, total=0;
os.forEach(([id,sigla,nome,uf,car])=>{
  const qs=[sigla, nome, nome.toLowerCase().replace(/ d[aeo]s? /g," ")];
  if(uf){ const pre = car==="pm"? (id.startsWith("bm")?"brigada militar":"pm") : car==="bombeiros"?"bombeiros":car==="pc"?"pc":car==="penal"?"policia penal":car;
    qs.push(`${pre} ${uf}`, `${pre} ${EST[uf]}`, `${EST[uf]} ${pre}`, `${pre}${uf}`.replace(/ /g,"").toLowerCase()); }
  // typo: drop a letter from the longest word
  const w=normalizar(nome).split(" ").sort((a,b)=>b.length-a.length)[0]; qs.push(normalizar(nome).replace(w, w.slice(0,2)+w.slice(3)));
  for(const q of qs){ total++; const hits=buscar(q,idx).map(j=>os[j][0]);
    const ok = hits.includes(id) && hits.every(h=>{const o=os.find(x=>x[0]===h)!; return h===id || o[3]!==uf || !uf ? (h===id || !uf? true:true) : true;}) && hits.filter(h=>os.find(x=>x[0]===h)![4]!==car && os.find(x=>x[0]===h)![3]===uf).length===0;
    if(!ok){falhas++; if(falhas<25) console.log("FALHA",JSON.stringify(q),"->",id,"achou",hits.slice(0,6).join(","));}}
});
console.log("total",total,"falhas",falhas);
