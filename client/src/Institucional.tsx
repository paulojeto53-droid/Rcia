import type { ReactNode } from "react";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import { whatsappLink, linkCls, chipStrongCls, xlTitleCls } from "./lib";

export type CompanyInfo = {
  legalName: string;
  cnpj: string;
  address: string;
  officialEmail: string;
  whatsapp: string;
  // Horário de atendimento escrito por um dono nos Ajustes da loja.
  // Vazio = nenhum horário aparece no site (o site não inventa horário).
  supportHours: string;
};

export type InstitutionalPageId =
  | "sobre"
  | "quem-somos"
  | "termos"
  | "privacidade"
  | "trocas"
  | "pagamentos"
  | "etica";

const UPDATED = "Última atualização: 4 de dezembro de 2026.";

// Endereço interno de cada seção, derivado do título dela — o sumário no
// topo da página e as seções usam a mesma conta, então nunca desencontram.
function sectionId(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function PageShell({
  title,
  intro,
  toc,
  onBack,
  children,
}: {
  title: string;
  intro: string;
  toc?: string[];
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Voltar para a loja
      </button>
      <h1 className="mt-5 font-display text-3xl font-extrabold text-[var(--text)] sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl leading-relaxed text-[var(--dim)]">{intro}</p>
      <p className="mt-1 text-sm text-[var(--dim)]">{UPDATED}</p>
      {toc && toc.length > 1 && (
        <nav aria-label="Nesta página" className="mt-4 flex flex-wrap gap-1.5">
          {toc.map((t) => (
            <a
              key={t}
              href={`#${sectionId(t)}`}
              className={chipStrongCls}
            >
              {t}
            </a>
          ))}
        </nav>
      )}
      <div className="mt-6 space-y-7">{children}</div>
      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Voltar para a loja
        </button>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
          aria-label="Voltar ao topo desta página"
        >
          ↑ Voltar ao topo
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id={sectionId(title)} className="scroll-mt-24 border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm">
      <h2 className={xlTitleCls}>{title}</h2>
      <div className="mt-2 space-y-3 leading-relaxed text-[var(--dim)]">{children}</div>
    </section>
  );
}

function CompanyLine({ company }: { company: CompanyInfo }) {
  const parts = [
    company.legalName || "RCI — Rede de Consumo Inteligente",
    company.cnpj ? `CNPJ ${company.cnpj}` : "",
    company.address,
  ].filter(Boolean);
  return <p>{parts.join(" · ")}</p>;
}

function ContactBlock({ company }: { company: CompanyInfo }) {
  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`mailto:${company.officialEmail}`}
        className="flex items-center gap-2 bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-text)]"
      >
        <Mail size={16} aria-hidden="true" /> {company.officialEmail}
      </a>
      {company.whatsapp && (
        <a
          href={whatsappLink(company.whatsapp, "Olá! Vim pelo site da RCI e preciso de atendimento.")}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
        >
          <MessageCircle size={16} aria-hidden="true" /> WhatsApp da RCI
        </a>
      )}
    </div>
  );
}

export type OfficialNav = {
  onGoPage: (page: InstitutionalPageId) => void;
  onGoSejaConsultor: () => void;
  onGoNetwork: () => void;
  onGoHelp: () => void;
};

const PAGE_LABELS: Record<InstitutionalPageId, string> = {
  sobre: "Sobre a RCI",
  "quem-somos": "Quem somos",
  termos: "Termos de Uso",
  privacidade: "Política de Privacidade",
  trocas: "Trocas, devoluções e reembolsos",
  pagamentos: "Pagamentos e entregas",
  etica: "Código de Ética",
};

// Botões para as outras páginas oficiais, no fim de cada página: quem está
// lendo uma regra encontra as demais sem voltar ao rodapé do site.
function RelatedPages({
  current,
  onGoPage,
}: {
  current: InstitutionalPageId;
  onGoPage: (page: InstitutionalPageId) => void;
}) {
  const others = (Object.keys(PAGE_LABELS) as InstitutionalPageId[]).filter(
    (id) => id !== current,
  );
  return (
    <nav
      aria-label="Outras páginas oficiais da RCI"
      className="border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm"
    >
      <h2 className={xlTitleCls}>
        Páginas oficiais da RCI
      </h2>
      <p className="mt-1 leading-relaxed text-[var(--dim)]">
        As regras completas da RCI estão nestas páginas:
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {others.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onGoPage(id)}
            className={chipStrongCls}
          >
            {PAGE_LABELS[id]}
          </button>
        ))}
      </div>
    </nav>
  );
}

// Link de texto dentro de um parágrafo, para uma página oficial irmã.
function PageTextLink({
  page,
  onGoPage,
  children,
}: {
  page: InstitutionalPageId;
  onGoPage: (page: InstitutionalPageId) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onGoPage(page)}
      className={linkCls}
    >
      {children}
    </button>
  );
}

export function SobrePage({
  company,
  onBack,
  onGoRegister,
  nav,
}: {
  company: CompanyInfo;
  onBack: () => void;
  onGoRegister: () => void;
  nav: OfficialNav;
}) {
  return (
    <PageShell
      title="Sobre a RCI"
      intro="A RCI — Rede de Consumo Inteligente é uma loja e uma rede de consumo: vende produtos, oferece cursos gratuitos e organiza uma rede de pessoas que compram, aprendem, indicam e vendem juntas."
      toc={["Nossa história", "O que a RCI faz", "Como comprar", "Cursos gratuitos", "Faça parte da RCI", "Canais oficiais", "Quem é a RCI"]}
      onBack={onBack}
    >
      <Section title="Nossa história">
        <p>
          A RCI nasceu da ideia de que comprar bem fica mais fácil quando as
          pessoas se organizam. Em vez de cada um comprar sozinho, a rede
          junta no mesmo lugar uma loja própria, formação gratuita e um
          sistema de indicações em que quem indica e quem vende participa dos
          resultados das vendas reais da sua rede.
        </p>
        <p>
          Hoje a RCI reúne a loja (óculos, suplementos naturais e produtos
          diversos), os cursos profissionais gratuitos e as lojas próprias dos
          consultores — tudo administrado pela equipe da RCI no Escritório do
          site, que é de onde saem os produtos, os preços e as informações
          oficiais que você vê aqui. A história completa está na página{" "}
          <PageTextLink page="quem-somos" onGoPage={nav.onGoPage}>
            Quem somos
          </PageTextLink>
          .
        </p>
      </Section>
      <Section title="O que a RCI faz">
        <p>
          Na loja da RCI você encontra óculos (de grau, de sol, infantis e de
          descanso), suplementos naturais e produtos diversos, além de cursos
          profissionais gratuitos e apostilas. Você compra de dois jeitos:
          direto pelo site, em Comprar agora, com a cobrança gerada na hora
          por Pix ou cartão; ou por orçamento, em que a equipe da RCI confirma
          valores, disponibilidade e a forma de entrega ou retirada com você
          antes de qualquer pagamento.
        </p>
        <p>
          A RCI também é uma rede. Quem se cadastra pode participar como
          consumidor, afiliado ou consultor; consultores com kit ativo têm a
          própria loja dentro da rede. As regras de participação, indicação e
          comissões estão na página Rede do site e nos{" "}
          <PageTextLink page="termos" onGoPage={nav.onGoPage}>
            Termos de Uso
          </PageTextLink>
          .
        </p>
      </Section>
      <Section title="Como comprar">
        <p>
          1. Escolha os produtos na loja e monte seu carrinho. 2. Em Comprar
          agora, informe nome e e-mail e escolha Pix ou cartão: a cobrança é
          gerada na hora — no Pix, com QR Code e código copia e cola na
          própria tela — e também é enviada para o seu e-mail e fica na sua
          Minha conta. 3. Se preferir, peça um orçamento com seu nome e
          telefone e a RCI confirma tudo com você antes de cobrar. A RCI não
          trabalha com boleto bancário. Os detalhes estão em{" "}
          <PageTextLink page="pagamentos" onGoPage={nav.onGoPage}>
            Pagamentos e entregas
          </PageTextLink>
          .
        </p>
        <p>
          Seus direitos em qualquer compra estão garantidos pelo Código de
          Defesa do Consumidor (Lei nº 8.078/1990) — veja{" "}
          <PageTextLink page="trocas" onGoPage={nav.onGoPage}>
            Trocas, devoluções e reembolsos
          </PageTextLink>
          .
        </p>
      </Section>
      <Section title="Cursos gratuitos">
        <p>
          Todos os cursos da RCI são gratuitos. O conteúdo completo de cursos e
          apostilas fica protegido e aparece só para quem fez o cadastro e
          entrou na Minha conta. Quem conclui um curso paga apenas a taxa de
          emissão do diploma, quando ela estiver cadastrada para aquele curso.
        </p>
      </Section>
      <Section title="Faça parte da RCI">
        <p>
          Quer vender e indicar com a RCI? O caminho começa pelo cadastro:
          você escolhe participar como afiliado ou consultor, recebe seu link
          e seu código de indicação e entra na rede de quem te indicou.
          Consultores com kit ativo ganham ainda a própria loja dentro da
          rede.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={nav.onGoSejaConsultor}
            className="bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-text)]"
          >
            Seja Consultor — como funciona
          </button>
          <button
            type="button"
            onClick={nav.onGoNetwork}
            className="border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
          >
            Conhecer a Rede
          </button>
          <button
            type="button"
            onClick={onGoRegister}
            className="border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
          >
            Fazer cadastro na RCI
          </button>
        </div>
      </Section>
      <Section title="Canais oficiais">
        <p>
          Estes são os canais oficiais da RCI. Cobranças verdadeiras da RCI
          chegam apenas do e-mail oficial abaixo e aparecem na sua Minha
          conta; desconfie de qualquer cobrança, código ou promessa que venha
          de outro endereço ou número, e confirme aqui antes de pagar.
        </p>
        {company.supportHours && (
          <p>Horário de atendimento: {company.supportHours}.</p>
        )}
        <ContactBlock company={company} />
        <p>
          Perguntas frequentes sobre compras, cadastro, cursos, cobranças e a
          rede estão respondidas na{" "}
          <button
            type="button"
            onClick={nav.onGoHelp}
            className={linkCls}
          >
            Central de Ajuda
          </button>
          , onde você também pode abrir um atendimento com a equipe.
        </p>
      </Section>
      <Section title="Quem é a RCI">
        <CompanyLine company={company} />
        <p>
          Como a RCI trata os seus dados está explicado na{" "}
          <PageTextLink page="privacidade" onGoPage={nav.onGoPage}>
            Política de Privacidade
          </PageTextLink>
          .
        </p>
      </Section>
      <RelatedPages current="sobre" onGoPage={nav.onGoPage} />
    </PageShell>
  );
}

export function TermosPage({
  company,
  onBack,
  nav,
}: {
  company: CompanyInfo;
  onBack: () => void;
  nav: OfficialNav;
}) {
  return (
    <PageShell
      title="Termos de Uso"
      intro="Estes termos regulam o uso do site da RCI — Rede de Consumo Inteligente: a loja, o cadastro, a Minha conta, os cursos e apostilas e a rede de indicações. Ao usar o site, você concorda com eles."
      toc={["Resumo rápido", "1. Quem é a RCI", "2. Cadastro e conta", "3. Compras, orçamentos e pagamentos", "4. Cursos e apostilas", "5. Rede, indicações e comissões", "6. Uso proibido", "7. Alterações destes termos", "8. Lei aplicável"]}
      onBack={onBack}
    >
      <Section title="Resumo rápido">
        <p>
          Cadastro gratuito. Compra direta pelo site ou por orçamento
          confirmado, sempre por Pix ou cartão — a RCI não trabalha com
          boleto. Cursos gratuitos; só a emissão do diploma é paga, quando
          houver taxa cadastrada. Comissão só nasce de venda real, nunca de
          cadastro, e participar da rede não é promessa de renda. Compra pelo
          site pode ser cancelada em até 7 dias, como manda o Código de Defesa
          do Consumidor. O detalhamento de cada ponto está nas seções abaixo.
        </p>
      </Section>
      <Section title="1. Quem é a RCI">
        <CompanyLine company={company} />
        <p>
          E-mail oficial: {company.officialEmail}. Este site é o canal oficial
          de vendas, cadastro e atendimento da RCI.
        </p>
      </Section>
      <Section title="2. Cadastro e conta">
        <p>
          O cadastro é gratuito e pede nome, e-mail, telefone, CPF, data de
          nascimento e endereço. Você é responsável pela veracidade dos dados
          informados e pela guarda da sua senha: a conta é pessoal e não deve
          ser compartilhada. Cadastros com dados falsos ou de terceiros podem
          ser recusados ou cancelados.
        </p>
        <p>
          Quem se cadastra por um link ou código de indicação entra na rede de
          quem indicou, com a numeração sequencial daquela rede (Meu Afiliado
          1, 2, 3…, Meu Consultor 1, 2, 3…). Quem se
          cadastra sem indicação entra direto na rede da RCI.
        </p>
      </Section>
      <Section title="3. Compras, orçamentos e pagamentos">
        <p>
          Na compra direta (Comprar agora), o pedido vira cobrança na hora,
          pelos preços dos produtos publicados na vitrine no momento da
          compra, e a entrega ou retirada é combinada com você no atendimento.
          No pedido de orçamento, a compra só se conclui depois que a RCI
          confirma o pedido, os valores e a entrega com você.
        </p>
        <p>
          Os pagamentos são feitos por Pix ou por cartão. A RCI não emite
          boleto bancário. As cobranças por Pix trazem QR Code e código copia
          e cola gerados a partir da chave Pix da RCI e são enviadas para o seu
          e-mail e mostradas na sua Minha conta. Antes de pagar, confira o
          nome do recebedor exibido pelo seu banco. Como cada forma de
          pagamento e a entrega funcionam está explicado em{" "}
          <PageTextLink page="pagamentos" onGoPage={nav.onGoPage}>
            Pagamentos e entregas
          </PageTextLink>
          .
        </p>
        <p>
          Valem para todas as compras os direitos do Código de Defesa do
          Consumidor (Lei nº 8.078/1990), incluindo o direito de arrependimento
          em até 7 dias nas compras feitas fora do estabelecimento — detalhes
          em{" "}
          <PageTextLink page="trocas" onGoPage={nav.onGoPage}>
            Trocas, devoluções e reembolsos
          </PageTextLink>
          .
        </p>
      </Section>
      <Section title="4. Cursos e apostilas">
        <p>
          Todos os cursos da RCI são gratuitos. O conteúdo completo (módulos,
          links de aula e arquivos) é protegido: só aparece dentro da Minha
          conta de quem fez o cadastro, e não pode ser copiado, revendido ou
          compartilhado com terceiros. Ao concluir um curso, o aluno paga
          apenas a taxa de emissão do diploma, quando houver taxa cadastrada
          para aquele curso.
        </p>
      </Section>
      <Section title="5. Rede, indicações e comissões">
        <p>
          Donos, afiliados e consultores da rede têm link e
          código de indicação próprios. As comissões são calculadas sobre
          vendas reais de produtos e kits feitas pela rede, pelos percentuais
          definidos pela RCI no Escritório e mostrados na área de cada
          participante. Percentual igual a zero significa comissão ainda não
          definida para aquela regra.
        </p>
        <p>
          Participar da rede não é emprego nem sociedade com a RCI, e nenhuma
          comissão é promessa de renda: os ganhos dependem das vendas
          efetivamente realizadas pela sua rede. A conduta esperada de quem
          indica e vende está no{" "}
          <PageTextLink page="etica" onGoPage={nav.onGoPage}>
            Código de Ética do consultor e do afiliado
          </PageTextLink>
          , e o passo a passo para entrar está na página{" "}
          <button
            type="button"
            onClick={nav.onGoSejaConsultor}
            className={linkCls}
          >
            Seja Consultor
          </button>
          .
        </p>
      </Section>
      <Section title="6. Uso proibido">
        <p>
          É proibido usar o site para fins ilegais, tentar acessar o
          Escritório ou contas de outras pessoas, enviar cadastros ou
          orçamentos falsos, ou prejudicar o funcionamento do site. O acesso de
          quem descumprir estes termos pode ser suspenso.
        </p>
      </Section>
      <Section title="7. Alterações destes termos">
        <p>
          A RCI pode atualizar estes termos; a versão vigente é a publicada
          nesta página, com a data da última atualização indicada no topo.
          Mudanças não afetam compras já concluídas.
        </p>
      </Section>
      <Section title="8. Lei aplicável">
        <p>
          Estes termos seguem a legislação brasileira, em especial o Código de
          Defesa do Consumidor (Lei nº 8.078/1990), o Marco Civil da Internet
          (Lei nº 12.965/2014) e a Lei Geral de Proteção de Dados (Lei nº
          13.709/2018) — como seus dados são tratados está na{" "}
          <PageTextLink page="privacidade" onGoPage={nav.onGoPage}>
            Política de Privacidade
          </PageTextLink>
          . Dúvidas e reclamações: {company.officialEmail} ou os
          órgãos de defesa do consumidor, como o Procon da sua cidade.
        </p>
      </Section>
      <RelatedPages current="termos" onGoPage={nav.onGoPage} />
    </PageShell>
  );
}

export function PrivacidadePage({
  company,
  onBack,
  nav,
}: {
  company: CompanyInfo;
  onBack: () => void;
  nav: OfficialNav;
}) {
  return (
    <PageShell
      title="Política de Privacidade"
      intro="Como a RCI coleta, usa e protege os seus dados pessoais, conforme a Lei Geral de Proteção de Dados — LGPD (Lei nº 13.709/2018)."
      toc={["Resumo rápido", "1. Quais dados a RCI coleta", "2. Para que os dados são usados", "3. Quem vê os seus dados", "4. Seus direitos (LGPD, art. 18)", "5. Segurança e guarda dos dados", "6. Encarregado e contato"]}
      onBack={onBack}
    >
      <Section title="Resumo rápido">
        <p>
          A RCI usa seus dados só para atender você: concluir compras,
          manter sua conta e seus cursos, enviar cobranças e códigos de
          acesso e organizar a rede de indicações. A RCI não vende seus dados
          nem os usa para publicidade de terceiros. Senhas e códigos ficam
          guardados de forma criptografada, nunca em texto aberto. Você pode
          pedir acesso, correção ou eliminação dos seus dados a qualquer
          momento, sem custo, pelo e-mail oficial — o passo a passo está na
          seção 4.
        </p>
      </Section>
      <Section title="1. Quais dados a RCI coleta">
        <p>
          <strong className="text-[var(--text)]">Cadastro:</strong> nome,
          e-mail, telefone, CPF, data de nascimento, endereço e, quando houver,
          quem te indicou. <strong className="text-[var(--text)]">Orçamentos:</strong>{" "}
          nome, telefone e os itens do pedido.{" "}
          <strong className="text-[var(--text)]">Conta:</strong> seu e-mail e
          uma senha guardada de forma criptografada (a RCI não guarda sua
          senha em texto aberto).{" "}
          <strong className="text-[var(--text)]">Cobranças:</strong> nome,
          e-mail, CPF e os valores das cobranças feitas para você.
        </p>
        <p>
          Não envie receitas médicas nem informações de saúde pelos formulários
          do site.
        </p>
      </Section>
      <Section title="2. Para que os dados são usados">
        <p>
          Seus dados servem para: responder orçamentos e concluir suas
          compras; criar e manter sua conta e seu acesso aos cursos e
          apostilas; enviar cobranças e códigos de acesso pelo e-mail oficial
          da RCI; organizar a rede de indicações (quem indicou quem) e calcular
          comissões; e cumprir obrigações legais. A RCI não vende seus dados e
          não os usa para publicidade de terceiros.
        </p>
      </Section>
      <Section title="3. Quem vê os seus dados">
        <p>
          A equipe da RCI no Escritório (os donos) vê os
          dados necessários para atender você. Quem te indicou vê seu nome e
          sua posição na rede dele. Os e-mails automáticos do site (cobranças,
          códigos de acesso e recuperação de senha) são enviados a partir do
          e-mail oficial da RCI.
        </p>
      </Section>
      <Section title="4. Seus direitos (LGPD, art. 18)">
        <p>
          Você pode pedir, a qualquer momento e sem custo: confirmação de que a
          RCI trata seus dados; acesso aos seus dados; correção de dados
          incompletos ou errados; e a eliminação dos dados que não precisarem
          ser mantidos por obrigação legal. Para exercer qualquer direito,
          escreva para o e-mail oficial:
        </p>
        <ContactBlock company={company} />
      </Section>
      <Section title="5. Segurança e guarda dos dados">
        <p>
          Senhas e códigos de acesso são guardados apenas como códigos
          criptografados (hash), nunca em texto aberto, e o Escritório da RCI
          é restrito aos donos. Os dados ficam
          guardados enquanto sua conta ou seu cadastro estiverem ativos, ou
          pelo prazo que a lei exigir.
        </p>
        <p>
          No seu aparelho, o site guarda apenas a aba em que você parou, os
          itens do seu carrinho e o aviso de instalação do aplicativo, para o
          site reabrir do jeito que você deixou.
        </p>
      </Section>
      <Section title="6. Encarregado e contato">
        <p>
          Responsável pelo tratamento dos dados:{" "}
          {company.legalName || "RCI — Rede de Consumo Inteligente"}
          {company.cnpj ? `, CNPJ ${company.cnpj}` : ""}. Canal de contato
          sobre privacidade: {company.officialEmail}. Você também pode
          reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
        <p>
          As demais regras de uso do site estão nos{" "}
          <PageTextLink page="termos" onGoPage={nav.onGoPage}>
            Termos de Uso
          </PageTextLink>
          .
        </p>
      </Section>
      <RelatedPages current="privacidade" onGoPage={nav.onGoPage} />
    </PageShell>
  );
}

export function TrocasPage({
  company,
  onBack,
  nav,
}: {
  company: CompanyInfo;
  onBack: () => void;
  nav: OfficialNav;
}) {
  return (
    <PageShell
      title="Trocas, devoluções e reembolsos"
      intro="As regras da RCI para trocar, devolver e pedir reembolso seguem o Código de Defesa do Consumidor (Lei nº 8.078/1990). Nenhuma regra desta página reduz os seus direitos."
      toc={["Resumo rápido", "1. Direito de arrependimento — 7 dias", "2. Produto com defeito ou problema", "3. Como pedir", "4. Kits de consultor e diploma de curso"]}
      onBack={onBack}
    >
      <Section title="Resumo rápido">
        <p>
          Mudou de ideia? Você tem 7 dias corridos para desistir da compra
          feita pelo site, sem justificar, com devolução integral do valor
          pago. Produto com defeito? Reclame em até 30 dias (não duráveis) ou
          90 dias (duráveis): a RCI repara em até 30 dias e, se não resolver,
          você escolhe troca, devolução do valor ou abatimento no preço. Para
          pedir, basta chamar pelo e-mail oficial ou pelo WhatsApp — a seção
          3 explica.
        </p>
      </Section>
      <Section title="1. Direito de arrependimento — 7 dias">
        <p>
          Como as compras pelo site acontecem fora do estabelecimento, você
          pode desistir da compra em até 7 dias corridos, contados da
          confirmação da compra ou do recebimento do produto, sem precisar
          justificar (art. 49 do CDC). Nesse caso, devolvemos integralmente o
          valor pago, pelo mesmo meio de pagamento usado na compra, e os
          custos da devolução são da RCI.
        </p>
      </Section>
      <Section title="2. Produto com defeito ou problema">
        <p>
          Se o produto apresentar defeito, você pode reclamar em até 30 dias
          (produtos não duráveis) ou 90 dias (produtos duráveis), contados do
          recebimento, conforme os arts. 18 e 26 do CDC. A RCI providencia o
          reparo em até 30 dias; se o problema não for resolvido nesse prazo,
          você escolhe entre a troca do produto, a devolução do valor pago ou
          o abatimento proporcional do preço.
        </p>
        <p>
          Se o produto chegar diferente do pedido, faltando item ou avariado
          pelo transporte, fale com a RCI assim que receber para trocarmos ou
          completarmos o pedido sem custo para você.
        </p>
      </Section>
      <Section title="3. Como pedir">
        <p>
          Chame a RCI pelo e-mail oficial ou pelo WhatsApp informando seu
          nome, o pedido e o motivo. A equipe confirma os dados e combina a
          devolução ou a troca com você:
        </p>
        <ContactBlock company={company} />
      </Section>
      <Section title="4. Kits de consultor e diploma de curso">
        <p>
          A compra de um kit de consultor feita pelo site também segue o
          direito de arrependimento de 7 dias do CDC, enquanto o kit não tiver
          sido utilizado. A taxa de emissão de diploma só é cobrada de quem
          conclui o curso e pede o diploma; se o diploma não for emitido, a
          taxa é devolvida.
        </p>
        <p>
          Como os pagamentos e as cobranças da RCI funcionam está em{" "}
          <PageTextLink page="pagamentos" onGoPage={nav.onGoPage}>
            Pagamentos e entregas
          </PageTextLink>
          , e as regras gerais de compra estão nos{" "}
          <PageTextLink page="termos" onGoPage={nav.onGoPage}>
            Termos de Uso
          </PageTextLink>
          .
        </p>
      </Section>
      <RelatedPages current="trocas" onGoPage={nav.onGoPage} />
    </PageShell>
  );
}

export function QuemSomosPage({
  company,
  onBack,
  onGoRegister,
  onGoEthics,
  nav,
}: {
  company: CompanyInfo;
  onBack: () => void;
  onGoRegister: () => void;
  onGoEthics: () => void;
  nav: OfficialNav;
}) {
  return (
    <PageShell
      title="Quem somos"
      intro="A RCI — Rede de Consumo Inteligente é uma loja e uma rede de consumo: vende produtos, oferece cursos gratuitos e organiza uma rede de pessoas que compram, aprendem, indicam e vendem juntas."
      toc={["Nossa história", "O que a RCI faz", "Como a rede funciona", "Nossos compromissos", "Canais oficiais"]}
      onBack={onBack}
    >
      <Section title="Nossa história">
        <p>
          A RCI nasceu como uma rede de consumo inteligente: a ideia de que
          comprar bem fica mais fácil quando as pessoas se organizam. Em vez
          de cada um comprar sozinho, a rede junta uma loja própria, formação
          gratuita e um sistema de indicações em que quem indica e quem vende
          participa dos resultados das vendas reais da sua rede.
        </p>
        <p>
          Com o tempo, a RCI passou a reunir no mesmo lugar a loja (óculos,
          suplementos naturais e produtos diversos), os cursos profissionais
          gratuitos e as lojas próprias dos consultores — tudo administrado
          pela equipe da RCI no Escritório do site, que é de onde saem os
          produtos, os preços e as informações oficiais que você vê aqui.
        </p>
      </Section>
      <Section title="O que a RCI faz">
        <p>
          <strong className="text-[var(--text)]">Loja:</strong> óculos de
          grau, de sol, infantis e de descanso, suplementos naturais e
          produtos diversos, vendidos direto pelo site (Comprar agora, por Pix
          ou cartão) ou por orçamento confirmado com a equipe.{" "}
          <strong className="text-[var(--text)]">Formação:</strong> cursos
          profissionais e apostilas gratuitos, com o conteúdo completo
          liberado dentro da Minha conta de quem se cadastra; só a emissão do
          diploma é paga, quando houver taxa cadastrada.{" "}
          <strong className="text-[var(--text)]">Rede:</strong> consumidores,
          afiliados e consultores participam com link e código de indicação
          próprios, e consultores com kit ativo têm a própria loja dentro da
          rede.
        </p>
      </Section>
      <Section title="Como a rede funciona">
        <p>
          Quem se cadastra por um link ou código de indicação entra na rede de
          quem indicou, com numeração sequencial própria (Meu Afiliado 1, 2,
          3…, Meu Consultor 1, 2, 3…). As comissões são calculadas apenas
          sobre vendas reais de produtos e kits feitas pela rede, pelos
          percentuais definidos pelos donos da RCI no Escritório — sem venda
          real, não há comissão, e participar da rede não é promessa de renda:
          os ganhos dependem das vendas efetivamente realizadas. As regras
          completas estão na página Rede e nos{" "}
          <PageTextLink page="termos" onGoPage={nav.onGoPage}>
            Termos de Uso
          </PageTextLink>
          , e a conduta
          esperada de quem indica e vende está no Código de Ética.
        </p>
        <p>
          <button
            type="button"
            onClick={onGoEthics}
            className={linkCls}
          >
            Ler o Código de Ética do consultor e do afiliado
          </button>
        </p>
      </Section>
      <Section title="Nossos compromissos">
        <p>
          Preços e informações verdadeiros, iguais aos da vitrine; nenhum
          produto, curso ou kit é vendido com promessa de ganho; os direitos
          de quem compra seguem o Código de Defesa do Consumidor (Lei nº
          8.078/1990), com arrependimento em até 7 dias nas compras pelo site;
          e os dados pessoais são tratados conforme a LGPD (Lei nº
          13.709/2018), como explica a{" "}
          <PageTextLink page="privacidade" onGoPage={nav.onGoPage}>
            Política de Privacidade
          </PageTextLink>
          . A RCI recebe
          por Pix e por cartão — não trabalha com boleto bancário.
        </p>
      </Section>
      <Section title="Canais oficiais">
        <CompanyLine company={company} />
        <p>
          Estes são os canais oficiais da RCI. Cobranças verdadeiras da RCI
          chegam apenas do e-mail oficial abaixo e aparecem na sua Minha
          conta; desconfie de qualquer cobrança, código ou promessa que venha
          de outro endereço ou número, e confirme aqui antes de pagar:
        </p>
        {company.supportHours && (
          <p>Horário de atendimento: {company.supportHours}.</p>
        )}
        <ContactBlock company={company} />
        <p>
          Dúvidas sobre compras, cadastro, cursos e a rede estão respondidas
          na{" "}
          <button
            type="button"
            onClick={nav.onGoHelp}
            className={linkCls}
          >
            Central de Ajuda
          </button>
          . Para participar, veja como funciona em{" "}
          <button
            type="button"
            onClick={nav.onGoSejaConsultor}
            className={linkCls}
          >
            Seja Consultor
          </button>{" "}
          e na página{" "}
          <button
            type="button"
            onClick={nav.onGoNetwork}
            className={linkCls}
          >
            Rede
          </button>
          .
        </p>
        <p>
          <button
            type="button"
            onClick={onGoRegister}
            className={linkCls}
          >
            Fazer cadastro na RCI
          </button>
        </p>
      </Section>
      <RelatedPages current="quem-somos" onGoPage={nav.onGoPage} />
    </PageShell>
  );
}

export function EticaPage({
  company,
  onBack,
  nav,
}: {
  company: CompanyInfo;
  onBack: () => void;
  nav: OfficialNav;
}) {
  return (
    <PageShell
      title="Código de Ética do consultor e do afiliado"
      intro="As regras de conduta de quem indica e vende na rede RCI. Elas valem para afiliados e consultores em qualquer canal — conversa, rede social, grupo ou atendimento — e protegem os clientes, a rede e o próprio consultor."
      toc={["1. O compromisso", "2. O que você pode fazer", "3. O que você não pode prometer", "4. Comissão só sobre venda real", "5. Preços e informações verdadeiras", "6. Respeito e dados das pessoas", "7. Se as regras forem descumpridas"]}
      onBack={onBack}
    >
      <Section title="1. O compromisso">
        <p>
          Quem participa da rede RCI como afiliado ou consultor representa a
          rede diante de clientes e de novas pessoas. O compromisso é simples:
          indicar e vender com honestidade, usando somente as informações
          oficiais do site, e nunca transformar a participação na rede em
          promessa de ganho para atrair cadastros.
        </p>
      </Section>
      <Section title="2. O que você pode fazer">
        <p>
          Divulgar os produtos da vitrine com os preços reais publicados no
          site; compartilhar o seu link e o seu código de indicação; ajudar as
          pessoas a fazer o cadastro e a comprar; apresentar os cursos
          gratuitos da RCI; atender bem quem você indicou e acompanhar o
          pedido até a entrega; e indicar também negócios e empresas (B2B),
          conforme a explicação da página Rede. O consultor com kit ativo pode
          ainda divulgar a própria loja dentro da rede, com o link dela.
        </p>
      </Section>
      <Section title="3. O que você não pode prometer">
        <p>
          É proibido prometer renda, salário, ganho fixo ou enriquecimento a
          quem entrar na rede; prometer comissão sem venda real por trás;
          garantir resultado de produto ou de curso (como cura, emagrecimento
          ou emprego); anunciar preço, desconto, prazo, estoque ou condição
          que a RCI não tenha publicado; e dizer que a participação na rede é
          emprego ou sociedade com a RCI. Quem entra na rede entra sabendo que
          eventuais ganhos dependem das vendas efetivamente realizadas.
        </p>
      </Section>
      <Section title="4. Comissão só sobre venda real">
        <p>
          Comissão nasce apenas de venda real — compra de produto ou de kit
          feita de verdade e registrada no Escritório da RCI — calculada pelos
          percentuais definidos pelos donos no Escritório e mostrados na área
          de cada participante. Cadastro sozinho não gera comissão, e é
          proibido registrar ou simular venda que não aconteceu, comprar em
          nome de terceiros para fabricar comissão ou prometer devolução de
          parte da comissão para fechar venda.
        </p>
      </Section>
      <Section title="5. Preços e informações verdadeiras">
        <p>
          Só vale o que está no site: preço da vitrine, formas de pagamento
          (Pix e cartão — a RCI não trabalha com boleto) e as regras das
          páginas oficiais. Não receba pagamento de cliente na sua conta
          pessoal como se fosse pagamento à RCI: as cobranças oficiais são
          geradas pelo site e enviadas do e-mail oficial da RCI. Não use o
          nome, a logo ou canais que pareçam ser os canais oficiais da RCI
          para divulgar por conta própria, e não fale em nome da empresa além
          do que está publicado neste site.
        </p>
      </Section>
      <Section title="6. Respeito e dados das pessoas">
        <p>
          Trate os dados de quem você indicar com cuidado, conforme a LGPD
          (Lei nº 13.709/2018): nunca peça a senha da conta de outra pessoa,
          não compartilhe telefone, CPF ou endereço de clientes, e use os
          contatos apenas para o atendimento relacionado à RCI. Respeite quem
          não quiser participar ou comprar — insistência, pressão e mensagens
          em massa não combinam com a rede.
        </p>
      </Section>
      <Section title="7. Se as regras forem descumpridas">
        <p>
          Quem descumprir este código pode ter a participação na rede suspensa
          e o acesso às áreas do site bloqueado, conforme os{" "}
          <PageTextLink page="termos" onGoPage={nav.onGoPage}>
            Termos de Uso
          </PageTextLink>
          , e
          as comissões geradas por vendas simuladas ou por promessas proibidas
          podem ser canceladas. Dúvidas sobre o que pode ou não pode ser dito
          ou prometido: pergunte antes pelos canais oficiais.
        </p>
        <ContactBlock company={company} />
      </Section>
      <RelatedPages current="etica" onGoPage={nav.onGoPage} />
    </PageShell>
  );
}

export function PagamentosPage({
  company,
  onBack,
  nav,
}: {
  company: CompanyInfo;
  onBack: () => void;
  nav: OfficialNav;
}) {
  return (
    <PageShell
      title="Pagamentos e entregas"
      intro="Como você paga e como recebe suas compras na RCI: compra direta pelo site ou orçamento confirmado, sempre sem boleto."
      toc={["Resumo rápido", "1. Formas de pagamento", "2. Compra direta e orçamento", "3. Entrega e retirada", "4. Dúvidas sobre uma cobrança"]}
      onBack={onBack}
    >
      <Section title="Resumo rápido">
        <p>
          A RCI recebe por Pix e por cartão — não trabalha com boleto. Na
          compra direta, a cobrança nasce na hora: no Pix, o QR Code e o
          código copia e cola aparecem na tela, e a cobrança também chega no
          seu e-mail e fica na sua Minha conta. No orçamento, nada é cobrado
          antes de a RCI confirmar produtos, valores e entrega com você.
          Frete nunca é cobrado sem a sua confirmação.
        </p>
      </Section>
      <Section title="1. Formas de pagamento">
        <p>
          <strong className="text-[var(--text)]">Pix:</strong> na compra
          direta, o QR Code e o código copia e cola aparecem na própria tela
          de compra; a cobrança também chega no seu e-mail e fica na sua
          Minha conta, gerada a partir da chave Pix da RCI, no valor da
          compra. Antes de confirmar no seu banco, confira o nome do
          recebedor.
        </p>
        <p>
          <strong className="text-[var(--text)]">Cartão:</strong> a cobrança
          por cartão é enviada por e-mail para você concluir o pagamento com a
          RCI. <strong className="text-[var(--text)]">Boleto:</strong> a RCI
          não trabalha com boleto bancário.
        </p>
        <p>
          Compras maiores podem ser divididas em parcelas mensais quando a RCI
          gerar a cobrança parcelada: cada parcela tem seu próprio vencimento,
          QR Code e e-mail.
        </p>
      </Section>
      <Section title="2. Compra direta e orçamento">
        <p>
          Em Comprar agora, a cobrança é gerada na hora, pelos preços da
          vitrine: no Pix, o QR Code e o código copia e cola aparecem na
          própria tela de compra, e a cobrança também vai para o seu e-mail e
          para a sua Minha conta. No pedido de orçamento, a RCI confirma com
          você os produtos, os valores, o estoque e a entrega antes de gerar
          qualquer cobrança.
        </p>
      </Section>
      <Section title="3. Entrega e retirada">
        <p>
          No pedido de orçamento você indica se prefere consultar entrega ou
          retirada. Na compra direta, a entrega ou a retirada é combinada com
          você no atendimento logo após a compra. O prazo, o custo do frete
          (quando houver) e o local de retirada são sempre combinados com
          você — nenhum frete é cobrado sem a sua confirmação.
        </p>
      </Section>
      <Section title="4. Dúvidas sobre uma cobrança">
        <p>
          Se receber uma cobrança que não reconhece, não pague e fale com a
          RCI pelo e-mail oficial ou pelo WhatsApp:
        </p>
        <ContactBlock company={company} />
        <p>
          Se a compra não servir ou vier com problema, seus direitos de
          troca, devolução e reembolso estão em{" "}
          <PageTextLink page="trocas" onGoPage={nav.onGoPage}>
            Trocas, devoluções e reembolsos
          </PageTextLink>
          .
        </p>
      </Section>
      <RelatedPages current="pagamentos" onGoPage={nav.onGoPage} />
    </PageShell>
  );
}
