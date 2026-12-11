import { secTitleCls, chipStrongCls, heroBtnCls, leadCls, boldTitleCls, dimTextCls, dimText3Cls } from "./lib";
import {
  ArrowRight,
  Check,
  Crown,
  GraduationCap,
  Handshake,
  Minus,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";

const card =
  "rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm";
const h2cls = "font-display text-2xl font-extrabold text-[var(--text)] sm:text-3xl";
const eyebrow =
  "text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold)]";

const STEPS: {
  n: number;
  Icon: typeof UserPlus;
  title: string;
  text: string;
}[] = [
  {
    n: 1,
    Icon: UserPlus,
    title: "Cadastrar",
    text: "O cadastro é gratuito e tem 3 etapas rápidas: perfil e dados, endereço e contrato. Escolha o perfil Consultor, diga o tipo de loja que você quer (óculos, suplementos, diversos ou completa) e, se alguém te indicou, informe o código dessa pessoa — o site confere o código na hora e você entra na árvore dela, com o seu número. Sem código, você entra direto na rede da RCI.",
  },
  {
    n: 2,
    Icon: Package,
    title: "Escolher o kit",
    text: "No próprio cadastro você escolhe o kit de consultor que pretende comprar, entre os kits publicados pela RCI. O kit entra como pendente: a equipe confirma a compra com você — o pagamento é por Pix ou cartão, a RCI não trabalha com boleto — e ativa o seu kit. Sem kit ativo, você participa da rede como afiliado.",
  },
  {
    n: 3,
    Icon: GraduationCap,
    title: "Treinar",
    text: "Com o cadastro feito, os cursos e apostilas da RCI ficam liberados para você dentro da Minha conta. Todos os cursos são gratuitos: você não paga nada para estudar. Quem conclui um curso paga só a emissão do diploma, no valor cadastrado pela RCI.",
  },
  {
    n: 4,
    Icon: TrendingUp,
    title: "Vender",
    text: "Com o kit ativo, a sua loja é publicada na página de Consultores, com os produtos da RCI do tipo que você escolheu, e você cuida do nome e da apresentação dela em Minha conta. As vendas de kits e produtos são registradas no Escritório e geram as comissões pelas regras da árvore — sem venda real, não há comissão.",
  },
];

const PICKER: {
  Icon: typeof ShoppingBag;
  name: string;
  line: string;
  button: string;
}[] = [
  {
    Icon: ShoppingBag,
    name: "Consumidor Inteligente",
    line: "Só quer comprar na loja e estudar nos cursos gratuitos, sem participar das comissões da rede.",
    button: "Cadastrar como Consumidor",
  },
  {
    Icon: Users,
    name: "Afiliado",
    line: "Quer indicar pessoas e negócios com o próprio link e ganhar comissão das indicações, sem kit e sem loja.",
    button: "Cadastrar como Afiliado",
  },
  {
    Icon: Store,
    name: "Consultor",
    line: "Quer vender com a própria loja no site: compra o kit, indica, vende e monta a própria rede.",
    button: "Cadastrar como Consultor",
  },
];

type Cell = { mark: "yes" | "no" | "text"; text: string };
const yes = (text: string): Cell => ({ mark: "yes", text });
const no = (text: string): Cell => ({ mark: "no", text });
const plain = (text: string): Cell => ({ mark: "text", text });

const COMPARE: { label: string; cells: [Cell, Cell, Cell] }[] = [
  {
    label: "Cadastro",
    cells: [plain("Gratuito"), plain("Gratuito"), plain("Gratuito")],
  },
  {
    label: "Compra na loja e acompanha pedidos e cobranças na Minha conta",
    cells: [yes("Sim"), yes("Sim"), yes("Sim")],
  },
  {
    label: "Cursos e apostilas gratuitos liberados na Minha conta",
    cells: [yes("Sim"), yes("Sim"), yes("Sim")],
  },
  {
    label: "Código e link de indicação próprios",
    cells: [yes("Sim"), yes("Sim"), yes("Sim")],
  },
  {
    label: "Recebe comissão da rede",
    cells: [
      no("Não recebe"),
      yes("Sim — das indicações diretas e das vendas"),
      yes("Sim — igual ao afiliado, e das vendas da própria loja"),
    ],
  },
  {
    label: "Loja própria publicada no site",
    cells: [no("Não tem"), no("Não tem"), yes("Sim, com o kit ativo")],
  },
  {
    label: "Precisa comprar kit",
    cells: [no("Não"), no("Não"), yes("Sim, para ter a loja")],
  },
  {
    label: "Negócios (B2B)",
    cells: [
      no("Não recebe comissão"),
      yes("Indica o contato e ganha se o negócio fechar contrato"),
      yes("Prospecta, apresenta, ajuda a configurar e cadastra outros consultores"),
    ],
  },
];

const ROLES: {
  Icon: typeof ShoppingBag;
  name: string;
  intro: string;
  yes: string[];
  no: string[];
}[] = [
  {
    Icon: ShoppingBag,
    name: "Consumidor Inteligente",
    intro:
      "Quem entra na RCI para comprar e estudar, sem participar das comissões da rede. É o perfil de quem só quer aproveitar a loja e os cursos.",
    yes: [
      "Cadastro gratuito, sem kit e sem loja",
      "Compra na loja e acompanha pedidos e cobranças em Minha conta",
      "Cursos e apostilas gratuitos liberados — só a emissão do diploma é paga",
      "Recebe um código de indicação próprio para convidar quem quiser",
    ],
    no: [
      "Não recebe comissões da rede — para indicar e ganhar comissão, o perfil é o Afiliado",
    ],
  },
  {
    Icon: Users,
    name: "Afiliado",
    intro:
      "Quem divulga a RCI e constrói a própria rede, sem comprar kit e sem loja. É também como o consultor aparece na rede enquanto o kit dele não é ativado.",
    yes: [
      "Cadastro gratuito, sem kit",
      "Código e link de indicação próprios",
      "Ganha sobre as indicações diretas e as vendas que faz",
      "Pode ter outros afiliados abaixo de si na árvore",
      "Área própria em Minha conta: indicações, rede e comissões",
    ],
    no: ["Não tem loja própria", "Não entra no Escritório"],
  },
  {
    Icon: Store,
    name: "Consultor",
    intro:
      "Quem vende com loja própria. Compra o kit, tem a loja publicada aqui no site e trabalha a venda de perto — inclusive cadastrando negócios (B2B).",
    yes: [
      "Tudo o que o afiliado faz: indica, ganha sobre indicações diretas e vendas",
      "Compra o kit por Pix ou cartão e, com o kit ativo, ganha a loja própria",
      "Loja de óculos, suplementos, diversos ou completa, com os produtos da RCI",
      "Cuida da própria loja em Minha conta",
      "No B2B: prospecta, apresenta o serviço, ajuda a configurar e cadastra outros consultores",
    ],
    no: ["Não entra no Escritório"],
  },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Preciso pagar para me cadastrar?",
    a: "Não. O cadastro é gratuito, como Consumidor Inteligente, como Afiliado ou como Consultor. O afiliado não compra kit nem mantém loja; o consultor só paga se decidir comprar um kit para ter a própria loja.",
  },
  {
    q: "Só quero comprar e estudar, sem participar da rede. Posso?",
    a: "Pode: escolha o perfil Consumidor Inteligente no cadastro. Você compra na loja, acompanha pedidos e cobranças em Minha conta e estuda nos cursos e apostilas gratuitos. O consumidor recebe um código de indicação próprio para convidar quem quiser, mas não recebe comissões da rede — para indicar e ganhar comissão, o perfil é o Afiliado.",
  },
  {
    q: "Preciso de um código de indicação para me cadastrar?",
    a: "Não é obrigatório. Se alguém te indicou, informe o código dessa pessoa no cadastro: o site confere o código na hora, mostra quem te indicou e você entra na árvore dela, com o seu número na rede dela (Meu Afiliado 1, 2, 3… ou Meu Consultor 1, 2, 3…, conforme o seu perfil). Sem código nenhum, você conclui o cadastro direto na rede da RCI, sem um responsável individual. Com um código errado, o cadastro não conclui — é a garantia de que ninguém entra na rede de outra pessoa por engano.",
  },
  {
    q: "Quanto custa o kit de consultor?",
    a: "Os kits reais são cadastrados pelos donos no Escritório e aparecem, com o preço de cada um, na página de Consultores. Enquanto nenhum kit estiver publicado, nenhum preço é anunciado aqui — o valor que vale é o do kit publicado, escolhido por você no cadastro.",
  },
  {
    q: "O que acontece depois que eu escolho o kit?",
    a: "O kit entra como pendente. A equipe da RCI confirma a compra com você — o pagamento é por Pix ou cartão, a RCI não trabalha com boleto — e ativa o kit. Com o kit ativo e a loja publicada, ela aparece na página de Consultores. Enquanto isso não acontece, você aparece na rede como afiliado.",
  },
  {
    q: "E se eu não quiser comprar kit nenhum?",
    a: "Sem problema: você participa como afiliado. Indica pessoas com o seu código, acompanha sua rede e suas comissões em Minha conta e ganha sobre as suas indicações diretas e vendas, pelas mesmas regras da árvore.",
  },
  {
    q: "Os cursos de treinamento são pagos?",
    a: "Não. Todos os cursos da RCI são gratuitos e ficam liberados dentro da Minha conta depois do cadastro. Quem conclui um curso paga só a emissão do diploma, no valor cadastrado pela RCI — esse é o único custo de um curso.",
  },
  {
    q: "Quais são os percentuais das comissões?",
    a: "Eles ainda serão definidos pelos donos e ficam guardados no Escritório, em Rede e comissões. Enquanto estiverem a definir, as vendas são registradas, mas nenhuma comissão é gerada — e nenhum percentual é prometido nesta página.",
  },
  {
    q: "Ser consultor é uma garantia de renda?",
    a: "Não. Participar da rede não é emprego nem promessa de ganho. As comissões nascem só de vendas reais de kits e produtos feitas pela rede e registradas no Escritório: sem venda, não há comissão.",
  },
  {
    q: "A RCI aceita boleto?",
    a: "Não. A RCI trabalha só com Pix e cartão: a compra do kit, as cobranças e as compras da loja são pagas por Pix (com QR Code e código copia e cola) ou no cartão, combinando com a RCI. Nenhum boleto é gerado pelo site.",
  },
  {
    q: "Depois do cadastro, onde acompanho tudo?",
    a: "Na Minha conta, com o seu e-mail e a sua senha. É lá que ficam os cursos e apostilas liberados para você, as suas cobranças em aberto e o seu código e link de indicação. Quem é afiliado ou consultor acompanha lá também a própria rede, o seu número nela e as suas comissões — e o consultor cuida da própria loja, do nome e da apresentação dela.",
  },
  {
    q: "Posso cadastrar negócios e empresas (B2B), e não só pessoas?",
    a: "Pode. A rede também cadastra outros negócios — maquininhas de pagamento, plataformas digitais, seguros e telecomunicações, por exemplo. O afiliado apenas envia o link ou indica o contato comercial e ganha comissão se o negócio fechar contrato; o consultor faz a prospecção ativa, apresenta o serviço, ajuda o estabelecimento a configurar e pode cadastrar outros consultores. Para indicar, use o formulário “Indicar um negócio agora” na seção Negócios (B2B) da página Rede: a indicação cai no Escritório para acompanhamento e quem indicou vê a situação em Minha conta, em “Minhas indicações de negócios”.",
  },
];

export function SejaConsultor({
  onGoRegister,
  onGoNetwork,
  onGoStores,
}: {
  onGoRegister: () => void;
  onGoNetwork: () => void;
  onGoStores: () => void;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className={eyebrow}>Seja Consultor</p>
      <h1 className={h2cls}>Como funciona ser consultor na RCI</h1>
      <p className={leadCls}>
        O consultor é quem vende com a própria loja dentro da RCI: ele se
        cadastra, compra um kit, se prepara com os cursos gratuitos e vende os
        produtos da RCI na loja dele. São quatro passos, sem atalho e sem
        promessa de renda — comissão só existe quando há venda de verdade.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onGoRegister}
          className="flex items-center gap-2 bg-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--accent-text)]"
        >
          Fazer meu cadastro gratuito <ArrowRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onGoStores}
          className="border-2 border-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--text)]"
        >
          Ver os kits e as lojas dos consultores
        </button>
      </div>

      {/* Menu da página: fixo sob o cabeçalho e na MESMA ordem das seções. */}
      <div className="sticky top-[60px] z-30 -mx-4 mt-4 bg-[var(--bg)]/95 px-4 py-2 backdrop-blur">
        <nav aria-label="Nesta página" className="flex flex-wrap gap-1.5">
          {[
            { href: "#passos", label: "Os 4 passos" },
            { href: "#papeis-consultor", label: "Qual perfil é o seu?" },
            { href: "#b2b-resumo", label: "Negócios (B2B)" },
            { href: "#faq-consultor", label: "Perguntas frequentes" },
          ].map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={chipStrongCls}
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Os 4 passos */}
      <section id="passos" aria-labelledby="passos-title" className="mt-6 scroll-mt-40">
        <h2 id="passos-title" className="sr-only">Os 4 passos</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ n, Icon, title, text }) => (
            <li key={n} className={card}>
              <p className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-display text-lg font-extrabold text-[var(--accent-text)]">
                  {n}
                </span>
                <span className={secTitleCls}>
                  <Icon size={20} aria-hidden="true" className="text-[var(--gold)]" />
                  {title}
                </span>
              </p>
              <p className={dimText3Cls}>{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoRegister}
            className="flex items-center gap-2 bg-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--accent-text)]"
          >
            Começar meu cadastro <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onGoStores}
            className="border-2 border-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--text)]"
          >
            Ver os kits e as lojas dos consultores
          </button>
        </div>
      </section>

      {/* Qual perfil é o seu + comparação dos três perfis */}
      <section id="papeis-consultor" aria-labelledby="papeis-consultor-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Quem é quem</p>
        <h2 id="papeis-consultor-title" className={h2cls}>Consumidor, Afiliado ou Consultor: qual é o seu perfil?</h2>
        <p className={leadCls}>
          Todo mundo entra pelo mesmo cadastro gratuito, em 3 etapas — o que
          muda é o perfil que você escolhe nele. Os três perfis fazem parte da
          mesma rede; a diferença é o que você quer fazer na RCI: comprar e
          estudar, indicar e ganhar comissão, ou vender com a própria loja.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {PICKER.map(({ Icon, name, line, button }) => (
            <article key={name} className={`${card} flex flex-col`}>
              <p className={secTitleCls}>
                <Icon size={20} aria-hidden="true" className="text-[var(--gold)]" /> {name}
              </p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--dim)]">{line}</p>
              <button
                type="button"
                onClick={onGoRegister}
                className="mt-4 flex items-center justify-center gap-2 border-2 border-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
              >
                {button} <ArrowRight size={16} aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--dim)]">
          O botão leva ao cadastro: é lá, na primeira etapa, que você marca o
          perfil escolhido. Dá para ler tudo com calma antes — o cadastro só
          vale quando você confirma na última etapa.
        </p>

        {/* Comparação lado a lado (celular: versão empilhada, logo abaixo) */}
        <div className="mt-6 hidden overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface)] shadow-sm sm:block">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">
              Comparação entre Consumidor Inteligente, Afiliado e Consultor na RCI
            </caption>
            <thead>
              <tr className="bg-[var(--surface-alt)]">
                <th scope="col" className="px-3 py-3 font-display font-bold text-[var(--text)] sm:px-4">
                  <span className="sr-only">Característica</span>
                </th>
                <th scope="col" className="px-3 py-3 font-display font-bold text-[var(--text)] sm:px-4">Consumidor</th>
                <th scope="col" className="px-3 py-3 font-display font-bold text-[var(--text)] sm:px-4">Afiliado</th>
                <th scope="col" className="px-3 py-3 font-display font-bold text-[var(--text)] sm:px-4">Consultor</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((row) => (
                <tr key={row.label} className="border-t border-[var(--border)] align-top">
                  <th scope="row" className="px-3 py-3 font-semibold text-[var(--text)] sm:px-4">
                    {row.label}
                  </th>
                  {row.cells.map((cell, i) => (
                    <td key={i} className="px-3 py-3 text-[var(--dim)] sm:px-4">
                      <span className="flex items-start gap-1.5">
                        {cell.mark === "yes" && (
                          <Check size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ok)]" />
                        )}
                        {cell.mark === "no" && (
                          <Minus size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
                        )}
                        <span>{cell.text}</span>
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Comparação empilhada, só no celular */}
        <div className="mt-6 space-y-3 sm:hidden" aria-label="Comparação entre Consumidor Inteligente, Afiliado e Consultor">
          {COMPARE.map((row) => (
            <div key={row.label} className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
              <p className={boldTitleCls}>{row.label}</p>
              <dl className="mt-2 space-y-1.5 text-sm">
                {(["Consumidor", "Afiliado", "Consultor"] as const).map((name, i) => {
                  const cell = row.cells[i];
                  if (!cell) return null;
                  return (
                    <div key={name} className="flex items-start gap-2">
                      <dt className="w-24 shrink-0 font-semibold text-[var(--text)]">{name}:</dt>
                      <dd className="flex items-start gap-1.5 text-[var(--dim)]">
                        {cell.mark === "yes" && (
                          <Check size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ok)]" />
                        )}
                        {cell.mark === "no" && (
                          <Minus size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
                        )}
                        <span>{cell.text}</span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--dim)]">
          Nos três perfis, quem conclui um curso paga só a emissão do diploma,
          no valor cadastrado pela RCI — o curso em si é gratuito para todo
          mundo.
        </p>

        {/* Detalhe de cada perfil */}
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {ROLES.map(({ Icon, name, intro, yes, no }) => (
            <article key={name} className={card}>
              <p className={secTitleCls}>
                <Icon size={20} aria-hidden="true" className="text-[var(--gold)]" /> {name}
              </p>
              <p className={dimTextCls}>{intro}</p>
              <ul className="mt-3 space-y-1.5 text-sm text-[var(--text)]">
                {yes.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ok)]" />
                    <span>{item}</span>
                  </li>
                ))}
                {no.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[var(--dim)]">
                    <Minus size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {/* E os donos? */}
        <p className="mt-4 flex items-start gap-2 bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]">
          <Crown size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            <strong>E os donos?</strong> Quem administra a RCI são os donos, no
            plural — não existe um dono único, e só eles entram no Escritório,
            onde cuidam de produtos, kits, cursos, cobranças e cadastros e
            definem os percentuais das comissões. Novo dono não se cadastra
            pelo site: é cadastrado por um dono, dentro do Escritório, só pelo
            e-mail. O dono ganha sobre os resultados da árvore inteira e sobre
            os produtos vendidos na loja, mas não ganha comissão sobre as
            próprias indicações.
          </span>
        </p>
        <p className="mt-3 flex items-start gap-2 bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]">
          <Handshake size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            Os percentuais de cada comissão ainda serão definidos pelos donos
            e ficam guardados no Escritório, em Rede e comissões. Nenhum
            percentual, valor ou nível é prometido nesta página.
          </span>
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoRegister}
            className="flex items-center gap-2 bg-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--accent-text)]"
          >
            Fazer meu cadastro gratuito <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onGoNetwork}
            className="border-2 border-[var(--accent)] px-5 py-3 font-display font-bold text-[var(--text)]"
          >
            Entender como a rede funciona
          </button>
        </div>
      </section>

      {/* B2B resumido */}
      <section id="b2b-resumo" aria-labelledby="b2b-resumo-title" className={`${card} mt-10 scroll-mt-40`}>
        <p className={eyebrow}>Cadastramento de negócios</p>
        <h2 id="b2b-resumo-title" className="mt-1 font-display text-xl font-extrabold text-[var(--text)] sm:text-2xl">
          A rede também cadastra negócios (B2B)
        </h2>
        <p className={dimTextCls}>
          Além de indicar pessoas, a rede pode cadastrar outros negócios —
          estabelecimentos que passam a usar um serviço parceiro, como{" "}
          <strong className="text-[var(--text)]">maquininhas de pagamento</strong>,{" "}
          <strong className="text-[var(--text)]">plataformas digitais</strong>,{" "}
          <strong className="text-[var(--text)]">seguros</strong> e{" "}
          <strong className="text-[var(--text)]">telecomunicações</strong>. O{" "}
          <strong className="text-[var(--text)]">afiliado</strong> apenas envia
          o link ou indica o contato comercial e ganha comissão se o negócio
          fechar contrato. O{" "}
          <strong className="text-[var(--text)]">consultor</strong> vai além:
          faz a prospecção ativa, apresenta o serviço, ajuda o estabelecimento
          a configurar tudo e pode cadastrar outros consultores para expandir
          a operação. Sem contrato fechado, não há comissão — e os percentuais
          seguem a definir pelos donos.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoNetwork}
            className="border-2 border-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--text)]"
          >
            Ver a explicação completa e indicar um negócio na página Rede
          </button>
          <button
            type="button"
            onClick={onGoRegister}
            className="flex items-center gap-2 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
          >
            Cadastrar para indicar negócios <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Perguntas frequentes */}
      <section id="faq-consultor" aria-labelledby="faq-consultor-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Tire suas dúvidas</p>
        <h2 id="faq-consultor-title" className={h2cls}>Perguntas frequentes</h2>
        <div className="mt-4 space-y-2">
          {FAQ.map((item) => (
            <details key={item.q} className="border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
              <summary className="cursor-pointer font-display font-bold text-[var(--text)]">
                {item.q}
              </summary>
              <p className={dimTextCls}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Chamada final */}
      <section className="mt-10 bg-[var(--accent-deep)] px-6 py-6 text-white">
        <h2 className="font-display text-xl font-extrabold">Pronto para começar?</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">
          O cadastro é gratuito e leva poucos minutos, em 3 etapas. Escolha o
          seu perfil — Consumidor Inteligente, Afiliado ou Consultor — e, se
          for consultor, o tipo da sua loja e o seu kit: a equipe da RCI
          confirma a compra do kit com você antes de qualquer pagamento ser
          concluído.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoRegister}
            className="flex items-center gap-2 bg-[var(--gold-strong)] px-5 py-3 font-display font-bold text-[#231a00]"
          >
            Fazer meu cadastro em 3 etapas <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onGoStores}
            className={heroBtnCls}
          >
            Ver os kits e as lojas dos consultores
          </button>
        </div>
      </section>
    </div>
  );
}
