import type { Metadata } from "next";
import { PaginaLegal } from "@/components/pagina-legal";
import { EMAIL_CONTATO } from "@/lib/contato";

export const metadata: Metadata = { alternates: { canonical: "/privacidade" }, title: "Política de privacidade" };

export default function PrivacidadePage() {
  const email = <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>;
  return (
    <PaginaLegal titulo="Política de privacidade" atualizado="28 de dezembro de 2026">
      <p>
        Esta política explica quais dados pessoais o Totem Simulados coleta, para que eles são usados e quais são os
        seus direitos, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).
      </p>

      <h2>1. Controlador</h2>
      <p>
        O controlador dos dados é o responsável pelo Totem Simulados. O contato para qualquer assunto de privacidade,
        inclusive com o encarregado (DPO), é {email}.
      </p>

      <h2>2. Dados que coletamos</h2>
      <ul>
        <li><strong>Cadastro:</strong> nome, e-mail, senha (guardada criptografada) e, se você informar, WhatsApp. No login com o Google, recebemos nome, e-mail e foto do perfil.</li>
        <li><strong>Uso dos simulados:</strong> respostas, notas, tempo de prova e por questão, e simulados liberados na conta.</li>
        <li>
          <strong>Dias de uso:</strong> para cada dia em que você usa o site logado, guardamos a data e o horário do primeiro e do
          último acesso daquele dia. Esse registro não inclui endereço IP, páginas visitadas nem o que você faz em cada página.
        </li>
        <li><strong>Compras:</strong> simulado comprado, valor, data e a identificação do pagamento no Mercado Pago. Não recebemos nem guardamos dados bancários.</li>
        <li><strong>Dados técnicos:</strong> cookies essenciais de sessão (para manter você logado e lembrar o tema claro ou escuro) e registros técnicos de acesso, como endereço IP e data, exigidos pelo Marco Civil da Internet.</li>
        <li><strong>Cookies de anúncios:</strong> usamos o Pixel da Meta (Facebook e Instagram) e a tag do Google Ads para medir nossos anúncios: visitas às páginas, toque no botão do simulado grátis, abertura e início do preenchimento do cadastro (sem o que você digita), cadastro, início e entrega dos simulados (se é grátis ou pago e quantas questões você respondeu, sem a nota), geração do Pix e compras (valor e simulado). Também guardamos, junto da sua conta, de onde veio a sua primeira visita (o anúncio ou site que trouxe você e a página de entrada), só para sabermos quais anúncios funcionam. Quando você conclui uma compra, nosso servidor também avisa a Meta, para ligar a compra ao anúncio: valor, simulado, número do pedido, data, seu e-mail e código da conta embaralhados (hash, sem o texto original), os cookies da Meta, o endereço IP e o navegador usados na compra. Você pode bloquear esses cookies nas configurações do navegador, em facebook.com/adpreferences ou em adssettings.google.com.</li>
        <li><strong>Contagem de visitas:</strong> usamos o Web Analytics da Vercel para saber quantas pessoas visitam o site, quais páginas abrem e de onde vêm (site de origem, país, tipo de aparelho e navegador). Ele não usa cookies e não identifica você: os dados são agregados.</li>
        <li><strong>Google Analytics:</strong> usamos o Google Analytics, pela mesma tag do Google Ads, para entender como o site é usado: páginas visitadas, de onde veio a visita, tempo no site, tipo de aparelho, região aproximada, geração do Pix e início e entrega dos simulados (grátis ou pago e quantas questões foram respondidas, sem a nota). Ele usa cookies do Google e mostra os dados para nós em relatórios agregados. Você pode bloquear esses cookies nas configurações do navegador ou com o complemento de desativação do Google Analytics (tools.google.com/dlpage/gaoptout).</li>
      </ul>

      <h2>3. Para que usamos e com que base legal</h2>
      <ul>
        <li>Criar e manter sua conta, liberar os simulados, corrigir provas e mostrar suas estatísticas: <em>execução de contrato</em>.</li>
        <li>Processar pagamentos e cumprir obrigações fiscais e legais: <em>execução de contrato</em> e <em>obrigação legal</em>.</li>
        <li>Avisar sobre simulados novos, quando você marca essa opção: <em>consentimento</em>, que pode ser retirado a qualquer momento.</li>
        <li>
          Prevenir fraudes, manter a segurança, acompanhar o uso da plataforma (como os dias em que cada aluno a usa) e melhorar o
          site: <em>legítimo interesse</em>.
        </li>
      </ul>

      <h2>4. Com quem compartilhamos</h2>
      <p>Não vendemos seus dados. Eles são compartilhados apenas com os serviços que fazem o site funcionar:</p>
      <ul>
        <li><strong>Supabase:</strong> banco de dados e login (servidores no Brasil).</li>
        <li><strong>Vercel:</strong> hospedagem do site e contagem de visitas.</li>
        <li><strong>Mercado Pago:</strong> processamento dos pagamentos por Pix.</li>
        <li><strong>Google:</strong> quando você escolhe entrar com o Google, e para medir anúncios e visitas (Google Ads e Google Analytics).</li>
        <li><strong>Meta (Facebook e Instagram):</strong> para medir nossos anúncios, pelo Pixel e pelo aviso de compras do nosso servidor.</li>
        <li><strong>Resend:</strong> envio dos e-mails do site, como confirmação de cadastro e troca de senha.</li>
      </ul>
      <p>
        Alguns desses serviços podem tratar dados fora do Brasil, com as garantias previstas na LGPD. Também podemos
        compartilhar dados quando exigido por lei ou por ordem judicial.
      </p>

      <h2>5. Por quanto tempo guardamos</h2>
      <ul>
        <li>Dados da conta e do desempenho: enquanto a conta existir.</li>
        <li>Dias de uso: enquanto a conta existir. São apagados junto com a conta.</li>
        <li>Registros de compras: pelo prazo exigido pela legislação fiscal e de consumo.</li>
        <li>IP, navegador e cookies da Meta usados na compra: só até a compra ser avisada à Meta. Se o Pix vencer sem pagamento, são apagados na limpeza seguinte do sistema. Se o aviso falhar, são apagados numa limpeza depois de 7 dias.</li>
        <li>Registros de acesso: por 6 meses, como determina o Marco Civil da Internet.</li>
      </ul>

      <h2>6. Seus direitos</h2>
      <p>Você pode, a qualquer momento, pedir:</p>
      <ul>
        <li>confirmação de que tratamos seus dados e acesso a eles;</li>
        <li>correção de dados incompletos ou errados;</li>
        <li>exclusão da conta e dos dados, salvo os que a lei manda guardar (você mesmo pode excluir a conta em Minha conta);</li>
        <li>portabilidade, informação sobre compartilhamentos e revogação do consentimento.</li>
      </ul>
      <p>
        Para isso, escreva para {email}, de preferência com o e-mail da sua conta. Respondemos em até 15 dias. Você
        também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>7. Segurança</h2>
      <p>
        Usamos conexão criptografada (HTTPS), senhas criptografadas e regras de acesso no banco de dados para que cada
        aluno veja apenas os próprios dados. Nenhum sistema é totalmente imune a falhas; se houver um incidente que
        possa causar risco, avisaremos os afetados e a ANPD.
      </p>

      <h2>8. Menores de idade</h2>
      <p>O site é destinado a maiores de 18 anos ou a menores com autorização do responsável legal.</p>

      <h2>9. Mudanças nesta política</h2>
      <p>
        Podemos atualizar esta política. A data da última atualização fica no topo da página, e mudanças importantes
        serão avisadas no site ou por e-mail.
      </p>
    </PaginaLegal>
  );
}
