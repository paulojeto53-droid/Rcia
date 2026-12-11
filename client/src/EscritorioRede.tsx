import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, centsToInput, formatDateTime, matchesSearch, officeToken, parseBrlToCents, subTitleCls, boldTitleCls, xl2TitleCls, goldBoxCls } from "./lib";
import { cardCls as card, SearchCountRow, ghostBtn, inputCls, labelCls, primaryBtn } from "./Escritorio";
import { MateriaisDeVenda } from "./Materiais";
import { NetworkTree } from "./ArvoreRede";

const FIELDS = actionFields<typeof Actions>();

type Network = ApiResponse<typeof api, "getNetwork">;
type Node = Network["nodes"][number];


function pct(bp: number): string {
  return `${(bp / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

function todayInputValue(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Data da venda gravada como AAAA-MM-DD; mostra DD/MM/AAAA. */
function formatSaleDate(iso: string): string {
  const [y = "", m = "", d = ""] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : "";
}

export function RedeSection({ myRole }: { myRole: string }) {
  const queryClient = useQueryClient();
  const network = useQuery({
    queryKey: ["office-network"],
    queryFn: () => api.getNetwork({ officeToken: officeToken() }),
  });
  // Produtos reais publicados, para os materiais de venda do dono.
  const officeProducts = useQuery({
    queryKey: ["office-products"],
    queryFn: () => api.listOfficeProducts({ officeToken: officeToken() }),
  });
  // Kits publicados, para escolher o kit na hora de registrar a venda.
  const publicKits = useQuery({
    queryKey: ["public-kits"],
    queryFn: () => api.listPublicKits({}),
  });
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [commissionFilter, setCommissionFilter] = useState("");
  const [commissionSearch, setCommissionSearch] = useState("");
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);
  const [directPct, setDirectPct] = useState<string | null>(null);
  const [treePct, setTreePct] = useState<string | null>(null);
  const [productPct, setProductPct] = useState<string | null>(null);
  const [buyerId, setBuyerId] = useState("");
  const [kind, setKind] = useState<"kit" | "produto">("kit");
  const [itemChoice, setItemChoice] = useState("");
  const [itemName, setItemName] = useState("");
  const [amount, setAmount] = useState("");
  const [saleDate, setSaleDate] = useState(todayInputValue);
  const [saleNote, setSaleNote] = useState("");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-network"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
  };

  const savePercents = useMutation({
    mutationFn: async (vals: { direct: number; tree: number; product: number }) =>
      await api.updateCommissionSettings({
        officeToken: officeToken(),
        directPct: vals.direct,
        ownerTreePct: vals.tree,
        ownerProductPct: vals.product,
      }),
    onSuccess: () => {
      setNotice("Percentuais salvos. As próximas vendas já usam os novos percentuais.");
      // Limpa os rascunhos: os campos voltam a mostrar os valores
      // salvos que chegam da rede, sem texto digitado preso na tela.
      setDirectPct(null);
      setTreePct(null);
      setProductPct(null);
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível salvar os percentuais."),
  });

  const recordSale = useMutation({
    mutationFn: async (amountCents: number) =>
      await api.recordNetworkSale({
        officeToken: officeToken(),
        buyerRegistrationId: Number(buyerId),
        kind,
        productId: itemChoice.startsWith("prod-") ? Number(itemChoice.slice(5)) : null,
        kitId: itemChoice.startsWith("kit-") ? Number(itemChoice.slice(4)) : null,
        itemName: itemChoice === "outro" ? itemName : "",
        amountCents,
        saleDate,
        note: saleNote,
      }),
    onSuccess: (r) => {
      const what = r.itemName || (kind === "kit" ? "Kit" : "Produto");
      const base = `Venda registrada: ${what} para ${r.buyerName}, em ${formatSaleDate(r.saleDate)}.`;
      setNotice(
        r.commissionsCreated > 0
          ? `${base} ${r.commissionsCreated} comissão(ões) gerada(s) como "a receber", total ${brl.format(r.totalCommissionCents / 100)}.`
          : `${base} Nenhuma comissão gerada — confira se os percentuais já foram definidos e se o comprador entrou por uma indicação.`,
      );
      setAmount("");
      setSaleNote("");
      setItemChoice("");
      setItemName("");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível registrar a venda."),
  });

  const setStatus = useMutation({
    mutationFn: async (args: { id: number; status: "A receber" | "Recebida" | "Cancelada" }) =>
      await api.setCommissionStatus({ ...args, officeToken: officeToken() }),
    onSuccess: invalidate,
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível atualizar a comissão."),
  });

  const d = network.data;
  const { childrenOf, myNode } = useMemo(() => {
    const map = new Map<string, Node[]>();
    const nodes = d?.nodes ?? [];
    const keys = new Set(nodes.map((n) => n.key));
    for (const n of nodes) {
      if (n.parentKey && keys.has(n.parentKey)) {
        const list = map.get(n.parentKey) ?? [];
        list.push(n);
        map.set(n.parentKey, list);
      }
    }
    return {
      childrenOf: map,
      myNode: nodes.find((n) => n.key === d?.myKey),
    };
  }, [d]);

  const myDirect = useMemo(
    () => (d ? (childrenOf.get(d.myKey) ?? []) : []),
    [childrenOf, d],
  );

  // Comissões exibidas: filtro de situação + busca com a normalização
  // ÚNICA do site (lib.ts) — sem acentos e sem maiúsculas dos dois lados,
  // por todas as palavras, sobre quem recebe, o papel, quem comprou e o
  // motivo da comissão.
  const visibleCommissions = (d?.commissions ?? []).filter((c) => {
    if (commissionFilter && c.status !== commissionFilter) return false;
    return matchesSearch(
      `${c.beneficiaryName} ${c.beneficiaryRole} ${c.sourceName} ${c.reason}`,
      commissionSearch,
    );
  });

  async function copyCode() {
    if (!d) return;
    try {
      await navigator.clipboard.writeText(d.myReferralCode);
      setCopied(true);
    } catch {
      setCopied(false);
      setNotice(`Seu código de indicação é ${d.myReferralCode} — copie manualmente.`);
    }
  }

  function handleSale(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    if (!buyerId)
      return setNotice(
        "Escolha a pessoa na lista de cadastros da rede. A venda só pode ser registrada para quem está na rede da RCI.",
      );
    if (!itemChoice)
      return setNotice(
        kind === "kit"
          ? "Escolha o kit vendido na lista, ou a opção “Outro item” para digitar o nome."
          : "Escolha o produto vendido na lista, ou a opção “Outro item” para digitar o nome.",
      );
    if (itemChoice === "outro" && !itemName.trim())
      return setNotice("Digite o nome do produto ou kit vendido, ou escolha um item do catálogo.");
    const cents = parseBrlToCents(amount);
    if (cents == null) return setNotice("Digite o valor da venda, como 499,90.");
    if (!saleDate) return setNotice("Informe a data da venda.");
    if (saleDate > todayInputValue())
      return setNotice("A data da venda não pode ser no futuro.");
    recordSale.mutate(cents);
  }

  function pickItem(choice: string) {
    setItemChoice(choice);
    if (choice.startsWith("prod-")) {
      const p = (officeProducts.data?.products ?? []).find(
        (x) => x.id === Number(choice.slice(5)),
      );
      if (p) setAmount(centsToInput(p.priceCents));
    } else if (choice.startsWith("kit-")) {
      const k = (publicKits.data?.kits ?? []).find(
        (x) => x.id === Number(choice.slice(4)),
      );
      if (k) setAmount(centsToInput(k.priceCents));
    }
  }

  // Campo não mexido (estado null) vale o percentual que já está salvo —
  // salvar mexendo em um campo só NÃO pode zerar os outros dois. Texto
  // que não é número de 0 a 100 é recusado aqui, com o aviso em
  // português, em vez de virar 0 em silêncio ou erro do servidor.
  function parsePctInput(raw: string | null, currentBp: number): number | null {
    const text = (raw ?? String(currentBp / 100).replace(".", ",")).trim();
    if (text === "") return null;
    const n = Number(text.replace(",", "."));
    return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
  }

  function handlePercents(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    if (!d) return;
    const direct = parsePctInput(directPct, d.directBp);
    const tree = parsePctInput(treePct, d.ownerTreeBp);
    const product = parsePctInput(productPct, d.ownerProductBp);
    if (direct == null || tree == null || product == null)
      return setNotice(
        "Confira os percentuais: digite números de 0 a 100 em cada campo, como 10 ou 2,5. Nada foi salvo.",
      );
    savePercents.mutate({ direct, tree, product });
  }

  return (
    <section aria-labelledby="rede-office-title">
      <h3 id="rede-office-title" className={xl2TitleCls}>
        Rede e comissões
      </h3>
      <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">
        A árvore da RCI: donos no topo, consultores, afiliados e
        consumidores abaixo, cada um com seu número (Meu Afiliado 1, 2, 3… ·
        Meu Consultor 1, 2, 3… · Meu Consumidor 1, 2, 3…). Quem tem cadastro de consultor
        aparece como afiliado enquanto não tem kit, e vira consultor quando o
        kit é ativado na seção Consultores e kits. Donos ganham sobre toda a
        árvore e sobre os produtos vendidos — nunca sobre as próprias
        indicações. Afiliados e consultores ganham sobre as
        indicações diretas e as vendas.
      </p>
      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}
      {network.isPending && <p className="mt-4 text-[var(--dim)]">Carregando a rede…</p>}
      {network.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar a rede.{" "}
          <button type="button" className="underline" onClick={() => void network.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      <NextLevelPanel myRole={myRole} />
      <EarningsDeclarationPanel myRole={myRole} />
      {d && (
        <div className="mt-4 space-y-4">
          {/* Meu código */}
          <div className={card}>
            <h4 className={boldTitleCls}>Meu código de indicação</h4>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {myNode?.label && myNode.role !== "owner" ? <>Na árvore de quem te trouxe, você é <strong className="text-[var(--text)]">{myNode.label}</strong>. </> : null}
              Compartilhe seu código: quem se cadastrar informando ele (ou pelo
              seu link de indicação, que leva este código) entra logo abaixo de
              você na árvore, com o próximo número do tipo dele.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="bg-[var(--accent-deep)] px-4 py-2.5 font-display text-lg font-extrabold tracking-wider text-white">
                {d.myReferralCode}
              </span>
              <button type="button" className={ghostBtn} onClick={() => void copyCode()}>
                <Copy size={15} aria-hidden="true" className="mr-1 inline" />
                {copied ? "Copiado!" : "Copiar código"}
              </button>
            </div>
            {myDirect.length > 0 && (
              <p className="mt-3 text-sm text-[var(--dim)]">
                Direto abaixo de você:{" "}
                {myDirect
                  .map((n) => `${n.label || n.roleLabel} — ${n.name}`)
                  .join(" · ")}
              </p>
            )}
          </div>

          {/* Materiais de venda do dono: textos prontos com o código dele
              e os produtos reais publicados na loja. */}
          <div className={card}>
            <MateriaisDeVenda
              referralCode={d.myReferralCode}
              products={(officeProducts.data?.products ?? []).filter(
                (p) => p.published,
              )}
            />
          </div>

          {/* Árvore */}
          <div className={card}>
            <h4 className={boldTitleCls}>Árvore da rede</h4>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Cada pessoa com o seu papel — Dono, Consultor, Afiliado ou
              Consumidor — e o número dela na rede de quem a indicou (Meu
              Afiliado N, Meu Consultor N, Meu Consumidor N). Toque nas setas
              para abrir e fechar cada ramo, ou busque pelo nome para achar
              uma pessoa e ver quem a indicou.
            </p>
            <NetworkTree
              people={d.nodes}
              emptyText="A árvore ainda está vazia. Ela cresce quando afiliados, consultores e consumidores se cadastram pelo código de indicação de alguém."
            />
            <p className="mt-3 border-t border-[var(--border)] pt-3 text-xs text-[var(--dim)]">
              Regras: dono pode ter afiliados e consultores abaixo e ganha
              sobre toda a árvore · afiliado pode ter outros afiliados abaixo
              · consultor (kit ativo, loja própria) pode ter afiliados e
              consultores abaixo.
            </p>
          </div>

          {/* Percentuais */}
          <div className={card}>
            <h4 className={boldTitleCls}>Percentuais de comissão</h4>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {d.directBp === 0 && d.ownerTreeBp === 0 && d.ownerProductBp === 0
                ? "Os percentuais ainda não foram definidos pela RCI: enquanto estiverem em 0%, as vendas são registradas, mas nenhuma comissão é gerada. "
                : "Estes são os percentuais valendo agora: toda venda registrada já gera as comissões por eles. Um percentual em 0% não gera comissão naquela regra. "}
              {myRole === "owner" ? "Como dono, você define os três percentuais aqui." : "Só um dono pode definir os percentuais."}
            </p>
            <form onSubmit={handlePercents} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className={labelCls}>
                Indicação direta (afiliado/consultor) %
                <input
                  type="text" inputMode="decimal"
                  value={directPct ?? String(d.directBp / 100).replace(".", ",")}
                  onChange={(e) => setDirectPct(e.target.value)}
                  disabled={myRole !== "owner"}
                  className={inputCls}
                  aria-label="Percentual de indicação direta"
                />
              </label>
              <label className={labelCls}>
                Dono sobre a árvore (kits) %
                <input
                  type="text" inputMode="decimal"
                  value={treePct ?? String(d.ownerTreeBp / 100).replace(".", ",")}
                  onChange={(e) => setTreePct(e.target.value)}
                  disabled={myRole !== "owner"}
                  className={inputCls}
                  aria-label="Percentual do dono sobre a árvore"
                />
              </label>
              <label className={labelCls}>
                Dono sobre produtos vendidos %
                <input
                  type="text" inputMode="decimal"
                  value={productPct ?? String(d.ownerProductBp / 100).replace(".", ",")}
                  onChange={(e) => setProductPct(e.target.value)}
                  disabled={myRole !== "owner"}
                  className={inputCls}
                  aria-label="Percentual do dono sobre produtos vendidos"
                />
              </label>
              {myRole === "owner" && (
                <div className="sm:col-span-3">
                  <button type="submit" disabled={savePercents.isPending} className={primaryBtn}>
                    {savePercents.isPending ? "Salvando…" : "Salvar percentuais"}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Registrar venda */}
          <div className={card}>
            <h4 className={boldTitleCls}>Registrar venda de kit ou produto</h4>
            <p className="mt-1 text-sm text-[var(--dim)]">
              A venda só pode ser registrada para quem está na rede: escolha a
              pessoa entre os cadastros, o produto ou kit vendido, o valor e a
              data da venda. Ao registrar, o sistema gera as comissões sozinho
              pelas regras da árvore: quem indicou o comprador ganha a
              indicação direta (se for afiliado ou consultor — a compra do kit
              de um consultor entra aqui como venda de kit) e os donos acima
              ganham sobre a árvore ou sobre o produto. Quando não há dono
              acima na árvore do comprador, a comissão de produto vai para o
              dono que registra a venda. Dono nunca ganha sobre a própria
              indicação: se quem indicou o comprador direto é um dono, nenhum
              dono recebe comissão por essa indicação — só os donos acima
              dele na árvore, se houver.
            </p>
            {d.buyers.length === 0 ? (
              <p className={goldBoxCls}>
                Ainda não há ninguém cadastrado na rede, então nenhuma venda
                pode ser registrada. As pessoas entram na rede pela aba
                Cadastro, pelo código de indicação de alguém.
              </p>
            ) : (
            <form onSubmit={handleSale} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className={`${labelCls} sm:col-span-2`}>
                Pessoa da rede (quem comprou)
                <select value={buyerId} onChange={(e) => setBuyerId(e.target.value)} className={inputCls} aria-label="Pessoa da rede que comprou">
                  <option value="">Selecionar a pessoa…</option>
                  {d.buyers.map((b) => (
                    <option key={b.id} value={b.id} disabled={b.status === "Recusado"}>
                      {b.name}{b.networkLabel ? ` — ${b.networkLabel}` : ""} ({b.profile === "consultant" ? (b.kitStatus === "Kit ativo" ? "Consultor" : "Afiliado") : b.profile === "affiliate" ? "Afiliado" : "Consumidor"} · {b.status})
                    </option>
                  ))}
                </select>
                <span className="text-xs font-normal text-[var(--dim)]">
                  Só quem tem cadastro na rede entra nesta lista — venda para
                  quem não está na rede não é registrada.
                </span>
              </label>
              <label className={labelCls}>
                Tipo de venda
                <select value={kind} onChange={(e) => { setKind(e.target.value as "kit" | "produto"); setItemChoice(""); }} className={inputCls} aria-label="Tipo de venda">
                  <option value="kit">Kit</option>
                  <option value="produto">Produto da loja</option>
                </select>
              </label>
              <label className={labelCls}>
                {kind === "kit" ? "Kit vendido" : "Produto vendido"}
                <select value={itemChoice} onChange={(e) => pickItem(e.target.value)} className={inputCls} aria-label={kind === "kit" ? "Kit vendido" : "Produto vendido"}>
                  <option value="">Selecionar do catálogo…</option>
                  {kind === "produto"
                    ? (officeProducts.data?.products ?? []).map((p) => (
                        <option key={p.id} value={`prod-${p.id}`}>
                          {p.name} — {brl.format(p.priceCents / 100)}{p.published ? "" : " (oculto na vitrine)"}
                        </option>
                      ))
                    : (publicKits.data?.kits ?? []).map((k) => (
                        <option key={k.id} value={`kit-${k.id}`}>
                          {k.name} — {brl.format(k.priceCents / 100)}
                        </option>
                      ))}
                  <option value="outro">Outro item (digitar o nome abaixo)</option>
                </select>
                <span className="text-xs font-normal text-[var(--dim)]">
                  {kind === "produto"
                    ? (officeProducts.data?.products ?? []).length === 0
                      ? "Nenhum produto cadastrado na loja ainda — use “Outro item” ou cadastre o produto na seção Produtos."
                      : "Escolher o produto preenche o valor com o preço dele; você pode ajustar o valor se houve desconto."
                    : (publicKits.data?.kits ?? []).length === 0
                      ? "Nenhum kit publicado ainda — use “Outro item” ou cadastre o kit na seção Consultores e kits."
                      : "Escolher o kit preenche o valor com o preço dele; você pode ajustar o valor se houve desconto."}
                </span>
              </label>
              {itemChoice === "outro" && (
                <label className={`${labelCls} sm:col-span-2`}>
                  Nome do {kind === "kit" ? "kit" : "produto"} vendido
                  <input {...FIELDS.recordNetworkSale.itemName} value={itemName} onChange={(e) => setItemName(e.target.value)} className={inputCls} placeholder={kind === "kit" ? "Ex.: Kit de entrada" : "Ex.: Óculos de sol"} aria-label="Nome do item vendido" />
                </label>
              )}
              <label className={labelCls}>
                Valor da venda (R$)
                <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="499,90" className={inputCls} aria-label="Valor da venda em reais" />
              </label>
              <label className={labelCls}>
                Data da venda
                <input type="date" value={saleDate} max={todayInputValue()} onChange={(e) => setSaleDate(e.target.value)} className={inputCls} aria-label="Data da venda" />
              </label>
              <label className={`${labelCls} sm:col-span-2`}>
                Observação
                <input {...FIELDS.recordNetworkSale.note} value={saleNote} onChange={(e) => setSaleNote(e.target.value)} className={inputCls} placeholder="Ex.: Kit de entrada pago no Pix" />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" disabled={recordSale.isPending} className={primaryBtn}>
                  {recordSale.isPending ? "Registrando…" : "Registrar venda e gerar comissões"}
                </button>
              </div>
            </form>
            )}
            {d.sales.length > 0 && (
              <>
                <h5 className="mt-4 font-display font-bold text-[var(--text)]">
                  Vendas registradas{" "}
                  <span className="text-sm font-semibold text-[var(--dim)]">
                    · {d.sales.length} venda(s) · total {brl.format(d.salesTotalCents / 100)}
                  </span>
                </h5>
                <ul className="mt-2 divide-y divide-[var(--border)] border-t border-[var(--border)]">
                  {d.sales.slice(0, 10).map((s) => (
                    <li key={s.id} className="py-2 text-sm">
                      <span className="font-semibold text-[var(--text)]">{s.buyerName}</span>{" "}
                      <span className="text-[var(--dim)]">
                        · {s.itemName || (s.kind === "kit" ? "Kit" : "Produto")} · {brl.format(s.amountCents / 100)} · venda em {s.saleDate ? formatSaleDate(s.saleDate) : formatDateTime(s.createdAt)}
                        {s.note && <> · {s.note}</>}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* Comissões */}
          <div className={card}>
            <h4 className={boldTitleCls}>Comissões geradas</h4>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Resumo de tudo que a rede gerou: o que ainda falta pagar, o que
              já foi pago e o que foi cancelado. Cada comissão nasce como
              “A receber” quando a venda é registrada; quando o valor for pago
              à pessoa, um dono marca como “Recebida”.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <p className="bg-[var(--gold-soft)] px-3 py-2.5 text-center">
                <span className={subTitleCls}>
                  {brl.format(d.pendingCents / 100)}
                </span>
                <span className="text-xs font-semibold text-[var(--dim)]">
                  a receber · {d.commissions.filter((c) => c.status === "A receber").length} comissão(ões)
                </span>
              </p>
              <p className="bg-[var(--gold-soft)] px-3 py-2.5 text-center">
                <span className={subTitleCls}>
                  {brl.format(d.paidCents / 100)}
                </span>
                <span className="text-xs font-semibold text-[var(--dim)]">
                  já recebidas · {d.commissions.filter((c) => c.status === "Recebida").length} comissão(ões)
                </span>
              </p>
              <p className="bg-[var(--gold-soft)] px-3 py-2.5 text-center">
                <span className={subTitleCls}>
                  {brl.format(d.cancelledCents / 100)}
                </span>
                <span className="text-xs font-semibold text-[var(--dim)]">
                  canceladas · {d.commissions.filter((c) => c.status === "Cancelada").length} comissão(ões)
                </span>
              </p>
              <p className="bg-[var(--gold-soft)] px-3 py-2.5 text-center">
                <span className={subTitleCls}>
                  {brl.format(d.salesTotalCents / 100)}
                </span>
                <span className="text-xs font-semibold text-[var(--dim)]">
                  em vendas registradas · {d.sales.length} venda(s)
                </span>
              </p>
            </div>
            {d.commissions.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--dim)]">
                Nenhuma comissão ainda. Elas aparecem aqui quando uma venda de
                kit ou produto é registrada com os percentuais definidos.
              </p>
            ) : (
              <>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <label className={`${labelCls} min-w-52 flex-1`}>
                  Buscar comissão
                  <input type="search" value={commissionSearch} onChange={(e) => setCommissionSearch(e.target.value)} placeholder="Quem recebe, quem comprou ou o motivo — pode escrever sem acento" className={inputCls} />
                </label>
                <label className={labelCls}>
                  Mostrar comissões
                  <select value={commissionFilter} onChange={(e) => setCommissionFilter(e.target.value)} className={inputCls} aria-label="Filtrar comissões por situação">
                    <option value="">Todas</option>
                    <option value="A receber">A receber</option>
                    <option value="Recebida">Recebidas</option>
                    <option value="Cancelada">Canceladas</option>
                  </select>
                </label>
              </div>
              <SearchCountRow
                clearLabel="Limpar busca e filtros de comissões"
                onClear={
                  commissionSearch.trim() !== "" || commissionFilter !== ""
                    ? () => {
                        setCommissionSearch("");
                        setCommissionFilter("");
                      }
                    : undefined
                }
              >
                {visibleCommissions.length} de {d.commissions.length} comissões
              </SearchCountRow>
              {visibleCommissions.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--dim)]">Nenhuma comissão nesta busca ou filtro.</p>
              ) : (
              <ul className="mt-2 divide-y divide-[var(--border)]">
                {visibleCommissions.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                    <div className="min-w-48 flex-1">
                      <p className="font-semibold text-[var(--text)]">
                        {c.beneficiaryName} <span className="font-normal text-[var(--dim)]">({c.beneficiaryRole})</span>
                      </p>
                      <p className="text-[var(--dim)]">
                        {c.reason} · venda de {brl.format(c.saleAmountCents / 100)} de {c.sourceName} a {pct(c.percentBp)} · {formatDateTime(c.createdAt)}
                      </p>
                    </div>
                    <span className={boldTitleCls}>{brl.format(c.amountCents / 100)}</span>
                    <span className={c.status === "Recebida" ? "font-bold text-[var(--ok)]" : c.status === "Cancelada" ? "font-bold text-[var(--danger)]" : "font-bold text-[var(--gold)]"}>
                      {c.status}
                    </span>
                    {myRole === "owner" && c.status === "A receber" && (
                      <>
                        <button type="button" className={ghostBtn} aria-label={`Marcar comissão de ${c.beneficiaryName} como recebida`} onClick={() => setStatus.mutate({ id: c.id, status: "Recebida" })}>
                          Marcar como recebida
                        </button>
                        <button type="button" className={ghostBtn} aria-label={`Cancelar comissão de ${c.beneficiaryName}`} onClick={() => setStatus.mutate({ id: c.id, status: "Cancelada" })}>
                          Cancelar
                        </button>
                      </>
                    )}
                    {myRole === "owner" && c.status !== "A receber" && (
                      <button type="button" className={ghostBtn} aria-label={`Voltar comissão de ${c.beneficiaryName} para a receber`} onClick={() => setStatus.mutate({ id: c.id, status: "A receber" })}>
                        Voltar para a receber
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              )}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* Seção "Declaração de Ganhos Típicos (a definir)": a estrutura para os
 * donos publicarem, quando decidirem, a declaração com os ganhos REAIS da
 * RCI. O texto começa vazio e não publicado; o site não inventa nenhum
 * número de ganho — sem texto escrito por um dono e sem a decisão de
 * publicar, a página Rede mostra só o aviso de que ela está a definir. */
function EarningsDeclarationPanel({ myRole }: { myRole: string }) {
  const queryClient = useQueryClient();
  const progress = useQuery({
    queryKey: ["career-progress"],
    queryFn: () => api.getCareerProgress({ officeToken: officeToken() }),
  });
  const [draft, setDraft] = useState<{ text: string; published: boolean } | null>(null);
  const [notice, setNotice] = useState("");
  const d = progress.data;
  const form = draft ?? d?.earningsDeclaration ?? { text: "", published: false };

  const save = useMutation({
    mutationFn: async () =>
      await api.updateEarningsDeclaration({
        officeToken: officeToken(),
        text: form.text,
        published: form.published,
      }),
    onSuccess: () => {
      setNotice(
        form.published
          ? "Declaração salva e publicada na página Rede."
          : "Declaração salva. Ela continua fora do ar até um dono decidir publicar.",
      );
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ["career-progress"] });
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Não foi possível salvar a declaração."),
  });

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    save.mutate();
  }

  return (
    <div className={`${card} mt-4`}>
      <h4 className={boldTitleCls}>
        Declaração de Ganhos Típicos (a definir)
      </h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        A Declaração de Ganhos Típicos é o documento em que a empresa mostra,
        com números verdadeiros, quanto as pessoas da rede realmente ganham.
        Na RCI ela <strong className="text-[var(--text)]">só será publicada com os ganhos reais da RCI</strong>,
        calculados das vendas e comissões registradas de verdade no site,{" "}
        <strong className="text-[var(--text)]">quando os donos decidirem publicar</strong>.
        Enquanto isso, nenhum número é mostrado: o site não inventa ganho
        médio, faixa de renda nem percentual de quem ganha o quê.
      </p>
      {progress.isPending && (
        <p className="mt-3 text-sm text-[var(--dim)]">Carregando a declaração…</p>
      )}
      {progress.isError && (
        <p className="mt-3 text-sm text-[var(--danger)]">
          Não foi possível carregar a declaração.{" "}
          <button type="button" className="underline" onClick={() => void progress.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {d && (
        <>
          <p className={goldBoxCls}>
            Situação agora:{" "}
            <strong>
              {d.earningsDeclaration.published
                ? "publicada na página Rede, com o texto abaixo."
                : "não publicada — a página Rede mostra apenas o aviso de que ela está a definir pelos donos, sem nenhum número."}
            </strong>
          </p>
          <form onSubmit={handleSave} className="mt-3 space-y-3">
            <label className={labelCls}>
              Texto da declaração (escrito pelos donos, com os ganhos reais da RCI)
              <textarea
                {...FIELDS.updateEarningsDeclaration.text}
                rows={6}
                value={form.text}
                onChange={(e) =>
                  setDraft({ text: e.target.value, published: form.published })
                }
                disabled={myRole !== "owner"}
                placeholder="A definir — o texto entra aqui quando os donos decidirem publicar, com os ganhos reais da RCI."
                className={inputCls}
                aria-label="Texto da Declaração de Ganhos Típicos"
              />
            </label>
            <label className="flex items-start gap-2 text-sm font-semibold text-[var(--text)]">
              <input
                type="checkbox"
                checked={form.published}
                disabled={myRole !== "owner" || form.text.trim() === ""}
                onChange={(e) =>
                  setDraft({ text: form.text, published: e.target.checked })
                }
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-label="Publicar a Declaração de Ganhos Típicos na página Rede"
              />
              <span>
                Publicar a declaração na página Rede
                {form.text.trim() === "" && (
                  <span className="block text-xs font-normal text-[var(--dim)]">
                    Escreva o texto da declaração para poder publicar — sem
                    texto, não há o que publicar.
                  </span>
                )}
              </span>
            </label>
            {myRole === "owner" ? (
              <button type="submit" disabled={save.isPending} className={primaryBtn}>
                {save.isPending ? "Salvando…" : "Salvar declaração"}
              </button>
            ) : (
              <p className="text-sm text-[var(--dim)]">
                Só um dono pode escrever e publicar a declaração.
              </p>
            )}
          </form>
          {notice && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{notice}</p>}
        </>
      )}
    </div>
  );
}

/* Painel "Plano de carreira": mostra SOMENTE progresso real — indicações e
 * vendas registradas de verdade no site — comparado com os níveis, regras
 * de avanço, percentuais e metas que os donos definirem aqui. O site não
 * inventa nível, regra, meta, valor ou percentual: sem definição dos
 * donos, os campos ficam vazios e o painel mostra apenas os números reais
 * de cada afiliado e consultor. */
function NextLevelPanel({ myRole }: { myRole: string }) {
  const queryClient = useQueryClient();
  const progress = useQuery({
    queryKey: ["career-progress"],
    queryFn: () => api.getCareerProgress({ officeToken: officeToken() }),
  });
  const [draft, setDraft] = useState<
    { name: string; rule: string; percent: string; sales: string; referrals: string }[] | null
  >(null);
  const [notice, setNotice] = useState("");
  const d = progress.data;

  const save = useMutation({
    mutationFn: async (
      levels: {
        name: string;
        rule: string;
        percentBp: number | null;
        salesGoalCents: number | null;
        referralsGoal: number | null;
      }[],
    ) => await api.updateCareerLevels({ officeToken: officeToken(), levels }),
    onSuccess: () => {
      setNotice("Plano de carreira salvo. O progresso abaixo já usa as novas metas.");
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ["career-progress"] });
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Não foi possível salvar o plano de carreira."),
  });

  const toForm = () =>
    d?.levels.map((l) => ({
      name: l.name,
      rule: l.rule,
      percent:
        l.percentBp != null
          ? String(l.percentBp / 100).replace(".", ",")
          : "",
      sales: l.salesGoalCents != null ? centsToInput(l.salesGoalCents) : "",
      referrals: l.referralsGoal != null ? String(l.referralsGoal) : "",
    })) ?? [];

  const formLevels = draft ?? toForm();

  function setField(
    i: number,
    field: "name" | "rule" | "percent" | "sales" | "referrals",
    value: string,
  ) {
    setDraft((prev) => {
      const base = prev ?? toForm();
      return base.map((l, j) => (j === i ? { ...l, [field]: value } : l));
    });
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    const badSales = formLevels.findIndex(
      (l) => l.sales.trim() !== "" && parseBrlToCents(l.sales) == null,
    );
    if (badSales >= 0) {
      setNotice(
        `A meta de vendas do nível ${badSales + 1} não é um valor válido. Digite como 5000,00 ou deixe o campo vazio.`,
      );
      return;
    }
    const badPercent = formLevels.findIndex((l) => {
      if (l.percent.trim() === "") return false;
      const n = Number(l.percent.replace(",", "."));
      return !Number.isFinite(n) || n < 0 || n > 100;
    });
    if (badPercent >= 0) {
      setNotice(
        `O percentual do nível ${badPercent + 1} não é válido. Digite um número entre 0 e 100, como 5 ou 2,5 — ou deixe o campo vazio.`,
      );
      return;
    }
    const levels = formLevels.map((l) => {
      const referralsNum = Number(l.referrals.replace(/\D/g, ""));
      const percentNum = Number(l.percent.replace(",", "."));
      return {
        name: l.name.trim(),
        rule: l.rule.trim(),
        percentBp:
          l.percent.trim() && Number.isFinite(percentNum) && percentNum > 0
            ? Math.round(percentNum * 100)
            : null,
        salesGoalCents: l.sales.trim() ? parseBrlToCents(l.sales) : null,
        referralsGoal:
          l.referrals.trim() && Number.isFinite(referralsNum) && referralsNum > 0
            ? Math.round(referralsNum)
            : null,
      };
    });
    save.mutate(levels);
  }

  // O "próximo nível" usado na comparação é o primeiro nível que tiver
  // alguma meta definida pelos donos. Sem nenhuma meta, não há comparação:
  // só os números reais.
  const target = d?.levels.find(
    (l) => l.salesGoalCents != null || l.referralsGoal != null,
  );
  const bar = (value: number, goal: number) =>
    `${Math.min(100, Math.max(0, Math.round((value / goal) * 100)))}%`;

  return (
    <div className={`${card} mt-4`}>
      <h4 className={boldTitleCls}>
        Plano de carreira (a definir pelos donos)
      </h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Aqui fica a estrutura do plano de carreira da RCI: os níveis, a regra
        de avanço de cada um e o percentual de cada nível. Nada vem pronto —
        quem define é um dono, nos campos abaixo, e enquanto nada for
        definido os campos ficam vazios e nenhum nível, regra ou percentual
        é inventado. Abaixo do formulário, o painel mostra só o progresso
        real de cada afiliado e consultor, calculado das indicações e das
        vendas registradas no site, comparado com as metas definidas aqui.
      </p>
      {progress.isPending && <p className="mt-3 text-sm text-[var(--dim)]">Carregando o progresso da rede…</p>}
      {progress.isError && (
        <p className="mt-3 text-sm text-[var(--danger)]">
          Não foi possível carregar o progresso.{" "}
          <button type="button" className="underline" onClick={() => void progress.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {d && (
        <>
          {!d.levelsDefined && (
            <p className={goldBoxCls}>
              <strong>Plano de carreira ainda não definido.</strong> Preencha
              os campos abaixo para definir até 3 níveis da rede, com a regra
              de avanço e o percentual de cada um. Qualquer campo pode ficar
              vazio — nível sem meta definida não gera comparação nenhuma.
            </p>
          )}
          <form onSubmit={handleSave} className="mt-3 space-y-3">
            {formLevels.map((l, i) => (
              <fieldset
                key={i}
                className="grid grid-cols-1 gap-3 border border-[var(--border)] px-3 py-3 sm:grid-cols-3"
              >
                <legend className="px-1 text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">
                  Nível {i + 1}
                </legend>
                <label className={labelCls}>
                  Nome do nível
                  <input
                    {...FIELDS.updateCareerLevels.levels.name}
                    type="text"
                    value={l.name}
                    onChange={(e) => setField(i, "name", e.target.value)}
                    disabled={myRole !== "owner"}
                    placeholder="A definir"
                    className={inputCls}
                    aria-label={`Nome do nível ${i + 1}`}
                  />
                </label>
                <label className={labelCls}>
                  Percentual do nível (%)
                  <input
                    type="text"
                    inputMode="decimal"
                    value={l.percent}
                    onChange={(e) => setField(i, "percent", e.target.value)}
                    disabled={myRole !== "owner"}
                    placeholder="A definir"
                    className={inputCls}
                    aria-label={`Percentual do nível ${i + 1}, em por cento`}
                  />
                </label>
                <label className={labelCls}>
                  Meta de vendas das indicações (R$)
                  <input
                    type="text"
                    inputMode="decimal"
                    value={l.sales}
                    onChange={(e) => setField(i, "sales", e.target.value)}
                    disabled={myRole !== "owner"}
                    placeholder="A definir"
                    className={inputCls}
                    aria-label={`Meta de vendas do nível ${i + 1}, em reais`}
                  />
                </label>
                <label className={labelCls}>
                  Meta de indicações diretas
                  <input
                    type="text"
                    inputMode="numeric"
                    value={l.referrals}
                    onChange={(e) => setField(i, "referrals", e.target.value)}
                    disabled={myRole !== "owner"}
                    placeholder="A definir"
                    className={inputCls}
                    aria-label={`Meta de indicações diretas do nível ${i + 1}`}
                  />
                </label>
                <label className={`${labelCls} sm:col-span-3`}>
                  Regra de avanço deste nível
                  <textarea
                    {...FIELDS.updateCareerLevels.levels.rule}
                    rows={2}
                    value={l.rule}
                    onChange={(e) => setField(i, "rule", e.target.value)}
                    disabled={myRole !== "owner"}
                    placeholder="A definir — ex.: o que a pessoa precisa alcançar para chegar a este nível"
                    className={inputCls}
                    aria-label={`Regra de avanço do nível ${i + 1}`}
                  />
                </label>
              </fieldset>
            ))}
            {myRole === "owner" ? (
              <button type="submit" disabled={save.isPending} className={primaryBtn}>
                {save.isPending ? "Salvando…" : "Salvar plano de carreira"}
              </button>
            ) : (
              <p className="text-sm text-[var(--dim)]">Só um dono pode definir o plano de carreira.</p>
            )}
          </form>
          {notice && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{notice}</p>}

          <h5 className="mt-5 font-display font-bold text-[var(--text)]">
            Progresso real da rede
          </h5>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Cursos publicados na RCI: {d.publishedCourses}. O site não
            registra a conclusão de cursos por pessoa, então nenhum progresso
            de curso é mostrado por pessoa — só o que existe de verdade entra
            neste painel.
          </p>
          {target && (
            <p className="mt-2 text-sm text-[var(--text)]">
              Próximo nível considerado:{" "}
              <strong>{target.name.trim() || "nível sem nome"}</strong>
              {target.percentBp != null && <> · percentual do nível: {pct(target.percentBp)}</>}
              {target.referralsGoal != null && <> · meta de {target.referralsGoal} indicações diretas</>}
              {target.salesGoalCents != null && (
                <> · meta de {brl.format(target.salesGoalCents / 100)} em vendas das indicações</>
              )}
              {target.rule.trim() && <> · regra de avanço: {target.rule.trim()}</>}
              .
            </p>
          )}
          {d.people.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--dim)]">
              Nenhum afiliado ou consultor cadastrado ainda. O progresso de
              cada pessoa aparece aqui assim que houver cadastros, indicações
              e vendas registradas.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border)]">
              {d.people.map((p) => (
                <li key={p.id} className="py-3 text-sm">
                  <p>
                    <span className="font-semibold text-[var(--text)]">{p.name}</span>{" "}
                    <span className="text-[var(--dim)]">
                      · {p.roleLabel}
                      {p.networkLabel ? ` · ${p.networkLabel}` : ""} · cadastro {p.status}
                    </span>
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <p className="bg-[var(--gold-soft)] px-2 py-2 text-center">
                      <span className={subTitleCls}>
                        {p.directReferrals}
                        {target?.referralsGoal != null && (
                          <span className="text-sm font-bold text-[var(--dim)]"> de {target.referralsGoal}</span>
                        )}
                      </span>
                      <span className="text-xs font-semibold text-[var(--dim)]">indicações diretas</span>
                    </p>
                    <p className="bg-[var(--gold-soft)] px-2 py-2 text-center">
                      <span className={subTitleCls}>{p.subtreeCount}</span>
                      <span className="text-xs font-semibold text-[var(--dim)]">pessoas na árvore</span>
                    </p>
                    <p className="bg-[var(--gold-soft)] px-2 py-2 text-center">
                      <span className={subTitleCls}>
                        {brl.format(p.salesTotalCents / 100)}
                      </span>
                      <span className="text-xs font-semibold text-[var(--dim)]">
                        em {p.salesCount} venda(s) das indicações
                      </span>
                    </p>
                    <p className="bg-[var(--gold-soft)] px-2 py-2 text-center">
                      <span className={subTitleCls}>
                        {brl.format(p.commissionsTotalCents / 100)}
                      </span>
                      <span className="text-xs font-semibold text-[var(--dim)]">comissões registradas</span>
                    </p>
                  </div>
                  {target?.referralsGoal != null && (
                    <div className="mt-2">
                      <div
                        className="h-2 w-full bg-[var(--surface-alt)]"
                        role="img"
                        aria-label={`Indicações diretas de ${p.name}: ${p.directReferrals} de ${target.referralsGoal}`}
                      >
                        <div
                          className="h-2 bg-[var(--accent)]"
                          style={{ width: bar(p.directReferrals, target.referralsGoal) }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-[var(--dim)]">
                        Indicações diretas rumo à meta do próximo nível: {p.directReferrals} de {target.referralsGoal}.
                      </p>
                    </div>
                  )}
                  {target?.salesGoalCents != null && (
                    <div className="mt-2">
                      <div
                        className="h-2 w-full bg-[var(--surface-alt)]"
                        role="img"
                        aria-label={`Vendas das indicações de ${p.name}: ${brl.format(p.salesTotalCents / 100)} de ${brl.format(target.salesGoalCents / 100)}`}
                      >
                        <div
                          className="h-2 bg-[var(--gold-strong)]"
                          style={{ width: bar(p.salesTotalCents, target.salesGoalCents) }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-[var(--dim)]">
                        Vendas das indicações rumo à meta do próximo nível:{" "}
                        {brl.format(p.salesTotalCents / 100)} de {brl.format(target.salesGoalCents / 100)}.
                      </p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
