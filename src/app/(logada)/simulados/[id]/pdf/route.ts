import { NextResponse, type NextRequest } from "next/server";
import { adminVerificado, enderecoVerificacao, getUsuario } from "@/lib/auth";
import { liberarParaAdmin } from "@/lib/acesso-admin";
import { cliente, questoesDoBanco, simuladoDoBanco, temAcesso } from "@/lib/banco";
import { gerarPdfSimulado } from "@/lib/pdf-simulado";

/**
 * Baixa o caderno do simulado em PDF. Acesso conferido no servidor: quem comprou ou ganhou cortesia;
 * grátis/exemplo, qualquer conta (libera na hora). Sem gabarito, comentário nem justificativa.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/simulados/[id]/pdf">) {
  const { id } = await ctx.params;
  const { origin } = request.nextUrl;
  const usuario = await getUsuario();
  if (!usuario) return NextResponse.redirect(`${origin}/entrar?proximo=${encodeURIComponent("/painel")}`);

  const doBanco = await simuladoDoBanco(id);
  const db = await cliente();
  if (!doBanco || !db) return new NextResponse("Simulado não encontrado.", { status: 404 });
  const { simulado } = doBanco;

  if (!(await temAcesso(db, usuario.id, id))) {
    if (usuario.papel === "admin") {
      if (!adminVerificado(usuario)) return NextResponse.redirect(`${origin}${enderecoVerificacao(`/simulados/${id}`)}`);
      if (!(await liberarParaAdmin(usuario.id, id))) return new NextResponse("Não foi possível liberar o simulado.", { status: 500 });
    } else if (simulado.status === "gratis" || simulado.exemplo) {
      const { error } = await db.rpc("liberar_simulado", { p_simulado: id });
      if (error) return new NextResponse("Não foi possível liberar o simulado.", { status: 500 });
    } else {
      return NextResponse.redirect(`${origin}/comprar?simulado=${id}`);
    }
  }

  const questoes = await questoesDoBanco(db, id);
  const { data: det } = await db.from("simulados").select("detalhes").eq("id", id).maybeSingle();
  const provas = ((det?.detalhes as { provas?: { codigo?: string; nome?: string }[] } | null)?.provas ?? [])
    .filter((p) => p.codigo && p.nome)
    .map((p) => ({ codigo: p.codigo!, nome: p.nome! }));
  if (questoes.length === 0) return new NextResponse("Simulado sem questões.", { status: 404 });

  const pdf = await gerarPdfSimulado({
    orgao: simulado.concurso,
    orgaoCurto: simulado.concursoCurto,
    banca: simulado.banca,
    titulo: simulado.titulo,
    duracaoMin: simulado.duracaoMin,
    aluno: { nome: usuario.nome || usuario.email, email: usuario.email },
    provas,
    // Campos copiados um a um: o objeto do banco traz um gabarito fictício que não pode ir para o arquivo.
    questoes: questoes.map((q) => ({
      numero: q.numero,
      prova: q.prova,
      materia: q.materia,
      enunciado: q.enunciado,
      alternativas: q.alternativas.map(({ letra, texto }) => ({ letra, texto })),
      textoBase: q.textoBase
        ? { id: q.textoBase.id, titulo: q.textoBase.titulo, conteudo: q.textoBase.conteudo, fonte: q.textoBase.fonte }
        : undefined,
    })),
  });

  const nome = `${simulado.concursoCurto} ${simulado.titulo}`.normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase();
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="totem-${nome}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
