import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import { PIAO, VIEWBOX } from "@/components/logo";

/** Só o que pode ir para o papel: nada de gabarito, comentário ou justificativa. */
export type QuestaoPdf = {
  numero: number;
  prova?: string;
  materia: string;
  enunciado: string;
  alternativas: { letra: string; texto: string }[];
  textoBase?: { id: string; titulo: string; conteudo: string; fonte?: string };
};

export type DadosPdf = {
  orgao: string; // ex.: Polícia Civil do Acre
  orgaoCurto: string; // ex.: PC AC
  cargo?: string;
  banca: string;
  titulo: string; // ex.: Simulado 1
  duracaoMin: number;
  aluno: { nome: string; email: string };
  /** Nome de cada prova pelo código usado nas questões (ex.: P1 → Conhecimentos Básicos). */
  provas?: { codigo: string; nome: string }[];
  questoes: QuestaoPdf[];
};

// Visual definido pelo Marketing (interface/pdf-simulado): só preto e cinzas, sem preenchimentos (pouca tinta).
const PRETO = "#09090B";
const C1 = "#3f3f46";
const C2 = "#52525b";
const C3 = "#a1a1aa";
const mm = (n: number) => n * 2.8346;
const A4 = { w: mm(210), h: mm(297) };
const MX = mm(14);
const LARG = A4.w - 2 * MX;
const GAP = mm(8);
const COL_W = (LARG - GAP) / 2;
const CORPO = 9.5;
const TOPO = mm(14) + mm(8); // abaixo do cabeçalho
const BASE = A4.h - mm(16) - mm(4);

const fonte = (n: string) => readFileSync(path.join(process.cwd(), "src/assets/fonts", n));

function duracao(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

export function gerarPdfSimulado(d: DadosPdf): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    margin: 0,
    autoFirstPage: false,
    bufferPages: true,
    info: { Title: `${d.orgaoCurto} · ${d.titulo}`, Author: "Totem Simulados" },
  });
  doc.registerFont("r", fonte("inter-latin-400-normal.woff"));
  doc.registerFont("m", fonte("inter-latin-600-normal.woff"));
  doc.registerFont("b", fonte("inter-latin-700-normal.woff"));
  const partes: Buffer[] = [];
  doc.on("data", (c: Buffer) => partes.push(c));
  const fim = new Promise<Buffer>((ok) => doc.on("end", () => ok(Buffer.concat(partes))));

  const logo = (x: number, y: number, larg: number) => {
    const [vx, vy, vw] = VIEWBOX.split(" ").map(Number);
    doc.save().translate(x, y).scale(larg / vw).translate(-vx, -vy).path(PIAO).fill(PRETO, "even-odd").restore();
  };
  const linha = (x1: number, y1: number, x2: number, y2: number, esp: number, cor: string) =>
    doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(esp).stroke(cor);

  // Blocos da prova (ex.: Conhecimentos Básicos), na ordem em que aparecem.
  const blocos: { nome: string; total: number }[] = [];
  const nomeProva = (c?: string) => {
    const k = c?.trim() || "";
    return d.provas?.find((p) => p.codigo === k)?.nome || k;
  };
  for (const q of d.questoes) {
    const nome = nomeProva(q.prova);
    const b = blocos.find((x) => x.nome === nome);
    if (b) b.total++;
    else blocos.push({ nome, total: 1 });
  }

  // ---------- Capa ----------
  doc.addPage();
  const cx = mm(20);
  const cw = A4.w - 2 * cx;
  logo(cx, mm(22), mm(16));
  doc.font("b").fontSize(16).fillColor(PRETO).text("Totem Simulados", cx + mm(20), mm(22) + mm(6.5));
  let y = mm(22) + mm(18.5) + mm(28);
  doc.font("b").fontSize(30).fillColor(PRETO).text(d.orgao, cx, y, { width: cw, lineGap: -3 });
  const sub = [d.cargo, d.titulo, `estilo ${d.banca}`].filter(Boolean).join(" · ");
  doc.font("r").fontSize(16).fillColor(C1).text(sub, cx, doc.y + mm(3), { width: cw });
  y = doc.y + mm(14);
  const celulas: [string, string][] = [
    ["Questões", String(d.questoes.length)],
    ["Tempo sugerido", duracao(d.duracaoMin)],
    ...(blocos.length > 1 ? blocos.map((b) => [b.nome || "Questões", String(b.total)] as [string, string]) : []),
  ];
  // Todas as provas aparecem (a soma fecha o total); com muitas, os rótulos quebram em duas linhas.
  const cel = cw / celulas.length;
  linha(cx, y, cx + cw, y, mm(0.3), PRETO);
  celulas.forEach(([k, v], i) => {
    doc.font("r").fontSize(7.5).fillColor(C2).text(k.toUpperCase(), cx + i * cel, y + mm(4), { width: cel - mm(3), height: mm(7), ellipsis: true, lineGap: 0.5 });
    doc.font("b").fontSize(13).fillColor(PRETO).text(v, cx + i * cel, y + mm(11.5), { lineBreak: false });
  });
  y += mm(22);
  linha(cx, y, cx + cw, y, mm(0.3), PRETO);
  y += mm(12);
  for (const [rot, w] of [["Nome", cw], ["Data de realização", cw * 0.35]] as const) {
    doc.font("r").fontSize(9).fillColor(PRETO).text(rot, cx, y);
    linha(cx, y + mm(13), cx + w, y + mm(13), mm(0.3), PRETO);
    y += mm(17);
  }
  y += mm(4);
  const instr = [
    `Confira se o caderno tem ${d.questoes.length} questões, com ${d.questoes[0]?.alternativas.length ?? 5} alternativas cada.`,
    "Marque uma só alternativa por questão na folha de respostas, preenchendo todo o círculo.",
    "Cronometre o tempo e anote o horário de início e de fim.",
    "Depois, lance suas respostas em totemsimulados.com.br para ver a nota, o gabarito comentado e o desempenho por matéria.",
  ];
  instr.forEach((t, i) => {
    doc.font("r").fontSize(9).fillColor(PRETO).text(`${i + 1}.`, cx + mm(2), y, { width: mm(5) });
    doc.text(t, cx + mm(7), y, { width: cw - mm(7), lineGap: 4.5 * 0.5 });
    y = doc.y + mm(1.5);
  });
  const aviso = `Simulado independente produzido pelo Totem Simulados, sem vínculo com a ${d.orgao} ou com a banca ${d.banca}. Uso pessoal de ${d.aluno.nome} (${d.aluno.email}). Proibida a reprodução ou distribuição.`;
  doc.font("r").fontSize(8);
  const ha = doc.heightOfString(aviso, { width: cw - mm(6), lineGap: 1.5 });
  const ya = A4.h - mm(16) - mm(10) - ha - mm(6);
  doc.rect(cx, ya, cw, ha + mm(6)).lineWidth(mm(0.2)).stroke(C3);
  doc.fillColor(C1).text(aviso, cx + mm(3), ya + mm(3), { width: cw - mm(6), lineGap: 1.5 });

  // ---------- Questões em duas colunas ----------
  let col = 0;
  y = TOPO;
  const inicioCols: number[] = []; // y de início das colunas em cada página (para o fio)
  const novaPagina = () => {
    doc.addPage();
    col = 0;
    y = TOPO;
    inicioCols[doc.bufferedPageRange().count - 1] = TOPO;
  };
  const xCol = () => MX + col * (COL_W + GAP);
  const proxima = () => {
    if (col === 0) {
      col = 1;
      y = inicioCols[doc.bufferedPageRange().count - 1] ?? TOPO;
    } else novaPagina();
  };
  const alt = (t: string, f: string, s: number, w: number) => {
    doc.font(f).fontSize(s);
    return doc.heightOfString(t, { width: w, lineGap: s * 0.4 });
  };
  const txt = (t: string, f: string, s: number, cor: string, x: number, w: number) => {
    doc.font(f).fontSize(s).fillColor(cor).text(t, x, y, { width: w, lineGap: s * 0.4 });
    y = doc.y;
  };

  novaPagina();
  let blocoAnterior: string | null = null;
  let textoAnterior = "";
  for (const q of d.questoes) {
    const bloco = nomeProva(q.prova);
    if (bloco && bloco !== blocoAnterior) {
      // Título do bloco ocupa as duas colunas: começa embaixo do que já foi escrito, ou em página nova.
      if (col === 1 || y > TOPO + 1) novaPagina();
      doc.rect(MX, y, LARG, mm(7)).lineWidth(mm(0.3)).stroke(PRETO);
      doc.font("b").fontSize(10).fillColor(PRETO).text(bloco.toUpperCase(), MX + mm(3), y + mm(2), { characterSpacing: 0.4, lineBreak: false });
      y += mm(11);
      inicioCols[doc.bufferedPageRange().count - 1] = y;
    }
    blocoAnterior = bloco;

    if (q.textoBase && q.textoBase.id !== textoAnterior) {
      if (y + alt(q.textoBase.titulo, "m", CORPO, COL_W) + mm(12) > BASE) proxima();
      txt(q.textoBase.titulo, "m", CORPO, PRETO, xCol(), COL_W);
      y += mm(1);
      for (const p of q.textoBase.conteudo.split(/\n+/).filter(Boolean)) {
        const h = alt(p, "r", CORPO, COL_W);
        if (y + h > BASE && h < BASE - TOPO) proxima();
        txt(p, "r", CORPO, PRETO, xCol(), COL_W);
        y += mm(1.5);
      }
      if (q.textoBase.fonte) {
        if (y + alt(q.textoBase.fonte, "r", 7.5, COL_W) > BASE) proxima();
        txt(q.textoBase.fonte, "r", 7.5, C2, xCol(), COL_W);
      }
      y += mm(5);
      textoAnterior = q.textoBase.id;
    }

    // Questão inteira na mesma coluna (nunca quebra).
    const recuo = mm(6);
    let h = mm(4) + alt(q.enunciado, "r", CORPO, COL_W) + mm(1.5);
    for (const a of q.alternativas) h += alt(a.texto, "r", CORPO, COL_W - recuo) + mm(0.8);
    if (y + h > BASE) proxima();
    const x = xCol();
    doc.font("b").fontSize(CORPO).fillColor(PRETO).text(String(q.numero), x, y, { continued: true });
    doc.font("r").fontSize(7.5).fillColor(C2).text(`  ${q.materia.toUpperCase()}`, { characterSpacing: 0.3 });
    y = doc.y + mm(1);
    txt(q.enunciado, "r", CORPO, PRETO, x, COL_W);
    y += mm(1.5);
    for (const a of q.alternativas) {
      doc.font("r").fontSize(CORPO).fillColor(PRETO).text(`${a.letra}.`, x + mm(2), y, { width: recuo - mm(2) });
      txt(a.texto, "r", CORPO, PRETO, x + recuo, COL_W - recuo);
      y += mm(0.8);
    }
    y += mm(5);
  }
  const paginasQuestoes = doc.bufferedPageRange().count;

  // ---------- Folha de respostas: 4 colunas × 25 linhas por página ----------
  const letras = [...new Set(d.questoes.flatMap((q) => q.alternativas.map((a) => a.letra)))].sort();
  const porPagina = 100;
  for (let ini = 0; ini < d.questoes.length; ini += porPagina) {
    doc.addPage();
    y = TOPO;
    doc.font("b").fontSize(12).fillColor(PRETO).text("Folha de respostas", MX, y);
    doc.font("r").fontSize(8.5).fillColor(C1).text("Preencha todo o círculo da alternativa escolhida. Uma marcação por questão.", MX, doc.y + mm(1));
    const topo = doc.y + mm(5);
    const fatia = d.questoes.slice(ini, ini + porPagina);
    const colW = (LARG - 3 * mm(6)) / 4;
    fatia.forEach((q, i) => {
      const c = Math.floor(i / 25);
      const r = i % 25;
      const x = MX + c * (colW + mm(6));
      const yy = topo + r * mm(7.4);
      doc.font("b").fontSize(8.5).fillColor(PRETO).text(String(q.numero).padStart(3, "0"), x, yy + mm(1.3), { width: mm(7), lineBreak: false });
      letras.forEach((l, j) => {
        const ccx = x + mm(9.3) + j * (mm(4.6) + mm(1.6));
        doc.circle(ccx, yy + mm(2.9), mm(2.3)).lineWidth(mm(0.25)).stroke(PRETO);
        doc.font("r").fontSize(6.5).fillColor(PRETO).text(l, ccx - mm(2.3), yy + mm(1.9), { width: mm(4.6), align: "center", lineBreak: false });
      });
    });
  }

  // ---------- Cabeçalho (menos na capa) e rodapé em todas as páginas ----------
  const total = doc.bufferedPageRange().count;
  const ident = [d.orgaoCurto, d.cargo, d.titulo].filter(Boolean).join(" · ");
  for (let i = 0; i < total; i++) {
    doc.switchToPage(i);
    if (i > 0) {
      const yh = mm(14);
      logo(MX, yh - mm(0.3), mm(4));
      doc.font("m").fontSize(8).fillColor(PRETO).text("Totem Simulados", MX + mm(6), yh + mm(0.6), { lineBreak: false });
      doc.font("r").fontSize(8).fillColor(C1).text(ident, MX, yh + mm(0.6), { width: LARG, align: "right", lineBreak: false });
      linha(MX, yh + mm(5), A4.w - MX, yh + mm(5), mm(0.3), PRETO);
    }
    if (i > 0 && i < paginasQuestoes) {
      const yi = inicioCols[i] ?? TOPO;
      linha(A4.w / 2, yi, A4.w / 2, BASE, mm(0.2), C3);
    }
    const yf = A4.h - mm(8) - mm(4);
    linha(MX, yf, A4.w - MX, yf, mm(0.2), C3);
    doc.font("r").fontSize(7).fillColor(C1);
    doc.text(`${d.aluno.nome} · ${d.aluno.email}`, MX, yf + mm(1.5), { width: LARG / 3, lineBreak: false, ellipsis: true });
    doc.text("Simulado independente, sem vínculo com o órgão ou a banca", MX + LARG / 6, yf + mm(1.5), { width: (LARG * 2) / 3, align: "center", lineBreak: false });
    doc.text(String(i + 1), MX, yf + mm(1.5), { width: LARG, align: "right", lineBreak: false });
  }
  doc.end();
  return fim;
}
