import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Link2, TriangleAlert } from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, centsToInput, formatDateTime, matchesSearch, officeToken, parseBrlToCents, storeShortLink, STORE_TYPE_LABELS, STORE_TYPES, type StoreType, alertDangerBoldCls, alertDangerMtCls, boldTitleCls, xl2TitleCls } from "./lib";
import { cardCls as card, SearchCountRow, ghostBtn, inputCls, labelCls, primaryBtn } from "./Escritorio";

const FIELDS = actionFields<typeof Actions>();

type Kit = ApiResponse<typeof api, "listOfficeKits">["kits"][number];
type Consultant = ApiResponse<typeof api, "listOfficeConsultants">["consultants"][number];


const KIT_STATUSES = ["Sem kit", "Kit pendente", "Kit ativo"] as const;

export function ConsultoresSection({ myRole }: { myRole: string }) {
  const queryClient = useQueryClient();
  const kitsQuery = useQuery({
    queryKey: ["office-kits"],
    queryFn: () => api.listOfficeKits({ officeToken: officeToken() }),
  });
  const consultantsQuery = useQuery({
    queryKey: ["office-consultants"],
    queryFn: () => api.listOfficeConsultants({ officeToken: officeToken() }),
  });
  const [notice, setNotice] = useState("");
  const [editingKit, setEditingKit] = useState<Kit | null>(null);
  const [showKitForm, setShowKitForm] = useState(false);
  const [confirmDeleteKitId, setConfirmDeleteKitId] = useState<number | null>(null);
  const [consultantSearch, setConsultantSearch] = useState("");
  const [kitStatusFilter, setKitStatusFilter] = useState("");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-kits"] });
    void queryClient.invalidateQueries({ queryKey: ["office-consultants"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
    void queryClient.invalidateQueries({ queryKey: ["public-kits"] });
    void queryClient.invalidateQueries({ queryKey: ["consultant-stores"] });
    void queryClient.invalidateQueries({ queryKey: ["office-network"] });
  };

  const removeKit = useMutation({
    mutationFn: async (id: number) => await api.deleteKit({ id, officeToken: officeToken() }),
    onSuccess: () => {
      setConfirmDeleteKitId(null);
      setNotice("Kit excluído.");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível excluir o kit."),
  });

  const kits = kitsQuery.data?.kits ?? [];
  const consultants = consultantsQuery.data?.consultants ?? [];
  const visibleConsultants = consultants.filter((c) => {
    if (kitStatusFilter && c.kitStatus !== kitStatusFilter) return false;
    // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e sem
    // maiúsculas dos dois lados, por todas as palavras.
    if (!matchesSearch(`${c.name} ${c.city} ${c.state} ${c.storeName} ${c.kitName ?? ""}`, consultantSearch))
      return false;
    return true;
  });

  return (
    <section aria-labelledby="consultores-office-title">
      <h3 id="consultores-office-title" className={xl2TitleCls}>
        Consultores e kits
      </h3>
      <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">
        O consultor compra um kit e ganha a própria loja no site — de óculos,
        de suplementos, de diversos ou completa. Aqui você cadastra os kits
        reais da RCI, confirma o kit de cada consultor (kit ativo) e publica
        ou oculta a loja dele. A loja só aparece na página de Consultores com
        kit ativo, cadastro aprovado e loja publicada.
      </p>
      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}

      {/* Kits */}
      <div className={`${card} mt-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className={boldTitleCls}>Kits do consultor</h4>
          <button
            type="button"
            className={primaryBtn}
            onClick={() => {
              setEditingKit(null);
              setShowKitForm(true);
              setNotice("");
            }}
          >
            Cadastrar kit
          </button>
        </div>
        {showKitForm && (
          <KitForm
            key={editingKit ? `edit-${editingKit.id}` : "new"}
            kit={editingKit}
            onClose={() => setShowKitForm(false)}
            onSaved={(msg) => {
              setShowKitForm(false);
              setEditingKit(null);
              setNotice(msg);
              invalidate();
            }}
          />
        )}
        {kitsQuery.isPending && <p className="mt-3 text-sm text-[var(--dim)]">Carregando kits…</p>}
        {kitsQuery.isError && (
          <p className="mt-3 text-sm text-[var(--danger)]">
            Não foi possível carregar os kits.{" "}
            <button type="button" className="underline" onClick={() => void kitsQuery.refetch()}>
              Tentar de novo
            </button>
          </p>
        )}
        {!kitsQuery.isPending && !kitsQuery.isError && kits.length === 0 && (
          <p className="mt-3 text-sm text-[var(--dim)]">
            Nenhum kit cadastrado ainda. Cadastre o primeiro kit real da RCI —
            ele aparece no cadastro de consultor e na página de Consultores
            quando estiver publicado.
          </p>
        )}
        {kits.length > 0 && (
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {kits.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-44 flex-1">
                  <p className="font-semibold text-[var(--text)]">{k.name}</p>
                  <p className="text-sm text-[var(--dim)]">
                    Loja de {STORE_TYPE_LABELS[k.storeType as StoreType] ?? k.storeType} ·{" "}
                    {k.priceCents > 0 ? brl.format(k.priceCents / 100) : "sem preço definido"} ·{" "}
                    <span className={k.published ? "text-[var(--ok)]" : "text-[var(--gold)]"}>
                      {k.published ? "Publicado" : "Oculto"}
                    </span>
                  </p>
                  {k.description && <p className="text-sm text-[var(--dim)]">{k.description}</p>}
                  <p className="text-sm text-[var(--dim)]">
                    {consultants.filter((c) => c.kitId === k.id).length === 0
                      ? "Nenhum consultor com este kit ainda."
                      : `${consultants.filter((c) => c.kitId === k.id).length} consultor(es) com este kit · ${consultants.filter((c) => c.kitId === k.id && c.kitStatus === "Kit ativo").length} com o kit já ativo`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={ghostBtn}
                    aria-label={`Editar kit ${k.name}`}
                    onClick={() => {
                      setEditingKit(k);
                      setShowKitForm(true);
                      setNotice("");
                    }}
                  >
                    Editar
                  </button>
                  {confirmDeleteKitId === k.id ? (
                    <>
                      <button
                        type="button"
                        className={alertDangerBoldCls}
                        aria-label={`Confirmar exclusão do kit ${k.name}`}
                        onClick={() => removeKit.mutate(k.id)}
                      >
                        Confirmar exclusão
                      </button>
                      <button type="button" className={ghostBtn} onClick={() => setConfirmDeleteKitId(null)}>
                        Cancelar
                      </button>
                    </>
                  ) : (
                    myRole === "owner" && (
                      <button
                        type="button"
                        className={ghostBtn}
                        aria-label={`Excluir kit ${k.name}`}
                        onClick={() => setConfirmDeleteKitId(k.id)}
                      >
                        Excluir
                      </button>
                    )
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Consultores */}
      <div className={`${card} mt-4`}>
        <h4 className={boldTitleCls}>
          Consultores cadastrados{" "}
          <span className="text-sm font-semibold text-[var(--dim)]">
            · {consultants.length} no total ·{" "}
            {consultants.filter((c) => c.kitStatus === "Kit ativo").length} com kit ativo ·{" "}
            {consultants.filter((c) => c.kitStatus === "Kit pendente").length} com kit pendente ·{" "}
            {consultants.filter((c) => c.kitStatus === "Sem kit").length} sem kit
          </span>
        </h4>
        {!consultantsQuery.isPending &&
          !consultantsQuery.isError &&
          (consultants.some((c) => c.kitStatus === "Sem kit") ||
            consultants.some((c) => c.kitStatus === "Kit pendente")) && (
            <div
              role="alert"
              className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border border-[var(--gold-strong)] bg-[var(--gold-soft)] px-3 py-3 text-sm text-[var(--text)]"
            >
              <span className="flex items-center gap-1.5 font-semibold">
                <TriangleAlert size={16} aria-hidden="true" className="shrink-0 text-[var(--gold)]" />
                Atenção:{" "}
                {consultants.filter((c) => c.kitStatus === "Sem kit").length > 0 && (
                  <>{consultants.filter((c) => c.kitStatus === "Sem kit").length} consultor(es) sem kit</>
                )}
                {consultants.filter((c) => c.kitStatus === "Sem kit").length > 0 &&
                  consultants.filter((c) => c.kitStatus === "Kit pendente").length > 0 &&
                  " e "}
                {consultants.filter((c) => c.kitStatus === "Kit pendente").length > 0 && (
                  <>{consultants.filter((c) => c.kitStatus === "Kit pendente").length} com kit pendente</>
                )}
                .
              </span>
              <span>
                Sem kit ativo, a loja do consultor não entra no ar. Escolha o kit
                dele na lista abaixo e confirme (kit ativo).
              </span>
              <span className="flex flex-wrap gap-2">
                {consultants.some((c) => c.kitStatus === "Sem kit") && (
                  <button
                    type="button"
                    className={ghostBtn}
                    onClick={() => setKitStatusFilter("Sem kit")}
                  >
                    Ver os sem kit
                  </button>
                )}
                {consultants.some((c) => c.kitStatus === "Kit pendente") && (
                  <button
                    type="button"
                    className={ghostBtn}
                    onClick={() => setKitStatusFilter("Kit pendente")}
                  >
                    Ver os com kit pendente
                  </button>
                )}
                {kitStatusFilter && (
                  <button type="button" className={ghostBtn} onClick={() => setKitStatusFilter("")}>
                    Ver todos
                  </button>
                )}
              </span>
            </div>
          )}
        {consultantsQuery.isPending && <p className="mt-3 text-sm text-[var(--dim)]">Carregando consultores…</p>}
        {consultantsQuery.isError && (
          <p className="mt-3 text-sm text-[var(--danger)]">
            Não foi possível carregar os consultores.{" "}
            <button type="button" className="underline" onClick={() => void consultantsQuery.refetch()}>
              Tentar de novo
            </button>
          </p>
        )}
        {!consultantsQuery.isPending && !consultantsQuery.isError && consultants.length === 0 && (
          <p className="mt-3 text-sm text-[var(--dim)]">
            Nenhum cadastro de consultor ainda. Quem se cadastrar no site como
            Consultor aparece aqui para você cuidar do kit e da loja dele.
          </p>
        )}
        {consultants.length > 0 && (
          <>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <label className={`${labelCls} min-w-52 flex-1`}>
                Buscar consultor
                <input type="search" value={consultantSearch} onChange={(e) => setConsultantSearch(e.target.value)} placeholder="Nome, cidade ou loja — pode escrever sem acento" className={inputCls} />
              </label>
              <label className={labelCls}>
                Situação do kit
                <select value={kitStatusFilter} onChange={(e) => setKitStatusFilter(e.target.value)} className={inputCls} aria-label="Filtrar consultores por situação do kit">
                  <option value="">Todas</option>
                  {KIT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <SearchCountRow
              clearLabel="Limpar busca e filtros de consultores"
              onClear={
                consultantSearch.trim() !== "" || kitStatusFilter !== ""
                  ? () => {
                      setConsultantSearch("");
                      setKitStatusFilter("");
                    }
                  : undefined
              }
            >
              {visibleConsultants.length} de {consultants.length} consultores
            </SearchCountRow>
            {visibleConsultants.length === 0 && (
              <p className="mt-2 text-sm text-[var(--dim)]">Nenhum consultor nesta busca ou filtro.</p>
            )}
          </>
        )}
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {visibleConsultants.map((c) => (
            <ConsultantRow
              key={`${c.id}:${c.kitStatus}:${c.kitId ?? "-"}:${c.storePublished ? 1 : 0}:${c.status}:${c.storeSlug}:${c.storeName}:${c.storeType}`}
              consultant={c}
              kits={kits}
              onSaved={invalidate}
              onNotice={setNotice}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}

function KitForm({
  kit,
  onClose,
  onSaved,
}: {
  kit: Kit | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState(kit?.name ?? "");
  const [storeType, setStoreType] = useState<StoreType>((kit?.storeType as StoreType) ?? "glasses");
  const [description, setDescription] = useState(kit?.description ?? "");
  const [price, setPrice] = useState(kit ? centsToInput(kit.priceCents) : "");
  const [published, setPublished] = useState(kit?.published ?? true);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: async (priceCents: number): Promise<{ id: number } | { ok: true }> => {
      const base = {
        name,
        storeType,
        description,
        priceCents,
        published,
        officeToken: officeToken(),
      };
      return kit
        ? await api.updateKit({ ...base, id: kit.id })
        : await api.createKit(base);
    },
    onSuccess: () => onSaved(kit ? "Kit atualizado." : "Kit cadastrado."),
    onError: (e) => setError(e instanceof Error ? e.message : "Não foi possível salvar o kit."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Informe o nome do kit.");
    let priceCents = 0;
    if (price.trim()) {
      const parsed = parseBrlToCents(price);
      if (parsed == null) return setError("Digite o preço do kit como 499,90, ou deixe vazio.");
      priceCents = parsed;
    }
    save.mutate(priceCents);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border border-[var(--gold)] px-4 py-4" aria-label={kit ? "Editar kit" : "Cadastrar kit"}>
      <div className="flex items-center justify-between gap-3">
        <h5 className={boldTitleCls}>
          {kit ? `Editar: ${kit.name}` : "Novo kit"}
        </h5>
        <button type="button" onClick={onClose} aria-label="Fechar formulário de kit" className={ghostBtn}>
          Fechar
        </button>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Nome do kit
          <input {...FIELDS.createKit.name} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </label>
        <label className={labelCls}>
          Tipo de loja que o kit abre
          <select value={storeType} onChange={(e) => setStoreType(e.target.value as StoreType)} className={inputCls} aria-label="Tipo de loja do kit">
            {STORE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "complete" ? "Loja completa (todos os produtos)" : `Loja de ${STORE_TYPE_LABELS[t].toLowerCase()}`}
              </option>
            ))}
          </select>
        </label>
        <label className={labelCls}>
          Preço do kit (R$)
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="499,90 — ou vazio" className={inputCls} aria-label="Preço do kit em reais" />
        </label>
        <label className={labelCls}>
          Visibilidade
          <select value={published ? "public" : "draft"} onChange={(e) => setPublished(e.target.value === "public")} className={inputCls} aria-label="Visibilidade do kit">
            <option value="public">Publicado (aparece no cadastro e na página de Consultores)</option>
            <option value="draft">Oculto</option>
          </select>
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          Descrição do kit
          <textarea {...FIELDS.createKit.description} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={inputCls} placeholder="O que vem no kit e o que ele inclui." />
        </label>
      </div>
      {error && (
        <p role="alert" className={alertDangerMtCls}>
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={save.isPending} className={primaryBtn}>
          {save.isPending ? "Salvando…" : "Salvar kit"}
        </button>
        <button type="button" onClick={onClose} className={ghostBtn}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function CopyStoreLink({ slug, storeName }: { slug: string; storeName: string }) {
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);
  const link = storeShortLink(slug);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setNote("");
    } catch {
      setCopied(false);
      setNote(`Copie o link manualmente: ${link}`);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 bg-[var(--accent-deep)] px-2.5 py-1.5 font-display text-sm font-extrabold tracking-wide text-white">
        <Link2 size={14} aria-hidden="true" /> {link}
      </span>
      <button
        type="button"
        onClick={() => void copy()}
        className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
        aria-label={`Copiar o link da loja ${storeName}`}
      >
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        {copied ? "Link copiado!" : "Copiar link"}
      </button>
      {note && <span role="status" className="text-sm text-[var(--dim)]">{note}</span>}
    </span>
  );
}

function ConsultantRow({
  consultant: c,
  kits,
  onSaved,
  onNotice,
}: {
  consultant: Consultant;
  kits: Kit[];
  onSaved: () => void;
  onNotice: (msg: string) => void;
}) {
  const [kitId, setKitId] = useState<string>(c.kitId ? String(c.kitId) : "");
  const [kitStatus, setKitStatus] = useState<(typeof KIT_STATUSES)[number]>(
    (KIT_STATUSES as readonly string[]).includes(c.kitStatus)
      ? (c.kitStatus as (typeof KIT_STATUSES)[number])
      : "Sem kit",
  );
  const [storeType, setStoreType] = useState<StoreType>(
    (STORE_TYPES as readonly string[]).includes(c.storeType)
      ? (c.storeType as StoreType)
      : "complete",
  );
  const [storeName, setStoreName] = useState(c.storeName);
  const [storePublished, setStorePublished] = useState(c.storePublished);

  // A loja só pode ser publicada com o kit ativo (situação escolhida aqui
  // no formulário) e o cadastro já Aprovado — o servidor confere a mesma
  // regra e recusa a publicação fora dessas condições.
  const canPublish = kitStatus === "Kit ativo" && c.status === "Aprovado";
  const publishValue = storePublished && canPublish ? "public" : "draft";

  const save = useMutation({
    mutationFn: async () =>
      await api.updateConsultantAssignment({
        officeToken: officeToken(),
        registrationId: c.id,
        kitId: kitId ? Number(kitId) : null,
        kitStatus,
        storeType,
        storeName,
        storePublished: storePublished && canPublish,
      }),
    onSuccess: () => {
      onNotice(`Consultor ${c.name} atualizado.`);
      onSaved();
    },
    onError: (e) => onNotice(e instanceof Error ? e.message : "Não foi possível atualizar o consultor."),
  });

  // Confirmação rápida do kit: usa o kit JÁ SALVO deste consultor e marca
  // "Kit ativo" sem precisar mexer no formulário inteiro.
  const confirmKit = useMutation({
    mutationFn: async () =>
      await api.updateConsultantAssignment({
        officeToken: officeToken(),
        registrationId: c.id,
        kitId: c.kitId,
        kitStatus: "Kit ativo",
        storeType: (STORE_TYPES as readonly string[]).includes(c.storeType)
          ? (c.storeType as StoreType)
          : "complete",
        storeName: c.storeName,
        storePublished: false,
      }),
    onSuccess: () => {
      onNotice(
        `Kit de ${c.name} confirmado: agora está ativo.${c.status === "Aprovado" ? " A loja dele já pode ser publicada." : ""}`,
      );
      onSaved();
    },
    onError: (e) => onNotice(e instanceof Error ? e.message : "Não foi possível confirmar o kit."),
  });

  const kitBadge =
    c.kitStatus === "Kit ativo"
      ? "bg-[var(--ok)] text-white"
      : c.kitStatus === "Kit pendente"
        ? "bg-[var(--gold-strong)] text-[#231a00]"
        : "bg-[var(--surface-alt)] text-[var(--text)]";
  const storeLive = c.kitStatus === "Kit ativo" && c.storePublished && c.status === "Aprovado";

  // O que falta para a loja entrar no ar, item a item — some quando a
  // loja já está no ar.
  const missing: string[] = [];
  if (!storeLive) {
    if (c.kitStatus !== "Kit ativo")
      missing.push(c.kitStatus === "Kit pendente" ? "confirmar o kit (kit ativo)" : "escolher e confirmar um kit");
    if (c.status !== "Aprovado") missing.push("aprovar o cadastro (seção Cadastros)");
    if (!c.storePublished) missing.push("publicar a loja aqui embaixo");
  }

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={boldTitleCls}>
            {c.name}{" "}
            <span className={`px-2 py-0.5 text-xs font-extrabold ${kitBadge}`}>
              {c.kitStatus}
              {c.kitName ? ` · ${c.kitName}` : ""}
            </span>{" "}
            {storeLive && (
              <span className="bg-[var(--accent)] px-2 py-0.5 text-xs font-extrabold text-[var(--accent-text)]">
                Loja no ar
              </span>
            )}
          </p>
          <p className="text-sm text-[var(--dim)]">
            Cadastro: {c.status} · {formatDateTime(c.createdAt)}
            {c.networkLabel && <> · {c.networkLabel}</>}
            {c.city && <> · {c.city}{c.state ? `/${c.state}` : ""}</>}
            {c.phone && <> · {c.phone}</>}
          </p>
          <p className="text-sm text-[var(--dim)]">
            Loja: <strong className="text-[var(--text)]">{c.storeName || `Loja de ${c.name}`}</strong>{" "}
            ({STORE_TYPE_LABELS[(c.storeType || "complete") as StoreType] ?? "Loja completa"})
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-[var(--dim)]">
            <span className="font-semibold text-[var(--text)]">Link da loja:</span>
            {c.storeSlug ? (
              <>
                <CopyStoreLink slug={c.storeSlug} storeName={c.storeName || `Loja de ${c.name}`} />
                {storeLive ? (
                  <a
                    href={`?loja=${c.storeSlug}`}
                    className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
                    aria-label={`Abrir a loja de ${c.name}`}
                  >
                    <ExternalLink size={14} aria-hidden="true" /> Abrir loja
                  </a>
                ) : (
                  <span>quem abrir o site com ?loja={c.storeSlug} cai nesta loja — ela entra no ar quando estiver tudo certo abaixo.</span>
                )}
              </>
            ) : (
              <span>o endereço da loja é gerado na primeira vez que você salvar o kit e a loja aqui embaixo.</span>
            )}
          </p>
        </div>
      </div>

      {c.kitStatus === "Sem kit" && (
        <p role="alert" className="mt-3 flex flex-wrap items-center gap-2 border border-[var(--gold-strong)] bg-[var(--gold-soft)] px-3 py-2 text-sm text-[var(--text)]">
          <TriangleAlert size={15} aria-hidden="true" className="shrink-0 text-[var(--gold)]" />
          <span>
            <strong>Este consultor está sem kit.</strong> Escolha o kit dele no
            formulário abaixo e salve com a situação “Kit pendente” — depois
            confirme o kit para a loja poder entrar no ar.
          </span>
        </p>
      )}
      {c.kitStatus === "Kit pendente" && (
        <p role="alert" className="mt-3 flex flex-wrap items-center gap-2 border border-[var(--gold-strong)] bg-[var(--gold-soft)] px-3 py-2 text-sm text-[var(--text)]">
          <TriangleAlert size={15} aria-hidden="true" className="shrink-0 text-[var(--gold)]" />
          <span>
            <strong>Kit aguardando confirmação.</strong>{" "}
            {c.kitId != null
              ? "Confira o pagamento do kit e confirme para ativar — a loja só entra no ar com o kit ativo."
              : "Nenhum kit foi escolhido ainda: escolha o kit no formulário abaixo e salve antes de confirmar."}
          </span>
          {c.kitId != null && (
            <button
              type="button"
              disabled={confirmKit.isPending}
              onClick={() => confirmKit.mutate()}
              className={primaryBtn}
              aria-label={`Confirmar o kit de ${c.name} e marcar como ativo`}
            >
              {confirmKit.isPending ? "Confirmando…" : "Confirmar kit (ativar)"}
            </button>
          )}
        </p>
      )}
      {!storeLive && missing.length > 0 && (
        <p className="mt-2 text-sm text-[var(--dim)]" role="status">
          Para a loja entrar no ar, falta: {missing.join(" · ")}.
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        aria-label={`Kit e loja de ${c.name}`}
      >
        <label className={labelCls}>
          Kit do consultor
          <select value={kitId} onChange={(e) => setKitId(e.target.value)} className={inputCls} aria-label={`Kit de ${c.name}`}>
            <option value="">Nenhum kit</option>
            {kits.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name} — {STORE_TYPE_LABELS[k.storeType as StoreType] ?? k.storeType}
                {k.priceCents > 0 ? ` — ${brl.format(k.priceCents / 100)}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className={labelCls}>
          Situação do kit
          <select value={kitStatus} onChange={(e) => setKitStatus(e.target.value as (typeof KIT_STATUSES)[number])} className={inputCls} aria-label={`Situação do kit de ${c.name}`}>
            {KIT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className={labelCls}>
          Tipo da loja
          <select value={storeType} onChange={(e) => setStoreType(e.target.value as StoreType)} className={inputCls} aria-label={`Tipo da loja de ${c.name}`}>
            {STORE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "complete" ? "Loja completa" : `Loja de ${STORE_TYPE_LABELS[t].toLowerCase()}`}
              </option>
            ))}
          </select>
        </label>
        <label className={labelCls}>
          Nome da loja
          <input {...FIELDS.updateConsultantAssignment.storeName} value={storeName} onChange={(e) => setStoreName(e.target.value)} className={inputCls} aria-label={`Nome da loja de ${c.name}`} placeholder={`Loja de ${c.name}`} />
        </label>
        <label className={labelCls}>
          Loja no site
          <select value={publishValue} onChange={(e) => setStorePublished(e.target.value === "public")} className={inputCls} aria-label={`Publicação da loja de ${c.name}`} aria-describedby={`publish-help-${c.id}`}>
            <option value="draft">Oculta</option>
            <option value="public" disabled={!canPublish}>
              Publicada
            </option>
          </select>
          <span id={`publish-help-${c.id}`} className="text-xs font-normal text-[var(--dim)]">
            {canPublish
              ? "Kit ativo e cadastro aprovado: a loja pode ficar publicada."
              : kitStatus !== "Kit ativo"
                ? "Só dá para publicar com o kit ativo — confirme o kit primeiro."
                : "Só dá para publicar com o cadastro aprovado (seção Cadastros)."}
          </span>
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={save.isPending} className={primaryBtn}>
            {save.isPending ? "Salvando…" : "Salvar kit e loja"}
          </button>
        </div>
      </form>
      {kitStatus === "Kit ativo" && c.status !== "Aprovado" && (
        <p className="mt-2 text-sm text-[var(--gold)]" role="status">
          Atenção: a loja só entra no ar quando o cadastro deste consultor
          estiver Aprovado (seção Cadastros).
        </p>
      )}
    </li>
  );
}
