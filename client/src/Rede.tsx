import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Handshake, Link2, ListOrdered, Sprout, Store, TrendingUp, UserRound } from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api } from "./api";
import type { Actions } from "../../server/src/actions";
import { BUSINESS_TYPE_LABELS, BUSINESS_TYPES, type BusinessType, secTitleCls, chipStrongCls, leadCls, lgTitleCls, dimTextCls, hintCls, dimText3Cls, inputSharedCls, dimSmCls } from "./lib";

const FIELDS = actionFields<typeof Actions>();

const card =
  "rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm";
const h2cls = "font-display text-2xl font-extrabold text-[var(--text)] sm:text-3xl";
const eyebrow =
  "text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold)]";

function TreeBox({
  title,
  sub,
  highlight,
}: {
  title: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "bg-[var(--accent-deep)] px-3 py-3 text-center text-white shadow-md"
          : "border-2 border-[var(--accent)] bg-[var(--surface)] px-3 py-3 text-center shadow-sm"
      }
    >
      <p className={`font-display text-sm font-extrabold sm:text-base ${highlight ? "text-white" : "text-[var(--text)]"}`}>
        {title}
      </p>
      <p className={`text-xs ${highlight ? "text-white/70" : "text-[var(--dim)]"}`}>{sub}</p>
    </div>
  );
}

function Connector() {
  return <div aria-hidden="true" className="mx-auto h-5 w-0.5 bg-[var(--accent)]" />;
}

export function Rede({ onGoRegister }: { onGoRegister: () => void }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className={eyebrow}>Rede de Consumo Inteligente</p>
      <h1 className={h2cls}>A rede da RCI funciona como uma árvore</h1>
      <p className={leadCls}>
        Cada pessoa é o topo da sua própria árvore. Quem ela indica fica logo
        abaixo dela, com um número próprio — Meu Afiliado 1, Meu Afiliado 2,
        Meu Consultor 1, Meu Consultor 2 — e
        quem essas pessoas indicam forma os próximos galhos. As comissões
        sobem pela árvore, conforme as regras abaixo.
      </p>
      {/* Resumo do funcionamento: a mecânica inteira em quatro passos,
          antes dos detalhes. */}
      <ol className="mt-5 grid gap-2 text-sm text-[var(--text)] sm:grid-cols-2 lg:grid-cols-4">
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>1. Cadastro gratuito</strong>
          <span className="block text-[var(--dim)]">
            Você se cadastra como consumidor, afiliado ou consultor — sem
            pagar nada para entrar na rede.
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>2. Link e código próprios</strong>
          <span className="block text-[var(--dim)]">
            Ao se cadastrar, você recebe um código de indicação exclusivo,
            que forma o seu link de indicação.
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>3. Indicados numerados</strong>
          <span className="block text-[var(--dim)]">
            Quem se cadastra pelo seu link entra na sua árvore, com o número
            dele: Meu Afiliado 1, 2, 3… Meu Consultor 1, 2, 3…
          </span>
        </li>
        <li className="bg-[var(--gold-soft)] px-3 py-3">
          <strong>4. Comissão só de venda real</strong>
          <span className="block text-[var(--dim)]">
            Quando alguém da sua rede compra um kit ou produto, a venda é
            registrada no Escritório e a comissão é gerada pelas regras da
            árvore.
          </span>
        </li>
      </ol>
      <p className="mt-4 flex max-w-3xl items-start gap-2 bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]">
        <Handshake size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span>
          <strong>Sem promessa de renda:</strong> participar da rede não é
          emprego nem garantia de ganho. Sem venda real, não há comissão — e
          os percentuais de cada comissão ainda serão definidos pelos donos,
          sem nenhum valor anunciado antes disso.
        </span>
      </p>
      {/* Menu da página: fixo sob o cabeçalho e na MESMA ordem em que as
          seções aparecem na página — a pessoa acha qualquer seção em um toque. */}
      <div className="sticky top-[148px] z-30 -mx-4 mt-4 bg-[var(--bg)]/95 px-4 py-2 backdrop-blur">
        <nav aria-label="Nesta página" className="flex flex-wrap gap-1.5">
          {[
            { href: "#arvore", label: "A árvore" },
            { href: "#papeis", label: "Os três papéis" },
            { href: "#indicacao", label: "Indicação e numeração" },
            { href: "#regras", label: "Regras da árvore" },
            { href: "#ganhos", label: "Como cada um ganha" },
            { href: "#carreira", label: "Plano de carreira" },
            { href: "#negocios", label: "Negócios (B2B)" },
            { href: "#duvidas", label: "Perguntas frequentes" },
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

      {/* Desenho 1 — a árvore, com um exemplo completo de pessoas.
          Os nomes são fictícios e servem só para ilustrar o funcionamento:
          na conta de cada um, a árvore mostra as pessoas reais da rede
          dele, com os números gravados no cadastro. */}
      <section id="arvore" aria-labelledby="arvore-desenho" className={`${card} mt-6 scroll-mt-40`}>
        <h2 id="arvore-desenho" className={secTitleCls}>
          <Sprout size={20} aria-hidden="true" /> Exemplo de árvore: como ela se forma
        </h2>
        <p className={dimTextCls}>
          Imagine que <strong className="text-[var(--text)]">você</strong> é o
          topo da árvore abaixo. Os nomes são fictícios — é só um exemplo
          para enxergar o desenho. Na sua conta, quem aparece é a sua rede
          de verdade, com os números de cada um.
        </p>
        <div className="mx-auto mt-5 max-w-2xl">
          <TreeBox title="Você" sub="o topo da sua árvore" highlight />
          <Connector />
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <TreeBox title="Ana" sub="Meu Consultor 1 · indicada por você" />
            <TreeBox title="Bruno" sub="Meu Afiliado 1 · indicado por você" />
            <TreeBox title="Carla" sub="Meu Afiliado 2 · indicada por você" />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div>
              <Connector />
              <TreeBox title="Diego" sub="Meu Afiliado 1 da Ana" />
            </div>
            <div>
              <Connector />
              <TreeBox title="Elisa" sub="Meu Consumidor 1 do Bruno" />
            </div>
            <div>
              <Connector />
              <TreeBox title="Fábio" sub="Meu Consultor 1 da Carla · kit ativo, loja própria" />
            </div>
          </div>
        </div>
        <h3 className="mt-6 font-display text-base font-bold text-[var(--text)]">
          Como ler este exemplo
        </h3>
        <ol className="mt-3 grid gap-2 text-sm text-[var(--text)] sm:grid-cols-3">
          <li className="bg-[var(--gold-soft)] px-3 py-2.5">
            <strong>1. A linha liga quem indicou.</strong>{" "}
            <span className="text-[var(--dim)]">
              Ana, Bruno e Carla se cadastraram pelo seu link e entraram logo
              abaixo de você, cada um com o número dele.
            </span>
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-2.5">
            <strong>2. O número é de quem indicou.</strong>{" "}
            <span className="text-[var(--dim)]">
              Ana é a sua Consultor 1 — mas o Diego é o Afiliado 1{" "}
              <em>dela</em>: a contagem da Ana é separada da sua, e a árvore
              continua crescendo para baixo.
            </span>
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-2.5">
            <strong>3. Compra de verdade gera comissão.</strong>{" "}
            <span className="text-[var(--dim)]">
              Quando alguém da árvore compra um kit ou produto, a venda é
              registrada no Escritório e as comissões sobem pela árvore,
              pelas regras da seção “Como cada um ganha”.
            </span>
          </li>
        </ol>
      </section>

      {/* Papéis */}
      <section id="papeis" aria-labelledby="papeis-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Quem é quem</p>
        <h2 id="papeis-title" className={h2cls}>Os três papéis da rede</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article className={card}>
            <p className={secTitleCls}>
              <Crown size={20} aria-hidden="true" className="text-[var(--gold)]" /> Donos
            </p>
            <p className={dimTextCls}>
              São os donos, no plural — não existe um dono único no
              aplicativo. Eles cuidam de toda a gestão no Escritório:
              produtos, cursos e apostilas, cobranças por Pix e cartão,
              cadastros, orçamentos, comissões e a rede inteira. Novo dono é
              cadastrado por um dono, dentro do Escritório, só pelo e-mail: o
              site envia o código dele para esse e-mail, e ele entra com
              e-mail e código — o código não expira.
            </p>
          </article>
          <article className={card}>
            <p className={secTitleCls}>
              <UserRound size={20} aria-hidden="true" className="text-[var(--gold)]" /> Afiliados
            </p>
            <p className={dimTextCls}>
              Divulgam a RCI e constroem a própria rede, sem entrar no
              Escritório. A área deles é a Minha conta: código e link de
              indicação, indicados com o número de cada um, rede, comissões,
              orçamentos, vendas e cursos. Só veem o que é deles — nada de
              outras pessoas. Na árvore, um afiliado pode ter outros afiliados
              abaixo dele.
            </p>
          </article>
          <article className={card}>
            <p className={secTitleCls}>
              <Store size={20} aria-hidden="true" className="text-[var(--gold)]" /> Consultores
            </p>
            <p className={dimTextCls}>
              Vendem com loja própria. O consultor compra um{" "}
              <strong className="text-[var(--text)]">kit da RCI</strong> e, com
              o kit ativado pela equipe, ganha a{" "}
              <strong className="text-[var(--text)]">própria loja aqui no site</strong> —
              de óculos, de suplementos, de diversos ou completa — e cuida
              dela em Minha conta. Na árvore, entra como Meu Consultor 1, 2,
              3… de quem o indicou. Sem kit ativo, participa como afiliado;
              com o kit ativo, tem as mesmas comissões do afiliado, mais as
              vendas da loja dele.
            </p>
          </article>
        </div>
      </section>

      {/* Indicação e numeração */}
      <section id="indicacao" className="mt-10 grid scroll-mt-40 gap-4 lg:grid-cols-2">
        <article className={card}>
          <h2 className={secTitleCls}>
            <Link2 size={20} aria-hidden="true" className="text-[var(--gold)]" /> Link de indicação e comissões, passo a passo
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--dim)]">
            <li>Cada dono, afiliado e consultor já cadastrado tem um <strong className="text-[var(--text)]">código de indicação próprio e exclusivo</strong> — é ele que forma o link de indicação da pessoa.</li>
            <li>A pessoa clica no link (ou informa o código no cadastro), se cadastra na RCI por ele e entra automaticamente na árvore de quem indicou.</li>
            <li>Quando ela compra um kit ou um produto, a venda é registrada no Escritório e a comissão aparece no painel de quem indicou, com o valor da venda e a situação do pagamento.</li>
            <li>Sem o link ou o código, não há como saber quem indicou — por isso ele é a base de todo o sistema.</li>
          </ol>
          <button type="button" onClick={onGoRegister} className="mt-4 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]">
            Fazer meu cadastro
          </button>
        </article>
        <article className={card}>
          <h2 className={secTitleCls}>
            <ListOrdered size={20} aria-hidden="true" className="text-[var(--gold)]" /> Numeração de cada rede
          </h2>
          <p className={dimText3Cls}>
            Cada pessoa que se cadastra pelo link de alguém ganha um número, na
            ordem em que chegou, separado por tipo, dentro da rede de quem
            indicou:
          </p>
          <ul className="mt-3 space-y-1.5 text-sm font-semibold text-[var(--text)]">
            <li className="bg-[var(--gold-soft)] px-3 py-2">Meu Afiliado 1 · Meu Afiliado 2 · Meu Afiliado 3…</li>
            <li className="bg-[var(--gold-soft)] px-3 py-2">Meu Consultor 1 · Meu Consultor 2 · Meu Consultor 3…</li>
            <li className="bg-[var(--gold-soft)] px-3 py-2">Meu Consumidor 1 · Meu Consumidor 2 · Meu Consumidor 3…</li>
          </ul>
          <p className={dimText3Cls}>
            Todo cadastro tem um código de indicação próprio — inclusive o de
            consumidor: quem se cadastra pelo código de um consumidor entra na
            rede dele com o número de consumidor, e o que essa pessoa indicar
            continua a árvore a partir dela.
          </p>
          <p className={dimText3Cls}>
            A contagem é de cada um: o seu Meu Afiliado 1 não é o Meu Afiliado 1
            de outra pessoa. É esse número que aparece no painel de quem
            indicou e no Escritório.
          </p>
        </article>
      </section>

      {/* Numeração na prática: a ordem de chegada pelo seu link é o que
          vira o número de cada um, em contagens separadas por tipo. */}
      <article className={`${card} mt-4`}>
        <h2 className={secTitleCls}>
          <ListOrdered size={20} aria-hidden="true" className="text-[var(--gold)]" /> A numeração na prática — ordem de chegada
        </h2>
        <p className={dimText3Cls}>
          Seguindo o exemplo da árvore acima, veja como os números nascem, na
          ordem em que as pessoas chegam pelo seu link:
        </p>
        <ol className="mt-3 space-y-1.5 text-sm text-[var(--text)]">
          <li className="bg-[var(--gold-soft)] px-3 py-2">
            <strong>1º a chegar:</strong> Bruno, como afiliado → vira o seu{" "}
            <strong>Meu Afiliado 1</strong>
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-2">
            <strong>2º a chegar:</strong> Ana, como consultora → vira a sua{" "}
            <strong>Meu Consultor 1</strong> — a contagem de consultores é
            separada da de afiliados
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-2">
            <strong>3º a chegar:</strong> Carla, como afiliada → vira a sua{" "}
            <strong>Meu Afiliado 2</strong>
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-2">
            <strong>4º a chegar:</strong> um consumidor → vira o seu{" "}
            <strong>Meu Consumidor 1</strong>
          </li>
        </ol>
        <p className={dimText3Cls}>
          O número, uma vez dado, <strong className="text-[var(--text)]">não muda e nunca é reaproveitado</strong>:
          se um cadastro sai da rede, quem chegar depois do mesmo tipo recebe
          o número seguinte, e não o número que vagou. E cada pessoa repete a
          mesma contagem na rede dela — o primeiro afiliado da Ana é o Meu
          Afiliado 1 <em>dela</em>.
        </p>
        <p className={dimText3Cls}>
          Quem se cadastra <strong className="text-[var(--text)]">sem código de indicação</strong>{" "}
          não recebe número na rede de ninguém: entra direto na rede da RCI,
          sem um indicador individual.
        </p>
      </article>

      {/* Regras e remuneração */}
      <section id="regras" aria-labelledby="regras-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Regras da árvore</p>
        <h2 id="regras-title" className={h2cls}>Quem pode ter quem abaixo de si</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <p className="border-l-4 border-[var(--gold-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-sm">
            <strong>Donos</strong> podem ter afiliados e consultores diretos
            abaixo deles — e ganham sobre a árvore inteira.
          </p>
          <p className="border-l-4 border-[var(--gold-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-sm">
            <strong>Afiliados</strong> podem ter outros afiliados abaixo deles,
            e a árvore segue crescendo.
          </p>
          <p className="border-l-4 border-[var(--gold-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-sm">
            <strong>Consultores</strong> compram o kit, têm a própria loja
            (óculos, suplementos, diversos ou completa) e podem ter afiliados
            e consultores abaixo deles.
          </p>
          <p className="border-l-4 border-[var(--gold-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-sm">
            <strong>Consumidores</strong> compram e estudam, sem comissão —
            mas todo cadastro tem código próprio, e quem se cadastra pelo
            código de um consumidor entra na rede dele, com número de
            consumidor.
          </p>
        </div>

        <h3 className="mt-6 font-display text-lg font-bold text-[var(--text)]">
          Quem pode indicar quem — o resumo
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--dim)]">
          A regra é simples: <strong className="text-[var(--text)]">qualquer pessoa cadastrada pode indicar qualquer perfil</strong> —
          o que muda é o número que a pessoa indicada recebe (pelo tipo dela)
          e quem ganha comissão com isso.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">
              Tabela de quem pode indicar quem na rede da RCI e quem ganha
              comissão sobre a indicação direta
            </caption>
            <thead>
              <tr className="bg-[var(--gold-soft)] text-[var(--text)]">
                <th scope="col" className="border border-[var(--border)] px-3 py-2 font-display">Quem indica</th>
                <th scope="col" className="border border-[var(--border)] px-3 py-2 font-display">Afiliado abaixo</th>
                <th scope="col" className="border border-[var(--border)] px-3 py-2 font-display">Consultor abaixo</th>
                <th scope="col" className="border border-[var(--border)] px-3 py-2 font-display">Consumidor abaixo</th>
                <th scope="col" className="border border-[var(--border)] px-3 py-2 font-display">Comissão da indicação direta</th>
              </tr>
            </thead>
            <tbody className="text-[var(--text)]">
              <tr>
                <th scope="row" className="border border-[var(--border)] px-3 py-2 font-bold">Dono</th>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">
                  Não — o dono ganha sobre os resultados da árvore dele e
                  sobre os produtos vendidos na loja
                </td>
              </tr>
              <tr>
                <th scope="row" className="border border-[var(--border)] px-3 py-2 font-bold">Afiliado</th>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim, quando a pessoa indicada compra</td>
              </tr>
              <tr>
                <th scope="row" className="border border-[var(--border)] px-3 py-2 font-bold">Consultor</th>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim, quando a pessoa indicada compra</td>
              </tr>
              <tr>
                <th scope="row" className="border border-[var(--border)] px-3 py-2 font-bold">Consumidor</th>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">Sim</td>
                <td className="border border-[var(--border)] px-3 py-2">
                  Não — o consumidor compra e estuda, sem comissão; para
                  ganhar com indicações, o cadastro é como afiliado ou
                  consultor
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--dim)]">
          Em todos os casos, a comissão só existe quando há{" "}
          <strong className="text-[var(--text)]">venda real registrada</strong> —
          de kit, de produto ou de contrato de negócio fechado. Indicar, por
          si só, não gera valor nenhum.
        </p>
      </section>

      <section id="ganhos" aria-labelledby="ganho-title" className={`${card} mt-6 scroll-mt-40`}>
        <h3 id="ganho-title" className={secTitleCls}>
          <TrendingUp size={20} aria-hidden="true" className="text-[var(--gold)]" /> Como cada um ganha
        </h3>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--dim)]">
          <p>
            <strong className="text-[var(--text)]">Donos não ganham sobre as próprias indicações.</strong>{" "}
            Se um dono compartilha o próprio link e a pessoa se cadastra e
            compra, o dono não recebe comissão direta por aquela indicação. O
            dono ganha sobre os resultados gerados por afiliados e consultores
            vinculados à rede dele: quando um afiliado ou consultor da árvore
            dele indica alguém e essa pessoa compra, o dono ganha uma parte
            sobre aquela venda — sobre os afiliados diretos, os consultores, os
            afiliados dos consultores, os afiliados dos afiliados, e assim por
            toda a árvore. Os donos também ganham sobre os produtos vendidos na
            loja.
          </p>
          <p>
            <strong className="text-[var(--text)]">Afiliados</strong>{" "}
            são remunerados pelas suas indicações diretas e também pelas vendas
            que fazem: indicou, a pessoa comprou, a comissão é registrada para
            quem indicou.
          </p>
          <p>
            <strong className="text-[var(--text)]">Consultores</strong>{" "}
            ganham do mesmo jeito — indicação direta e vendas — e ainda vendem
            pela loja própria deles: a compra do kit e dos produtos entra no
            registro de vendas do Escritório e gera as comissões pelas mesmas
            regras da árvore.
          </p>
          <p className="flex items-start gap-2 bg-[var(--gold-soft)] px-3 py-2.5 text-[var(--text)]">
            <Handshake size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>
              Os percentuais de cada comissão ainda serão definidos pelos donos
              e ficam guardados no Escritório (Rede e comissões), onde cada
              venda de kit ou produto é registrada e as comissões são geradas
              automaticamente por estas regras.
            </span>
          </p>
        </div>
      </section>

      {/* Plano de carreira e Declaração de Ganhos Típicos */}
      <section id="carreira" aria-labelledby="carreira-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Plano de carreira</p>
        <h2 id="carreira-title" className={h2cls}>Plano de carreira — a definir pelos donos</h2>
        <CareerPlanSummary />
      </section>

      {/* Cadastramento de negócios — B2B */}
      <section id="negocios" aria-labelledby="negocios-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Cadastramento de negócios</p>
        <h2 id="negocios-title" className={h2cls}>A rede também cadastra negócios (B2B)</h2>
        <p className={leadCls}>
          Além de indicar pessoas, a rede da RCI pode ter como foco cadastrar
          outros negócios: estabelecimentos e empresas que passam a usar um
          serviço parceiro por indicação da rede — por exemplo,{" "}
          <strong className="text-[var(--text)]">maquininhas de pagamento</strong>,{" "}
          <strong className="text-[var(--text)]">plataformas digitais</strong>,{" "}
          <strong className="text-[var(--text)]">seguros</strong> ou{" "}
          <strong className="text-[var(--text)]">telecomunicações</strong>. Quem
          indica participa do resultado quando o negócio fecha contrato, cada
          papel do seu jeito:
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <article className={card}>
            <p className={secTitleCls}>
              <UserRound size={20} aria-hidden="true" className="text-[var(--gold)]" /> Afiliado — indica o negócio
            </p>
            <p className={dimTextCls}>
              O afiliado faz a parte simples:{" "}
              <strong className="text-[var(--text)]">apenas envia o link ou indica o contato comercial</strong>{" "}
              do negócio — a loja, o restaurante, a empresa que pode usar o
              serviço. Ele não precisa apresentar proposta nem configurar
              nada. Se aquele negócio{" "}
              <strong className="text-[var(--text)]">fechar contrato</strong>,
              o afiliado ganha uma{" "}
              <strong className="text-[var(--text)]">comissão pela indicação</strong> —
              pontual (uma vez, na assinatura do contrato) ou recorrente
              (enquanto o contrato estiver ativo), conforme a regra daquela
              parceria.
            </p>
          </article>
          <article className={card}>
            <p className={secTitleCls}>
              <Store size={20} aria-hidden="true" className="text-[var(--gold)]" /> Consultor — fecha e acompanha o negócio
            </p>
            <p className={dimTextCls}>
              O consultor atua na{" "}
              <strong className="text-[var(--text)]">prospecção ativa</strong>:
              procura os estabelecimentos, faz a{" "}
              <strong className="text-[var(--text)]">apresentação comercial</strong>{" "}
              do serviço e, quando o negócio fecha,{" "}
              <strong className="text-[var(--text)]">ajuda o estabelecimento a configurar o serviço</strong>{" "}
              — a maquininha, a plataforma, o plano — até ele estar rodando.
              E pode ir além: o consultor{" "}
              <strong className="text-[var(--text)]">cadastra outros consultores</strong>{" "}
              para expandir a operação comercial, formando uma equipe de
              prospecção abaixo dele na árvore da rede.
            </p>
          </article>
        </div>
        <h4 className="mt-6 font-display text-lg font-bold text-[var(--text)]">
          Como um negócio entra na rede, passo a passo
        </h4>
        <ol className="mt-3 grid gap-2 text-sm text-[var(--text)] sm:grid-cols-2 lg:grid-cols-4">
          <li className="bg-[var(--gold-soft)] px-3 py-3">
            <strong>1. Indicação do contato</strong>
            <span className="block text-[var(--dim)]">
              O afiliado envia o link ou indica o contato comercial do
              negócio; o consultor procura o estabelecimento ativamente.
            </span>
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-3">
            <strong>2. Apresentação do serviço</strong>
            <span className="block text-[var(--dim)]">
              O consultor apresenta a proposta ao estabelecimento — a
              maquininha, a plataforma, o seguro ou o plano — e tira as
              dúvidas do negócio.
            </span>
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-3">
            <strong>3. Contrato fechado</strong>
            <span className="block text-[var(--dim)]">
              O negócio assina o contrato do serviço parceiro e o consultor
              ajuda a configurar tudo até estar rodando.
            </span>
          </li>
          <li className="bg-[var(--gold-soft)] px-3 py-3">
            <strong>4. Comissão registrada</strong>
            <span className="block text-[var(--dim)]">
              Só com o contrato fechado a comissão de quem indicou é
              registrada — pontual ou recorrente, conforme a regra daquela
              parceria.
            </span>
          </li>
        </ol>
        <p className="mt-4 flex items-start gap-2 bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]">
          <Handshake size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            A comissão de negócio só nasce de contrato fechado de verdade:
            sem contrato, não há comissão. Se ela é pontual ou recorrente, e
            qual o percentual, depende da parceria e dos percentuais que os
            donos definirem — nenhum valor é prometido nesta página antes de
            ser definido no Escritório.
          </span>
        </p>
        <BusinessReferralForm />
      </section>

      {/* Perguntas frequentes */}
      <section id="duvidas" aria-labelledby="duvidas-title" className="mt-10 scroll-mt-40">
        <p className={eyebrow}>Tire suas dúvidas</p>
        <h2 id="duvidas-title" className={h2cls}>Perguntas frequentes</h2>
        <div className="mt-4 space-y-2">
          {[
            {
              q: "Preciso pagar para me cadastrar na rede?",
              a: "Não. O cadastro é gratuito, como Consumidor Inteligente, como Afiliado ou como Consultor. O afiliado não compra kit nem mantém loja; o consultor só paga se decidir comprar um kit para ter a própria loja — e o kit só é ativado depois que a equipe da RCI confirma a compra com ele.",
            },
            {
              q: "Onde fica o meu link de indicação?",
              a: "Logo no topo da Minha conta, na caixa “Seu link de indicação”, com os botões Copiar meu link e Enviar no WhatsApp. Ao se cadastrar, você ganha um código próprio e exclusivo, e o link já leva esse código: quem abrir cai direto no cadastro com o código preenchido e entra logo abaixo de você, com o próximo número (Meu Afiliado 1, 2, 3…). Para o dono, o link fica no topo da Visão geral do Escritório.",
            },
            {
              q: "Posso me cadastrar sem ninguém me indicar?",
              a: "Pode. O código de indicação é opcional no cadastro: sem ele, você entra direto na rede da RCI, sem um indicador individual e sem número na rede de ninguém. Com o código de alguém, você entra logo abaixo dessa pessoa, com o seu número — e é esse vínculo que faz as comissões chegarem a quem indicou quando você compra.",
            },
            {
              q: "Um consumidor pode indicar outras pessoas?",
              a: "Pode: todo cadastro — de dono, afiliado, consultor e também de consumidor — tem um código de indicação próprio. Quem se cadastra pelo código de um consumidor entra na rede dele, com o número pelo tipo de quem chegou (Meu Afiliado 1, Meu Consultor 1, Meu Consumidor 1…). A diferença está no ganho: o consumidor compra e estuda, sem receber comissão. Quem quer ganhar com as indicações se cadastra como afiliado ou consultor.",
            },
            {
              q: "Meu número na rede pode mudar?",
              a: "Não. O número é dado na ordem de chegada, em contagens separadas por tipo (afiliado, consultor, consumidor), dentro da rede de quem te indicou — e fica sendo seu. Ele também nunca é reaproveitado: se um cadastro sai da rede, a próxima pessoa do mesmo tipo recebe o número seguinte, e não o número que vagou.",
            },
            {
              q: "Onde acompanho minha árvore e minhas comissões?",
              a: "Em Minha conta, na sua área exclusiva: lá estão o seu código e o seu link de indicação, as pessoas que você indicou com o número de cada uma, a sua rede, as suas comissões com a situação de cada pagamento e os seus orçamentos e vendas. Você só vê o que é seu — os dados das outras pessoas ficam com elas e com os donos, no Escritório.",
            },
            {
              q: "O dono ganha comissão quando indica alguém?",
              a: "Não sobre a própria indicação. O dono ganha sobre os resultados da árvore dele — o que afiliados e consultores abaixo dele geram — e sobre os produtos vendidos na loja. Afiliados e consultores ganham sobre as indicações diretas e as vendas deles.",
            },
            {
              q: "Quais são os percentuais das comissões?",
              a: "Eles ainda serão definidos pelos donos e ficam guardados no Escritório, em Rede e comissões. Enquanto estiverem em 0%, as vendas são registradas, mas nenhuma comissão é gerada. Nenhum percentual é prometido nesta página porque ele ainda não foi definido.",
            },
            {
              q: "Existe um plano de carreira, com níveis?",
              a: "O plano de carreira — os níveis, as regras de avanço e o percentual de cada nível — está sendo definido pelos donos e será publicado na seção Plano de carreira desta página assim que estiver pronto. A Declaração de Ganhos Típicos segue a mesma regra: só será publicada com os ganhos reais da RCI, quando os donos decidirem. Nenhum nível, meta ou número de ganho é anunciado antes de ser definido.",
            },
            {
              q: "A rede é uma promessa de renda?",
              a: "Não. As comissões nascem só de vendas reais de kits e produtos feitas pela rede, registradas no Escritório. Sem venda, não há comissão — participar da rede não é emprego nem garantia de ganho.",
            },
            {
              q: "Posso indicar negócios e empresas, e não só pessoas?",
              a: "Pode. Na frente de negócios (B2B), a rede cadastra outros negócios — maquininhas de pagamento, plataformas digitais, seguros e telecomunicações, por exemplo. O afiliado envia o link ou indica o contato comercial e ganha comissão se o negócio fechar contrato; o consultor faz a prospecção ativa, apresenta o serviço, ajuda o estabelecimento a configurar e pode cadastrar outros consultores para expandir a operação. Para indicar, use o formulário “Indicar um negócio agora” na seção Negócios (B2B) desta página: a indicação cai no Escritório para acompanhamento e quem indicou vê a situação dela em Minha conta.",
            },
            {
              q: "Como o consultor ganha a própria loja?",
              a: "Ele se cadastra como Consultor, escolhe o tipo de loja (óculos, suplementos, diversos ou completa) e o kit. Quando a equipe ativa o kit e publica a loja, ela aparece na página de Consultores com os produtos da RCI daquele tipo, e o consultor cuida do nome e da apresentação dela em Minha conta.",
            },
          ].map((item) => (
            <details key={item.q} className="border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
              <summary className="cursor-pointer font-display font-bold text-[var(--text)]">
                {item.q}
              </summary>
              <p className={dimTextCls}>{item.a}</p>
            </details>
          ))}
        </div>
        <button type="button" onClick={onGoRegister} className="mt-5 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]">
          Fazer meu cadastro agora
        </button>
      </section>
    </div>
  );
}

/* Formulário simples de indicação de negócio (B2B): nome do negócio,
 * contato comercial, tipo (maquininha, plataforma digital, seguro ou
 * telecom) e o código de quem indicou. A indicação cai no Escritório com
 * status "Novo" para acompanhamento, e quem indicou acompanha o status
 * real em Minha conta, em "Minhas indicações de negócios". O código é
 * conferido na hora, como no Cadastro: código que não é de ninguém é
 * recusado com explicação, para a indicação nunca ficar sem dono. */
function BusinessReferralForm() {
  const queryClient = useQueryClient();
  const [businessName, setBusinessName] = useState("");
  const [contact, setContact] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("maquininha");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<{
    businessName: string;
    businessTypeLabel: string;
    referredByName: string;
    referredByRoleLabel: string;
  } | null>(null);

  const codeTrim = code.trim().toUpperCase();
  const [debouncedCode, setDebouncedCode] = useState(codeTrim);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedCode(codeTrim), 350);
    return () => clearTimeout(t);
  }, [codeTrim]);
  const codeActive = codeTrim.length >= 4;
  const referrerQuery = useQuery({
    queryKey: ["referrer", debouncedCode],
    queryFn: () => api.getReferrerByCode({ code: debouncedCode }),
    enabled: debouncedCode.length >= 4,
  });
  const codeChecking =
    codeActive &&
    (debouncedCode !== codeTrim ||
      referrerQuery.isPending ||
      referrerQuery.isFetching);
  const referrer =
    !codeChecking && referrerQuery.data?.found ? referrerQuery.data : null;
  const codeNotFound =
    codeActive &&
    !codeChecking &&
    !referrerQuery.isError &&
    referrerQuery.data != null &&
    !referrerQuery.data.found;

  const submit = useMutation({
    mutationFn: async () =>
      await api.submitBusinessReferral({
        businessName,
        contact,
        businessType,
        referredByCode: codeTrim,
      }),
    onSuccess: (r) => {
      setDone({
        businessName: r.businessName,
        businessTypeLabel: r.businessTypeLabel,
        referredByName: r.referredByName,
        referredByRoleLabel: r.referredByRoleLabel,
      });
      setBusinessName("");
      setContact("");
      setBusinessType("maquininha");
      setCode("");
      void queryClient.invalidateQueries({ queryKey: ["office-business-referrals"] });
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível enviar a indicação. Tente de novo."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setDone(null);
    if (!businessName.trim()) return setError("Informe o nome do negócio que você está indicando.");
    if (!contact.trim()) return setError("Informe o contato comercial do negócio — nome e telefone/WhatsApp de quem falar na empresa.");
    if (!codeTrim) return setError("Informe o código de quem indicou o negócio. É ele que liga a indicação à pessoa certa.");
    if (codeChecking) return setError("Aguarde a conferência do código de indicação.");
    if (codeNotFound) return setError("Código de indicação não encontrado. Confira o código e tente de novo — sem um código válido, a indicação não é registrada.");
    submit.mutate();
  }

  const inputCls =
    inputSharedCls;
  const labelCls = "block text-sm font-semibold text-[var(--text)]";

  if (done) {
    return (
      <div className={`${card} mt-6`} role="status">
        <h4 className={lgTitleCls}>
          Indicação enviada!
        </h4>
        <p className={dimTextCls}>
          O negócio <strong className="text-[var(--text)]">{done.businessName}</strong>{" "}
          ({done.businessTypeLabel.toLowerCase()}) foi registrado como indicação de{" "}
          <strong className="text-[var(--text)]">
            {done.referredByName} ({done.referredByRoleLabel})
          </strong>{" "}
          e entrou no Escritório com a situação{" "}
          <strong className="text-[var(--text)]">Novo</strong>, para a equipe
          acompanhar. Quem indicou acompanha a situação — Novo, Em contato, Em
          negociação, Contrato fechado ou Não fechou — em Minha conta, em
          “Minhas indicações de negócios”.
        </p>
        <button
          type="button"
          onClick={() => setDone(null)}
          className="mt-4 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
        >
          Indicar outro negócio
        </button>
      </div>
    );
  }

  return (
    <div className={`${card} mt-6`}>
      <h4 className={lgTitleCls}>
        Indicar um negócio agora
      </h4>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Preencha os quatro campos: a indicação cai direto no Escritório, com
        a situação <strong className="text-[var(--text)]">Novo</strong>, para
        a equipe acompanhar — e quem indicou vê a situação dela em Minha
        conta. Só indique negócio de verdade, com o contato comercial real:
        é a partir dele que a RCI procura o estabelecimento.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        <label className={labelCls}>
          Nome do negócio
          <input
            {...FIELDS.submitBusinessReferral.businessName}
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Ex.: Padaria do bairro, Loja de roupas…"
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Contato comercial
          <input
            {...FIELDS.submitBusinessReferral.contact}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Nome e telefone/WhatsApp de quem falar"
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Tipo de negócio / serviço
          <select
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value as BusinessType)}
            className={inputCls}
            aria-label="Tipo de negócio ou serviço"
          >
            {BUSINESS_TYPES.map((t) => (
              <option key={t} value={t}>
                {BUSINESS_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label className={labelCls}>
          Código de quem indicou
          <input
            {...FIELDS.submitBusinessReferral.referredByCode}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Ex.: RCI-ABC123"
            autoComplete="off"
            className={inputCls}
          />
          {codeChecking && (
            <span className={hintCls}>
              Conferindo o código…
            </span>
          )}
          {referrer && (
            <span className="mt-1 block text-xs font-semibold text-[var(--ok)]">
              Código válido: quem indicou é {referrer.name} ({referrer.roleLabel} da RCI).
            </span>
          )}
          {codeNotFound && (
            <span className="mt-1 block text-xs font-semibold text-[var(--danger)]">
              Código não encontrado — confira o código de quem indicou.
            </span>
          )}
          {codeActive && !codeChecking && referrerQuery.isError && (
            <span className={hintCls}>
              Não foi possível conferir o código agora; o envio confere de novo no servidor.
            </span>
          )}
        </label>
        {error && (
          <p role="alert" className="border border-[var(--danger)] px-3 py-2 text-sm text-[var(--danger)] sm:col-span-2">
            {error}
          </p>
        )}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={submit.isPending}
            className="bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)] disabled:opacity-60"
          >
            {submit.isPending ? "Enviando…" : "Enviar indicação do negócio"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* Resumo público do plano de carreira e da Declaração de Ganhos Típicos.
 * Mostra SOMENTE o que os donos já definiram no Escritório: enquanto os
 * níveis, as regras de avanço e os percentuais não forem definidos, o
 * texto é o aviso honesto de que o plano está a definir — nenhum nível,
 * percentual ou número de ganho é inventado ou prometido aqui. */
function CareerPlanSummary() {
  const plan = useQuery({
    queryKey: ["public-career-plan"],
    queryFn: () => api.getPublicCareerPlan({}),
  });
  const levels = plan.data?.levels ?? [];
  const declaration = plan.data?.declaration;
  const pctText = (bp: number) =>
    `${(bp / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

  return (
    <div className="mt-4 space-y-4">
      {plan.isPending ? (
        <p className={dimSmCls}>Carregando o plano de carreira…</p>
      ) : levels.length === 0 ? (
        <div className={card}>
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            O plano de carreira da RCI — os níveis, as regras para avançar de
            um nível para outro e o percentual de cada nível —{" "}
            <strong className="text-[var(--text)]">está sendo definido pelos donos</strong>{" "}
            e será publicado nesta página quando estiver pronto. Enquanto
            isso, nenhum nível, meta ou percentual é anunciado: participar da
            rede hoje segue as regras de comissão explicadas acima, e o site
            não inventa degraus nem promete valores que ainda não foram
            definidos.
          </p>
        </div>
      ) : (
        <div className={card}>
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            Estes são os níveis do plano de carreira da RCI, exatamente como
            os donos definiram no Escritório:
          </p>
          <ol className="mt-3 space-y-2">
            {levels.map((l, i) => (
              <li key={i} className="bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]">
                <strong>
                  {i + 1}. {l.name}
                </strong>
                {l.percentBp != null && <> · percentual do nível: {pctText(l.percentBp)}</>}
                {l.rule.trim() && (
                  <span className="block text-[var(--dim)]">
                    Regra de avanço: {l.rule.trim()}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className={card}>
        <h4 className={lgTitleCls}>
          Declaração de Ganhos Típicos
        </h4>
        {declaration?.published ? (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--dim)]">
            {declaration.text}
          </p>
        ) : (
          <p className={dimTextCls}>
            A Declaração de Ganhos Típicos da RCI{" "}
            <strong className="text-[var(--text)]">ainda não foi publicada</strong>.
            Ela só entra no ar com os ganhos reais da RCI, quando os donos
            decidirem publicar — por isso, nenhum ganho médio, faixa de renda
            ou exemplo de rendimento aparece nesta página antes disso.
          </p>
        )}
      </div>
    </div>
  );
}
