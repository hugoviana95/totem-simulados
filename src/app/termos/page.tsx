import type { Metadata } from "next";
import { PaginaLegal } from "@/components/pagina-legal";
import { EMAIL_CONTATO } from "@/lib/contato";

export const metadata: Metadata = { alternates: { canonical: "/termos" }, title: "Termos de uso" };

// Responsável: preencher nome/razão social e CPF/CNPJ quando houver (ver README).
export default function TermosPage() {
  const email = <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>;
  return (
    <PaginaLegal titulo="Termos de uso" atualizado="20 de dezembro de 2026">
      <p>
        Estes termos regem o uso do site Totem Simulados (totemsimulados.com.br), que oferece simulados online para
        concursos públicos. Ao criar uma conta ou usar o site, você concorda com eles. Se não concordar, não use o site.
      </p>

      <h2>1. Quem somos</h2>
      <p>
        O Totem Simulados é um serviço independente, operado pelo seu responsável, que pode ser contatado pelo e-mail{" "}
        {email}. O Totem Simulados não tem qualquer vínculo com bancas organizadoras, órgãos públicos ou comissões de
        concurso.
      </p>

      <h2>2. O que oferecemos</h2>
      <ul>
        <li>Simulados elaborados pela equipe do Totem Simulados, inspirados no estilo das bancas e nos conteúdos dos editais.</li>
        <li>Correção automática, comentários das questões e estatísticas de desempenho.</li>
        <li>As questões são originais ou adaptadas. Não são provas oficiais e não garantem aprovação nem indicam com precisão o resultado em um concurso real.</li>
      </ul>

      <h2>3. Sua conta</h2>
      <ul>
        <li>Você pode criar a conta com e-mail e senha ou com o Google. As informações que fornecer devem ser verdadeiras.</li>
        <li>A conta é pessoal e intransferível. Você é responsável por manter sua senha em segredo e pelo que for feito com a sua conta.</li>
        <li>Para comprar, é preciso ter capacidade civil ou estar autorizado pelo responsável legal.</li>
      </ul>

      <h2>4. Compras e pagamento</h2>
      <ul>
        <li>Cada simulado pago é vendido de forma avulsa, pelo preço mostrado no site no momento da compra.</li>
        <li>O pagamento é feito por Pix, processado pelo Mercado Pago. Não guardamos dados bancários.</li>
        <li>Depois que o pagamento é confirmado, o simulado fica liberado na sua conta, e você pode refazê-lo sem custo adicional enquanto ele estiver disponível no site.</li>
        <li>O acesso é para uso pessoal. Não é uma assinatura e não há cobrança recorrente.</li>
      </ul>

      <h2>5. Arrependimento e reembolso</h2>
      <p>
        Conforme o Código de Defesa do Consumidor (art. 49), você pode desistir da compra em até 7 dias depois do
        pagamento e pedir o reembolso integral pelo e-mail {email}. Com o reembolso, o acesso ao simulado é retirado. Se
        houver falha técnica que impeça o uso do simulado, também devolvemos o valor.
      </p>

      <h2>6. Uso permitido</h2>
      <p>Você não pode:</p>
      <ul>
        <li>copiar, publicar, vender ou distribuir as questões, comentários ou outros conteúdos do site;</li>
        <li>compartilhar sua conta ou o acesso aos simulados com outras pessoas;</li>
        <li>usar robôs, raspagem de dados ou qualquer meio para extrair o conteúdo em massa;</li>
        <li>tentar burlar a segurança, os pagamentos ou o funcionamento do site.</li>
      </ul>
      <p>Se essas regras forem descumpridas, a conta pode ser suspensa ou encerrada, sem prejuízo de outras medidas cabíveis.</p>

      <h2>7. Propriedade intelectual</h2>
      <p>
        As questões, os comentários, a marca, o visual e o código do Totem Simulados pertencem ao seu responsável e são
        protegidos pela Lei de Direitos Autorais (Lei 9.610/98). Nomes de bancas e órgãos aparecem apenas para indicar a
        qual concurso o simulado se refere.
      </p>

      <h2>8. Disponibilidade e responsabilidade</h2>
      <ul>
        <li>Buscamos manter o site sempre no ar, mas pode haver interrupções para manutenção ou por falhas de terceiros.</li>
        <li>Revisamos as questões com cuidado, mas erros podem acontecer. Se encontrar algum, avise pelo e-mail de contato.</li>
        <li>Não nos responsabilizamos por decisões tomadas com base nos resultados dos simulados.</li>
      </ul>

      <h2>9. Dados pessoais</h2>
      <p>
        O tratamento dos seus dados segue a nossa <a href="/privacidade">Política de privacidade</a>.
      </p>

      <h2>10. Mudanças nestes termos</h2>
      <p>
        Podemos atualizar estes termos. A data da última atualização fica no topo da página. Mudanças importantes serão
        avisadas no site ou por e-mail.
      </p>

      <h2>11. Lei e foro</h2>
      <p>
        Estes termos seguem as leis brasileiras. Fica eleito o foro do domicílio do consumidor para resolver qualquer
        questão relacionada a eles.
      </p>

      <h2>12. Contato</h2>
      <p>Dúvidas sobre estes termos: {email}.</p>
    </PaginaLegal>
  );
}
