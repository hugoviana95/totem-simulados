import { CartaoPacote } from "@/components/cartao-pacote";
import { getUsuario } from "@/lib/auth";
import { cotarPacote, pacoteDoCargo } from "@/lib/pacotes";

/**
 * Pacote ("leve todos com desconto") + avulso do cargo, com o que falta a esta conta. Some quando falta
 * menos de 2 simulados. Só em telas dinâmicas (lê o login); nas estáticas use CartaoPacote.
 */
export async function OfertaPacote({ cargoId, titulo, semAvulso }: { cargoId: string; titulo?: string; semAvulso?: boolean }) {
  const usuario = await getUsuario();
  if (usuario) {
    const cotacao = await cotarPacote(usuario.id, cargoId);
    if (!cotacao) return null;
    const { pacote } = cotacao;
    return (
      <CartaoPacote
        pacote={pacote}
        precoCentavos={cotacao.precoCentavos}
        posComPreCentavos={cotacao.posComPreCentavos}
        titulo={titulo}
        avulso={semAvulso ? null : pacote.simulados[0]}
      />
    );
  }
  const pacote = await pacoteDoCargo(cargoId);
  if (!pacote) return null;
  return <CartaoPacote pacote={pacote} posComPreCentavos={pacote.posComPreCentavos} titulo={titulo} avulso={semAvulso ? null : pacote.simulados[0]} />;
}
