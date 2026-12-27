import { CartaoPacote } from "@/components/cartao-pacote";
import { getUsuario } from "@/lib/auth";
import { cotarPacote, pacoteDoCargo } from "@/lib/pacotes";

/**
 * Pacote + avulso do cargo, com o preço desta conta (desconta o que ela já pagou). Some quando o aluno
 * já tem todos os simulados do pacote. Só em telas dinâmicas (lê o login); nas estáticas use CartaoPacote.
 */
export async function OfertaPacote({ cargoId, titulo, semAvulso }: { cargoId: string; titulo?: string; semAvulso?: boolean }) {
  const pacote = await pacoteDoCargo(cargoId);
  if (!pacote) return null;
  const usuario = await getUsuario();
  let preco = pacote.precoCentavos;
  let tem: string[] = [];
  if (usuario) {
    const cotacao = await cotarPacote(usuario.id, cargoId, pacote.fase);
    if (!cotacao) return null;
    preco = cotacao.precoCentavos;
    tem = cotacao.jaTem;
  }
  const avulso = semAvulso ? null : (pacote.simulados.find((s) => !tem.includes(s.id)) ?? null);
  return <CartaoPacote pacote={pacote} precoCentavos={preco} posComPreCentavos={pacote.posComPreCentavos} titulo={titulo} avulso={avulso} />;
}
