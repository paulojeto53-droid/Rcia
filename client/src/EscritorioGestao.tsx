import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, centsToInput, formatCnpjInput, formatDateTime, isValidCnpj, matchesSearch, officeToken, parseBrlToCents, whatsappLink, cardBoxCls, emptyBoxCls, alertDangerBoldCls, alertDangerMtCls, alertBoxMtCls, boldTitleCls, lgTitleCls, xl2TitleCls, hintCls, centerDimCls, goldBoxCls } from "./lib";
import {
SearchCountRow,
chipBtn,
chipBtnActive,
ghostBtn,
inputCls,
labelCls,
primaryBtn,
type OfficeSection,
} from "./Escritorio";

const FIELDS = actionFields<typeof Actions>();

type LearningItem = ApiResponse<typeof api, "listOfficeLearning">["items"][number];
type Registration = ApiResponse<
  typeof api,
  "listOfficeRegistrations"
>["registrations"][number];
type Quote = ApiResponse<typeof api, "listOfficeQuotes">["quotes"][number];

const COURSE_CATEGORY_LABELS: Record<string, string> = {
  professional: "Profissionalizante",
  theological: "Teológico",
  honorary: "Honorífico",
};

// Os módulos de um curso moram na própria descrição, em linhas
// "Módulo N — título" — é assim que a Minha conta monta a lista de módulos
// e o progresso do aluno. O formulário separa a apresentação dessas linhas
// para o dono escrever um módulo por linha, sem precisar decorar o formato,
// e recompõe a descrição no mesmo formato ao salvar (nada se perde).
const MODULE_LINE = /^Módulo\s+(\d+)\s*(?:[—–-]\s*)?(.*)$/;

function splitModules(description: string): { intro: string; modules: string[] } {
  const introLines: string[] = [];
  const modules: string[] = [];
  let inModules = false;
  for (const rawLine of description.split("\n")) {
    const match = MODULE_LINE.exec(rawLine.trim());
    if (match) {
      inModules = true;
      modules.push((match[2] ?? "").trim());
    } else if (!inModules || rawLine.trim()) {
      // Linha da apresentação — ou linha solta depois dos módulos, que volta
      // para a apresentação para nenhum texto cadastrado se perder.
      introLines.push(rawLine);
    }
  }
  return { intro: introLines.join("\n").trim(), modules };
}

function composeDescription(intro: string, modules: string[]): string {
  const cleanModules = modules.map((m) => m.trim()).filter(Boolean);
  const parts: string[] = [];
  if (intro.trim()) parts.push(intro.trim());
  if (cleanModules.length > 0) {
    parts.push(cleanModules.map((t, i) => `Módulo ${i + 1} — ${t}`).join("\n"));
  }
  return parts.join("\n\n");
}

// Os três perfis do cadastro público, como aparecem para a equipe.
function registrationProfileLabel(profile: string): string {
  return profile === "consultant"
    ? "Consultor"
    : profile === "affiliate"
      ? "Afiliado"
      : "Consumidor Inteligente";
}

export function EscritorioGestao({
  section,
  myRole,
  onChargeQuote,
}: {
  section: Exclude<OfficeSection, "overview" | "products" | "boletos" | "aprovacoes" | "acessos" | "equipe">;
  myRole: string;
  onChargeQuote?: (q: Quote) => void;
}) {
  if (section === "learning") return <LearningSection />;
  if (section === "quotes") return <QuotesSection myRole={myRole} onChargeQuote={onChargeQuote} />;
  if (section === "registrations") return <RegistrationsSection myRole={myRole} />;
  return <SettingsSection />;
}

/* ---------------- Cursos e apostilas ---------------- */

function LearningSection() {
  const queryClient = useQueryClient();
  const itemsQuery = useQuery({
    queryKey: ["office-learning"],
    queryFn: () => api.listOfficeLearning({ officeToken: officeToken() }),
  });
  const [editing, setEditing] = useState<LearningItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [learningSearch, setLearningSearch] = useState("");
  const [learningFilter, setLearningFilter] = useState("");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-learning"] });
    void queryClient.invalidateQueries({ queryKey: ["public-learning"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
  };

  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteLearning({ id, officeToken: officeToken() }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setNotice("Material excluído.");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível excluir."),
  });

  const togglePublished = useMutation({
    mutationFn: async (item: LearningItem) =>
      await api.setLearningPublished({ id: item.id, published: !item.published, officeToken: officeToken() }),
    onSuccess: (_data, item) => {
      if (item.published) {
        setNotice(`Material ocultado: “${item.title}” não aparece mais no site.`);
      } else {
        const warnings: string[] = [];
        if (item.kind === "course" && !item.courseUrl)
          warnings.push("sem link de acesso às aulas");
        if (item.kind === "course" && item.certificateFeeCents == null)
          warnings.push("sem taxa de emissão do diploma cadastrada — nenhum valor aparece para o aluno");
        if (item.kind === "booklet" && !item.link && !item.hasFile)
          warnings.push("sem link de PDF e sem PDF guardado no site");
        setNotice(
          warnings.length > 0
            ? `Material publicado: “${item.title}” — atenção: ${warnings.join("; ")}. Corrija pelo botão Editar.`
            : `Material publicado: “${item.title}”.`,
        );
      }
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível atualizar o material."),
  });

  const items = itemsQuery.data?.items ?? [];
  const visibleItems = items.filter((item) => {
    // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e sem
    // maiúsculas dos dois lados, por todas as palavras.
    if (!matchesSearch(`${item.title} ${item.description}`, learningSearch)) return false;
    if (learningFilter === "course" && item.kind !== "course") return false;
    if (learningFilter === "booklet" && item.kind !== "booklet") return false;
    if (learningFilter === "publicados" && !item.published) return false;
    if (learningFilter === "ocultos" && item.published) return false;
    return true;
  });

  return (
    <section aria-labelledby="learning-office-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="learning-office-title" className={xl2TitleCls}>
          Cursos e apostilas
        </h3>
        <button
          type="button"
          className={primaryBtn}
          onClick={() => {
            setEditing(null);
            setShowForm(true);
            setNotice("");
          }}
        >
          Cadastrar material
        </button>
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}
      <p className={goldBoxCls}>
        Proteção do conteúdo: na vitrine pública aparece só o título e a
        primeira linha da descrição dos materiais publicados. A descrição
        completa (com os módulos), o link das aulas e o PDF só são entregues
        dentro da Minha conta, para quem já fez o cadastro e entrou com e-mail
        e senha — ninguém vê o conteúdo antes de se cadastrar.
      </p>
      <p className="mt-2 border border-[var(--accent)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text)]">
        <strong>Regra dos cursos:</strong> todos os cursos são gratuitos. O aluno
        não paga pelo curso — ao concluir, ele paga <strong>só a emissão do diploma</strong>.
        Cadastre esse valor no campo “Taxa de emissão do diploma” de cada curso.
        É esse valor que aparece na vitrine e na Minha conta como único custo.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className={`${labelCls} min-w-52 flex-1`}>
          Buscar material
          <input type="search" value={learningSearch} onChange={(e) => setLearningSearch(e.target.value)} placeholder="Título ou descrição — pode escrever sem acento" className={inputCls} />
        </label>
        <label className={labelCls}>
          Mostrar
          <select value={learningFilter} onChange={(e) => setLearningFilter(e.target.value)} className={inputCls} aria-label="Filtrar materiais">
            <option value="">Todos</option>
            <option value="course">Só cursos</option>
            <option value="booklet">Só apostilas</option>
            <option value="publicados">Publicados</option>
            <option value="ocultos">Ocultos</option>
          </select>
        </label>
      </div>
      {items.length > 0 && (
        <SearchCountRow
          clearLabel="Limpar busca e filtros de cursos e apostilas"
          onClear={
            learningSearch.trim() !== "" || learningFilter !== ""
              ? () => {
                  setLearningSearch("");
                  setLearningFilter("");
                }
              : undefined
          }
        >
          {visibleItems.length} de {items.length} materiais
        </SearchCountRow>
      )}

      {showForm && (
        <LearningForm
          key={editing ? `edit-${editing.id}` : "new"}
          item={editing}
          onClose={() => setShowForm(false)}
          onSaved={(msg) => {
            setShowForm(false);
            setEditing(null);
            setNotice(msg);
            invalidate();
          }}
        />
      )}

      {itemsQuery.isPending && <p className="mt-4 text-[var(--dim)]">Carregando materiais…</p>}
      {itemsQuery.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar os materiais.{" "}
          <button type="button" className="underline" onClick={() => void itemsQuery.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {!itemsQuery.isPending && !itemsQuery.isError && items.length === 0 && (
        <div className={emptyBoxCls}>
          <p className={lgTitleCls}>Nenhum material cadastrado</p>
          <p className={centerDimCls}>
            Cadastre os cursos e apostilas reais da RCI com o link das aulas ou do
            PDF. Eles só aparecem no site quando você marcar “Publicar no site”.
          </p>
        </div>
      )}
      {items.length > 0 && visibleItems.length === 0 && (
        <p className="mt-4 text-sm text-[var(--dim)]">Nenhum material encontrado nesta busca ou filtro.</p>
      )}
      <ul className="mt-4 divide-y divide-[var(--border)] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {visibleItems.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-44 flex-1">
              <p className="font-semibold text-[var(--text)]">{item.title}</p>
              <p className="text-sm text-[var(--dim)]">
                {item.kind === "course"
                  ? `Curso ${item.courseCategory ? `· ${COURSE_CATEGORY_LABELS[item.courseCategory] ?? item.courseCategory}` : ""}${item.hours ? ` · ${item.hours}h` : ""}`
                  : "Apostila"}{" "}
                ·{" "}
                <span className={item.published ? "text-[var(--ok)]" : "text-[var(--gold)]"}>
                  {item.published ? "Publicado" : "Oculto"}
                </span>
              </p>
              {item.kind === "course" && (
                <p className="text-sm text-[var(--dim)]">
                  Curso gratuito · Diploma:{" "}
                  {item.certificateFeeCents
                    ? `só a emissão — ${brl.format(item.certificateFeeCents / 100)}`
                    : "só a emissão (valor ainda não definido)"}
                </p>
              )}
              {item.kind === "booklet" && item.hasFile && (
                <p className="text-sm text-[var(--dim)]">
                  PDF guardado no site — liberado só dentro da Minha conta, para
                  quem já fez o cadastro.
                </p>
              )}
              {item.kind === "course" && item.published && !item.courseUrl && (
                <p className="text-sm font-semibold text-[var(--gold)]">
                  Sem link de acesso às aulas — o aluno não terá onde assistir.
                </p>
              )}
              {item.kind === "booklet" && item.published && !item.link && !item.hasFile && (
                <p className="text-sm font-semibold text-[var(--gold)]">
                  Sem link de PDF e sem PDF guardado — o aluno não terá como abrir a apostila.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={ghostBtn}
                aria-label={`${item.published ? "Ocultar" : "Publicar"} ${item.title}`}
                onClick={() => togglePublished.mutate(item)}
              >
                {item.published ? "Ocultar" : "Publicar"}
              </button>
              <button
                type="button"
                className={ghostBtn}
                aria-label={`Editar ${item.title}`}
                onClick={() => {
                  setEditing(item);
                  setShowForm(true);
                  setNotice("");
                }}
              >
                Editar
              </button>
              {confirmDeleteId === item.id ? (
                <>
                  <button
                    type="button"
                    className={alertDangerBoldCls}
                    aria-label={`Confirmar exclusão de ${item.title}`}
                    onClick={() => remove.mutate(item.id)}
                  >
                    Confirmar exclusão
                  </button>
                  <button type="button" className={ghostBtn} onClick={() => setConfirmDeleteId(null)}>
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className={ghostBtn}
                  aria-label={`Excluir ${item.title}`}
                  onClick={() => setConfirmDeleteId(item.id)}
                >
                  Excluir
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LearningForm({
  item,
  onClose,
  onSaved,
}: {
  item: LearningItem | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [kind, setKind] = useState<"course" | "booklet">(item?.kind ?? "course");
  const [title, setTitle] = useState(item?.title ?? "");
  const initialSplit = splitModules(item?.description ?? "");
  const [intro, setIntro] = useState(initialSplit.intro);
  const [modulesText, setModulesText] = useState(initialSplit.modules.join("\n"));
  const [courseCategory, setCourseCategory] = useState<string>(
    item?.courseCategory ?? "professional",
  );
  const [courseUrl, setCourseUrl] = useState(item?.courseUrl ?? "");
  const [hours, setHours] = useState(item?.hours ? String(item.hours) : "");
  const [coverUrl, setCoverUrl] = useState(item?.coverUrl ?? "");
  const [fee, setFee] = useState(
    item?.certificateFeeCents ? centsToInput(item.certificateFeeCents) : "",
  );
  const [link, setLink] = useState(item?.link ?? "");
  const [published, setPublished] = useState(item?.published ?? false);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: async (input: {
      feeCents: number | null;
      description: string;
    }): Promise<{ id: number } | { ok: true }> => {
      const base = {
        kind,
        title,
        description: input.description,
        courseCategory:
          kind === "course"
            ? (courseCategory as "professional" | "theological" | "honorary")
            : null,
        courseUrl: kind === "course" ? courseUrl || null : null,
        hours: kind === "course" && hours ? Number(hours) : null,
        coverUrl: kind === "course" ? coverUrl || null : null,
        certificateFeeCents: kind === "course" ? input.feeCents : null,
        link: kind === "booklet" ? link || null : null,
        published,
        officeToken: officeToken(),
      };
      return item
        ? await api.updateLearning({ ...base, id: item.id })
        : await api.createLearning(base);
    },
    onSuccess: () => onSaved(item ? "Material atualizado." : "Material cadastrado."),
    onError: (e) => setError(e instanceof Error ? e.message : "Não foi possível salvar o material."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim()) return setError("Informe o título do material.");
    if (kind === "booklet" && !link.trim() && !item?.hasFile)
      return setError("Informe o link do PDF da apostila.");
    let feeCents: number | null = null;
    if (kind === "course" && fee.trim()) {
      feeCents = parseBrlToCents(fee);
      if (feeCents == null) return setError("Digite a taxa de emissão do diploma como 49,90.");
    }
    if (hours && (!Number.isInteger(Number(hours)) || Number(hours) < 1))
      return setError("Informe a carga horária em horas inteiras.");
    const description = composeDescription(intro, modulesText.split("\n"));
    if (description.length > 1500)
      return setError(
        "A apresentação e os módulos juntos passaram de 1500 caracteres. Encurte um pouco o texto.",
      );
    save.mutate({ feeCents, description });
  }

  const moduleCount = modulesText.split("\n").filter((l) => l.trim()).length;

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-[10px] border border-[var(--gold)] bg-[var(--surface)] shadow-sm px-4 py-4" aria-label={item ? "Editar material" : "Cadastrar material"}>
      <div className="flex items-center justify-between gap-3">
        <h4 className={lgTitleCls}>
          {item ? `Editar: ${item.title}` : "Cadastrar material"}
        </h4>
        <button type="button" onClick={onClose} aria-label="Fechar formulário de material" className={ghostBtn}>
          Fechar
        </button>
      </div>
      <fieldset className="mt-4">
        <legend className="text-sm font-bold text-[var(--text)]">Dados do material</legend>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Tipo
            <select value={kind} onChange={(e) => setKind(e.target.value as "course" | "booklet")} className={inputCls} aria-label="Tipo do material">
              <option value="course">Curso</option>
              <option value="booklet">Apostila</option>
            </select>
          </label>
          <label className={labelCls}>
            Título
            <input {...FIELDS.createLearning.title} value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            {kind === "course" ? "Apresentação do curso" : "Descrição"}
            <textarea {...FIELDS.createLearning.description} value={intro} onChange={(e) => setIntro(e.target.value)} rows={3} className={inputCls} />
            <span className={hintCls}>
              Só a primeira linha aparece na vitrine pública. O texto completo
              só aparece dentro da Minha conta, para quem está cadastrado e logado.
            </span>
          </label>
        </div>
      </fieldset>
      {kind === "course" && (
        <fieldset className="mt-4">
          <legend className="text-sm font-bold text-[var(--text)]">Módulos do curso</legend>
          <label className={`${labelCls} mt-2`}>
            Um módulo por linha, na ordem das aulas
            <textarea
              value={modulesText}
              onChange={(e) => setModulesText(e.target.value)}
              rows={5}
              maxLength={1500}
              className={inputCls}
              placeholder="Escreva o título de cada módulo, um por linha"
              aria-label="Módulos do curso, um por linha"
            />
          </label>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {moduleCount > 0
              ? `${moduleCount} módulo(s): na Minha conta, o aluno vê um módulo de cada vez, marca os que concluiu e o progresso fica salvo para ele.`
              : "Nenhum módulo listado: na Minha conta, o curso aparece como uma única etapa, “Material completo”."}{" "}
            Os módulos nunca aparecem na vitrine pública — só para quem está
            cadastrado e logado na Minha conta.
          </p>
        </fieldset>
      )}
      <fieldset className="mt-4">
        <legend className="text-sm font-bold text-[var(--text)]">Acesso e publicação</legend>
        {kind === "course" ? (
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Categoria do curso
              <select value={courseCategory} onChange={(e) => setCourseCategory(e.target.value)} className={inputCls} aria-label="Categoria do curso">
                <option value="professional">Profissionalizante</option>
                <option value="theological">Teológico</option>
                <option value="honorary">Honorífico</option>
              </select>
            </label>
            <label className={labelCls}>
              Carga horária (em horas)
              <input {...FIELDS.createLearning.hours} value={hours} onChange={(e) => setHours(e.target.value)} type="number" inputMode="numeric" className={inputCls} aria-label="Carga horária em horas" />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Link de acesso às aulas
              <input {...FIELDS.createLearning.courseUrl} type="url" value={courseUrl} onChange={(e) => setCourseUrl(e.target.value)} placeholder="https://" className={inputCls} />
            </label>
            <label className={labelCls}>
              Link da imagem de capa
              <input {...FIELDS.createLearning.coverUrl} type="url" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://" className={inputCls} />
            </label>
            <label className={labelCls}>
              Taxa de emissão do diploma (R$) — único valor que o aluno paga
              <input value={fee} onChange={(e) => setFee(e.target.value)} inputMode="decimal" placeholder="Ex.: 49,90 — o curso em si é gratuito" className={inputCls} aria-label="Taxa de emissão do diploma em reais" />
              <span className={hintCls}>
                O curso é gratuito. Este valor é cobrado só de quem concluir o
                curso e pedir o diploma. Deixe vazio enquanto o valor ainda não
                foi definido — a vitrine avisa que só a emissão do diploma é paga.
              </span>
            </label>
          </div>
        ) : (
          <label className={`${labelCls} mt-2`}>
            Link do PDF
            <input {...FIELDS.createLearning.link} type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={inputCls} />
            {item?.hasFile && (
              <span className={hintCls}>
                Esta apostila já tem o PDF guardado no site (ele aparece só
                dentro da Minha conta, para quem fez o cadastro). O link acima
                é opcional — preencha só se quiser trocar por um link externo.
              </span>
            )}
          </label>
        )}
        <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm text-[var(--text)]">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-5 w-5" />
          Publicar no site
        </label>
        <p className="mt-2 text-sm text-[var(--dim)]">
          Publicar mostra na vitrine só o título, a categoria e a primeira
          linha da apresentação. O conteúdo — módulos, link das aulas e PDF —
          só aparece para quem está cadastrado e logado na Minha conta.
        </p>
      </fieldset>
      {(() => {
        const warnings: string[] = [];
        if (published && kind === "course" && !courseUrl.trim())
          warnings.push(
            "o curso vai ficar publicado sem link de acesso às aulas — quem se cadastrar não terá onde assistir às aulas. Cadastre o link no campo “Link de acesso às aulas”, acima.",
          );
        if (published && kind === "course" && !fee.trim())
          warnings.push(
            "a taxa de emissão do diploma ainda não foi cadastrada — nenhum valor aparece para o aluno, nem na vitrine nem na Minha conta, até você cadastrar o valor real neste formulário. O curso em si continua gratuito.",
          );
        if (published && kind === "booklet" && !link.trim() && !item?.hasFile)
          warnings.push(
            "a apostila vai ficar publicada sem link de PDF e sem PDF guardado no site — quem se cadastrar não terá como abrir o material.",
          );
        if (warnings.length === 0) return null;
        return (
          <div
            className="mt-4 border border-[var(--gold)] bg-[var(--gold-soft)] px-3 py-3"
            role="status"
            aria-label="Conferência do material"
          >
            <p className="text-sm font-bold text-[var(--text)]">
              Conferência do material — pontos para atenção
            </p>
            <ul className="mt-2 space-y-1 text-sm text-[var(--text)]">
              {warnings.map((w) => (
                <li key={w}>Atenção — {w}</li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-[var(--text)]">
              Dá para salvar mesmo assim e completar depois pelo botão Editar.
            </p>
          </div>
        );
      })()}
      {error && (
        <p role="alert" className={alertDangerMtCls}>
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={save.isPending} className={primaryBtn}>
          {save.isPending ? "Salvando…" : "Salvar material"}
        </button>
        <button type="button" onClick={onClose} className={ghostBtn}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

/* ---------------- Orçamentos ---------------- */

const QUOTE_STATUSES = ["Novo", "Em análise", "Concluído", "Cancelado"] as const;

function QuotesSection({
  myRole,
  onChargeQuote,
}: {
  myRole: string;
  onChargeQuote?: (q: Quote) => void;
}) {
  const isOwner = myRole === "owner";
  const queryClient = useQueryClient();
  const quotesQuery = useQuery({
    queryKey: ["office-quotes"],
    queryFn: () => api.listOfficeQuotes({ officeToken: officeToken() }),
  });
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-quotes"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
  };

  const setStatus = useMutation({
    mutationFn: async (args: { id: number; status: (typeof QUOTE_STATUSES)[number] }) =>
      await api.setQuoteStatus({ ...args, officeToken: officeToken() }),
    onSuccess: () => {
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível atualizar o orçamento."),
  });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteQuote({ id, officeToken: officeToken() }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setNotice("Orçamento excluído.");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível excluir."),
  });

  const quotes = quotesQuery.data?.quotes ?? [];
  const visible = useMemo(() => {
    return quotes.filter((q) => {
      if (statusFilter && q.status !== statusFilter) return false;
      // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e
      // sem maiúsculas dos dois lados, por todas as palavras.
      if (!matchesSearch(`${q.customer} ${q.contact} ${q.need} ${q.fulfillment} ${q.items.map((i) => i.name).join(" ")}`, search))
        return false;
      return true;
    });
  }, [quotes, statusFilter, search]);

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      ["Data", "Cliente", "Contato", "Necessidade", "Itens", "Total", "Status"].join(";"),
      ...visible.map((q) =>
        [
          formatDateTime(q.createdAt),
          q.customer,
          q.contact,
          q.need,
          q.items.map((i) => `${i.qty}x ${i.name}`).join(", "),
          (q.totalCents / 100).toFixed(2).replace(".", ","),
          q.status,
        ]
          .map(esc)
          .join(";"),
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orcamentos-rci.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  // Contagem real por status, para o resumo rápido no topo da seção: tocar
  // num contador filtra a lista por aquele status.
  const statusCounts = QUOTE_STATUSES.map((s) => ({
    status: s,
    count: quotes.filter((q) => q.status === s).length,
  })).filter((c) => c.count > 0);

  return (
    <section aria-labelledby="quotes-office-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="quotes-office-title" className={xl2TitleCls}>
          Orçamentos recebidos
        </h3>
        <button type="button" className={ghostBtn} onClick={exportCsv} disabled={visible.length === 0}>
          Baixar CSV
        </button>
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}

      {quotes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Resumo dos orçamentos por status">
          {statusCounts.map((c) => (
            <button
              key={c.status}
              type="button"
              aria-pressed={statusFilter === c.status}
              onClick={() => setStatusFilter(statusFilter === c.status ? "" : c.status)}
              className={
                statusFilter === c.status
                  ? chipBtnActive
                  : chipBtn
              }
            >
              {c.count} {c.status.toLowerCase()}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className={labelCls}>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls} aria-label="Filtrar por status">
            <option value="">Todos</option>
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className={`${labelCls} min-w-52 flex-1`}>
          Buscar orçamento
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome, telefone, produto ou necessidade — pode escrever sem acento" className={inputCls} />
        </label>
      </div>
      <SearchCountRow
        clearLabel="Limpar busca e filtros de orçamentos"
        onClear={
          search.trim() !== "" || statusFilter !== ""
            ? () => {
                setSearch("");
                setStatusFilter("");
              }
            : undefined
        }
      >
        {quotesQuery.isPending
          ? "Carregando…"
          : `${visible.length} de ${quotes.length} orçamentos · Soma dos exibidos: ${brl.format(visible.reduce((sum, q) => sum + q.totalCents, 0) / 100)}`}
      </SearchCountRow>
      {quotesQuery.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar os orçamentos.{" "}
          <button type="button" className="underline" onClick={() => void quotesQuery.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {!quotesQuery.isPending && !quotesQuery.isError && quotes.length === 0 && (
        <div className={emptyBoxCls}>
          <p className={lgTitleCls}>Nenhum orçamento recebido</p>
          <p className={centerDimCls}>
            Quando um cliente pedir um orçamento na loja, ele aparece aqui com os
            itens, o total e o contato do cliente.
          </p>
        </div>
      )}
      {quotes.length > 0 && visible.length === 0 && (
        <p className="mt-4 text-sm text-[var(--dim)]">Nenhum orçamento encontrado nesta busca ou filtro.</p>
      )}
      <ul className="mt-4 space-y-3">
        {visible.map((q) => (
          <li key={q.id} className={cardBoxCls}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className={boldTitleCls}>{q.customer}</p>
                <p className="text-sm text-[var(--dim)]">
                  {q.contact} · {formatDateTime(q.createdAt)}
                </p>
              </div>
              <div className="text-right">
                <p className={lgTitleCls}>
                  {brl.format(q.totalCents / 100)}
                </p>
                <span
                  className={`mt-1 inline-block px-2 py-0.5 text-xs font-bold ${
                    q.status === "Concluído"
                      ? "bg-[var(--ok)] text-white"
                      : q.status === "Cancelado"
                        ? "bg-[var(--danger)] text-white"
                        : q.status === "Em análise"
                          ? "bg-[var(--accent)] text-[var(--accent-text)]"
                          : "bg-[var(--gold-strong)] text-[#231a00]"
                  }`}
                >
                  {q.status}
                </span>
              </div>
            </div>
            {q.items.length > 0 ? (
              <ul className="mt-2 text-sm text-[var(--text)]">
                {q.items.map((i) => (
                  <li key={i.productId}>
                    {i.qty}× {i.name} — {brl.format((i.priceCents * i.qty) / 100)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-[var(--dim)]">Orçamento geral, sem itens do carrinho.</p>
            )}
            <p className="mt-2 text-sm text-[var(--dim)]">
              {q.need && <>Necessidade: {q.need}. </>}
              {q.fulfillment && <>Entrega: {q.fulfillment === "pickup" ? "Retirada" : q.fulfillment === "delivery" ? "Entrega" : q.fulfillment}. </>}
              {q.postalCode && <>CEP: {q.postalCode}.</>}
            </p>
            <div className="mt-3 border-t border-[var(--border)] pt-3">
              <h4 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[var(--dim)]">
                Histórico do orçamento
              </h4>
              <ol className="mt-2 space-y-1.5">
                {q.history.map((h, idx) => (
                  <li key={idx} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span
                      className={`inline-block h-2 w-2 shrink-0 translate-y-[-1px] rounded-full ${
                        idx === q.history.length - 1
                          ? "bg-[var(--accent)]"
                          : "bg-[var(--border)]"
                      }`}
                      aria-hidden="true"
                    />
                    <strong className="text-[var(--text)]">{h.status}</strong>
                    <span className="text-[var(--dim)]">
                      {formatDateTime(h.at)}
                      {h.byName ? ` · por ${h.byName}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
              {q.history.length === 1 && q.history[0] && q.history[0].status !== q.status && (
                <p className="mt-1.5 text-xs text-[var(--dim)]">
                  O status atual é <strong className="text-[var(--text)]">{q.status}</strong>:
                  mudanças feitas antes de o histórico existir não têm data
                  registrada. Daqui em diante, cada mudança aparece aqui com
                  a data real.
                </p>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {isOwner ? (
                <label className="text-sm text-[var(--dim)]">
                  Status{" "}
                  <select
                    value={q.status}
                    onChange={(e) =>
                      setStatus.mutate({
                        id: q.id,
                        status: e.target.value as (typeof QUOTE_STATUSES)[number],
                      })
                    }
                    className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-2 py-1 text-[var(--text)]"
                    aria-label={`Status do orçamento de ${q.customer}`}
                  >
                    {QUOTE_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <span className="text-sm text-[var(--dim)]">
                  Status: <strong className="text-[var(--text)]">{q.status}</strong>
                </span>
              )}
              {q.contact.replace(/\D/g, "").length >= 10 && (
                <a
                  href={whatsappLink(
                    q.contact,
                    q.items.length > 0
                      ? `Olá, ${q.customer}! Aqui é da RCI. Sobre o seu orçamento (${q.items.map((i) => `${i.qty}x ${i.name}`).join(", ")} — total ${brl.format(q.totalCents / 100)}): ele está "${q.status.toLowerCase()}" por aqui. Posso te passar os detalhes por aqui?`
                      : `Olá, ${q.customer}! Aqui é da RCI. Sobre o seu orçamento${q.need ? ` (${q.need})` : ""}: ele está "${q.status.toLowerCase()}" por aqui. Posso te passar os detalhes por aqui?`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className={primaryBtn}
                  aria-label={`Responder o orçamento de ${q.customer} no WhatsApp`}
                >
                  Responder no WhatsApp
                </a>
              )}
              {isOwner &&
                onChargeQuote &&
                q.totalCents > 0 &&
                (q.status === "Novo" || q.status === "Em análise") && (
                  <button
                    type="button"
                    className={ghostBtn}
                    aria-label={`Gerar cobrança Pix ou cartão do orçamento de ${q.customer}, de ${brl.format(q.totalCents / 100)}`}
                    onClick={() => onChargeQuote(q)}
                  >
                    Gerar cobrança Pix/cartão
                  </button>
                )}
              {isOwner &&
                (confirmDeleteId === q.id ? (
                  <>
                    <button
                      type="button"
                      className={alertDangerBoldCls}
                      aria-label={`Confirmar exclusão do orçamento de ${q.customer}`}
                      onClick={() => remove.mutate(q.id)}
                    >
                      Confirmar exclusão
                    </button>
                    <button type="button" className={ghostBtn} onClick={() => setConfirmDeleteId(null)}>
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={ghostBtn}
                    aria-label={`Excluir orçamento de ${q.customer}`}
                    onClick={() => setConfirmDeleteId(q.id)}
                  >
                    Excluir
                  </button>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- Cadastros ---------------- */

function RegistrationsSection({ myRole }: { myRole: string }) {
  const isOwner = myRole === "owner";
  const queryClient = useQueryClient();
  const regsQuery = useQuery({
    queryKey: ["office-registrations"],
    queryFn: () => api.listOfficeRegistrations({ officeToken: officeToken() }),
  });
  const [statusFilter, setStatusFilter] = useState("");
  const [profileFilter, setProfileFilter] = useState("");
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-registrations"] });
    void queryClient.invalidateQueries({ queryKey: ["office-overview"] });
  };

  const setStatus = useMutation({
    mutationFn: async (args: { id: number; status: "Pendente" | "Aprovado" | "Recusado" }) =>
      await api.setRegistrationStatus({ ...args, officeToken: officeToken() }),
    onSuccess: () => {
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível atualizar o cadastro."),
  });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteRegistration({ id, officeToken: officeToken() }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setNotice("Cadastro excluído.");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível excluir."),
  });

  const regs = regsQuery.data?.registrations ?? [];
  const visible = useMemo(() => {
    return regs.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (profileFilter && r.profile !== profileFilter) return false;
      // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e
      // sem maiúsculas dos dois lados, por todas as palavras.
      if (!matchesSearch(`${r.name} ${r.email} ${r.phone} ${r.city} ${r.state} ${r.referredByName} ${r.networkLabel}`, search))
        return false;
      return true;
    });
  }, [regs, statusFilter, profileFilter, search]);

  // Baixa os cadastros exibidos (com os filtros atuais) em CSV, no mesmo
  // padrão da exportação de orçamentos — mesmos dados da tela.
  function exportCsv() {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      ["Data", "Nome", "Perfil", "E-mail", "Telefone", "CPF", "Cidade", "UF", "Quem indicou", "Na rede", "Situação"].map(esc).join(";"),
      ...visible.map((r) =>
        [
          formatDateTime(r.createdAt),
          r.name,
          registrationProfileLabel(r.profile),
          r.email,
          r.phone,
          r.cpf,
          r.city,
          r.state,
          r.referredByName,
          r.networkLabel,
          r.status,
        ]
          .map(esc)
          .join(";"),
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cadastros-rci.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section aria-labelledby="regs-office-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="regs-office-title" className={xl2TitleCls}>
          Cadastros da rede
        </h3>
        <button type="button" className={ghostBtn} onClick={exportCsv} disabled={visible.length === 0}>
          Baixar CSV
        </button>
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}

      {regs.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Resumo dos cadastros por situação e perfil">
          {(
            [
              { label: `${regs.filter((r) => r.status === "Pendente").length} pendente(s)`, active: statusFilter === "Pendente", onClick: () => setStatusFilter(statusFilter === "Pendente" ? "" : "Pendente") },
              { label: `${regs.filter((r) => r.status === "Aprovado").length} aprovado(s)`, active: statusFilter === "Aprovado", onClick: () => setStatusFilter(statusFilter === "Aprovado" ? "" : "Aprovado") },
              { label: `${regs.filter((r) => r.status === "Recusado").length} recusado(s)`, active: statusFilter === "Recusado", onClick: () => setStatusFilter(statusFilter === "Recusado" ? "" : "Recusado") },
              { label: `${regs.filter((r) => r.profile === "consultant").length} consultor(es)`, active: profileFilter === "consultant", onClick: () => setProfileFilter(profileFilter === "consultant" ? "" : "consultant") },
              { label: `${regs.filter((r) => r.profile === "affiliate").length} afiliado(s)`, active: profileFilter === "affiliate", onClick: () => setProfileFilter(profileFilter === "affiliate" ? "" : "affiliate") },
              { label: `${regs.filter((r) => r.profile === "consumer").length} consumidor(es)`, active: profileFilter === "consumer", onClick: () => setProfileFilter(profileFilter === "consumer" ? "" : "consumer") },
            ] as const
          )
            .filter((c) => !c.label.startsWith("0 "))
            .map((c) => (
              <button
                key={c.label}
                type="button"
                aria-pressed={c.active}
                onClick={c.onClick}
                className={
                  c.active
                    ? chipBtnActive
                    : chipBtn
                }
              >
                {c.label}
              </button>
            ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className={labelCls}>
          Situação
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls} aria-label="Filtrar por situação">
            <option value="">Todos</option>
            <option value="Pendente">Pendentes</option>
            <option value="Aprovado">Aprovados</option>
            <option value="Recusado">Recusados</option>
          </select>
        </label>
        <label className={labelCls}>
          Perfil
          <select value={profileFilter} onChange={(e) => setProfileFilter(e.target.value)} className={inputCls} aria-label="Filtrar por perfil do cadastro">
            <option value="">Todos</option>
            <option value="consumer">Consumidores</option>
            <option value="affiliate">Afiliados</option>
            <option value="consultant">Consultores</option>
          </select>
        </label>
        <label className={`${labelCls} min-w-52 flex-1`}>
          Buscar cadastro
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome, e-mail, telefone, cidade ou quem indicou — pode escrever sem acento" className={inputCls} />
        </label>
      </div>
      <SearchCountRow
        clearLabel="Limpar busca e filtros de cadastros"
        onClear={
          search.trim() !== "" || statusFilter !== "" || profileFilter !== ""
            ? () => {
                setSearch("");
                setStatusFilter("");
                setProfileFilter("");
              }
            : undefined
        }
      >
        {regsQuery.isPending ? "Carregando…" : `${visible.length} de ${regs.length} cadastros`}
      </SearchCountRow>
      {regsQuery.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar os cadastros.{" "}
          <button type="button" className="underline" onClick={() => void regsQuery.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {!regsQuery.isPending && !regsQuery.isError && regs.length === 0 && (
        <div className={emptyBoxCls}>
          <p className={lgTitleCls}>Nenhum cadastro recebido</p>
          <p className={centerDimCls}>
            Os cadastros feitos na página de cadastro do site aparecem aqui para
            você aprovar e acompanhar sua rede.
          </p>
        </div>
      )}
      {regs.length > 0 && visible.length === 0 && (
        <p className="mt-4 text-sm text-[var(--dim)]">Nenhum cadastro encontrado nesta busca ou filtro.</p>
      )}
      <ul className="mt-4 space-y-3">
        {visible.map((r) => (
          <RegistrationCard
            key={r.id}
            reg={r}
            canDecide={isOwner}
            confirmDelete={confirmDeleteId === r.id}
            onAskDelete={() => setConfirmDeleteId(r.id)}
            onCancelDelete={() => setConfirmDeleteId(null)}
            onDelete={() => remove.mutate(r.id)}
            onStatus={(status) => setStatus.mutate({ id: r.id, status })}
          />
        ))}
      </ul>
    </section>
  );
}

function RegistrationCard({
  reg,
  canDecide,
  confirmDelete,
  onAskDelete,
  onCancelDelete,
  onDelete,
  onStatus,
}: {
  reg: Registration;
  canDecide: boolean;
  confirmDelete: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
  onStatus: (s: "Pendente" | "Aprovado" | "Recusado") => void;
}) {
  const statusBadge =
    reg.status === "Aprovado"
      ? "bg-[var(--ok)] text-white"
      : reg.status === "Recusado"
        ? "bg-[var(--danger)] text-white"
        : "bg-[var(--gold-strong)] text-[#231a00]";
  return (
    <li className={cardBoxCls}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={boldTitleCls}>{reg.name}</p>
          <p className="text-sm text-[var(--dim)]">
            {registrationProfileLabel(reg.profile)} ·{" "}
            {formatDateTime(reg.createdAt)} · Patrocinador: {reg.sponsor || "—"}
            {reg.networkLabel && (
              <> · Na rede de quem indicou: <strong className="text-[var(--gold)]">{reg.networkLabel}</strong></>
            )}
          </p>
          <p className="text-sm text-[var(--dim)]">
            Código de indicação desta pessoa: <strong className="text-[var(--text)]">{reg.referralCode || "—"}</strong>
            {reg.referredByName && <> · Indicada por: {reg.referredByName} (código {reg.referredByCode})</>}
          </p>
          {reg.profile === "consultant" && (
            <p className="text-sm text-[var(--dim)]">
              Consultor: kit <strong className="text-[var(--text)]">{reg.kitStatus}</strong>
              {" · loja "}
              <strong className="text-[var(--text)]">{reg.storeName || `de ${reg.name}`}</strong>
              {" ("}
              {reg.storeType === "glasses"
                ? "Óculos"
                : reg.storeType === "supplements"
                  ? "Suplementos"
                  : reg.storeType === "diverse"
                    ? "Diversos"
                    : "Loja completa"}
              {") · "}
              {reg.kitStatus === "Kit ativo" && reg.storePublished && reg.status === "Aprovado"
                ? "loja no ar na página de Consultores"
                : "loja ainda não está no ar — confira em Consultores e kits"}
            </p>
          )}
        </div>
        <span className={`px-2.5 py-1 font-display text-sm font-bold ${statusBadge}`}>
          {reg.status}
        </span>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--text)]">
          Ver dados completos
        </summary>
        <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-sm text-[var(--dim)] sm:grid-cols-2">
          <div><dt className="inline font-semibold text-[var(--text)]">E-mail: </dt><dd className="inline">{reg.email || "—"}</dd></div>
          <div><dt className="inline font-semibold text-[var(--text)]">WhatsApp: </dt><dd className="inline">{reg.phone || "—"}</dd></div>
          <div><dt className="inline font-semibold text-[var(--text)]">CPF: </dt><dd className="inline">{reg.cpf || "—"}</dd></div>
          <div><dt className="inline font-semibold text-[var(--text)]">Nascimento: </dt><dd className="inline">{reg.birthDate || "—"}</dd></div>
          <div className="sm:col-span-2">
            <dt className="inline font-semibold text-[var(--text)]">Endereço: </dt>
            <dd className="inline">
              {[reg.street, reg.number, reg.complement, reg.district, reg.city && reg.state ? `${reg.city}/${reg.state}` : reg.city, reg.cep]
                .filter(Boolean)
                .join(", ") || "—"}
            </dd>
          </div>
          <div><dt className="inline font-semibold text-[var(--text)]">Contrato aceito: </dt><dd className="inline">{reg.contractAccepted ? "Sim" : "Não"}</dd></div>
        </dl>
      </details>
      <div className="mt-3 flex flex-wrap gap-2">
        {canDecide && reg.status !== "Aprovado" && (
          <button type="button" className={primaryBtn} aria-label={`Aprovar cadastro de ${reg.name}`} onClick={() => onStatus("Aprovado")}>
            Aprovar
          </button>
        )}
        {canDecide && reg.status !== "Recusado" && (
          <button type="button" className={ghostBtn} aria-label={`Recusar cadastro de ${reg.name}`} onClick={() => onStatus("Recusado")}>
            Recusar
          </button>
        )}
        {canDecide && reg.status !== "Pendente" && (
          <button type="button" className={ghostBtn} aria-label={`Reabrir cadastro de ${reg.name}`} onClick={() => onStatus("Pendente")}>
            Voltar para pendente
          </button>
        )}
        {reg.phone && (
          <a
            href={whatsappLink(reg.phone, `Olá, ${reg.name}! Aqui é da RCI, Rede de Consumo Inteligente. Recebemos o seu cadastro.`)}
            target="_blank"
            rel="noreferrer"
            className={ghostBtn}
          >
            Chamar no WhatsApp
          </a>
        )}
        {canDecide &&
          (confirmDelete ? (
            <>
              <button
                type="button"
                className={alertDangerBoldCls}
                aria-label={`Confirmar exclusão do cadastro de ${reg.name}`}
                onClick={onDelete}
              >
                Confirmar exclusão
              </button>
              <button type="button" className={ghostBtn} onClick={onCancelDelete}>
                Cancelar
              </button>
            </>
          ) : (
            <button type="button" className={ghostBtn} aria-label={`Excluir cadastro de ${reg.name}`} onClick={onAskDelete}>
              Excluir
            </button>
          ))}
      </div>
    </li>
  );
}

/* ---------------- Ajustes ---------------- */

function SettingsSection() {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings({}),
  });
  const [whatsapp, setWhatsapp] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [officialEmail, setOfficialEmail] = useState("");
  const [supportHours, setSupportHours] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [pixReceiverName, setPixReceiverName] = useState("");
  const [pixReceiverCity, setPixReceiverCity] = useState("");
  const [companyLegalName, setCompanyLegalName] = useState("");
  const [companyCnpj, setCompanyCnpj] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (settingsQuery.data && !loaded) {
      setWhatsapp(settingsQuery.data.whatsapp);
      setAnnouncement(settingsQuery.data.announcement);
      setOfficialEmail(settingsQuery.data.officialEmail);
      setSupportHours(settingsQuery.data.supportHours);
      setPixKey(formatCnpjInput(settingsQuery.data.pixKey));
      setPixReceiverName(settingsQuery.data.pixReceiverName);
      setPixReceiverCity(settingsQuery.data.pixReceiverCity);
      setCompanyLegalName(settingsQuery.data.companyLegalName);
      setCompanyCnpj(settingsQuery.data.companyCnpj);
      setCompanyAddress(settingsQuery.data.companyAddress);
      setLoaded(true);
    }
  }, [settingsQuery.data, loaded]);

  const save = useMutation({
    mutationFn: async () =>
      await api.updateSettings({ whatsapp, announcement, officialEmail, supportHours, pixKey, pixReceiverName, pixReceiverCity, companyLegalName, companyCnpj, companyAddress, officeToken: officeToken() }),
    onSuccess: () => {
      setNotice("Ajustes salvos. A loja já está usando os novos dados.");
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível salvar os ajustes."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Sem os ajustes carregados, os campos estão vazios: salvar assim
    // apagaria o WhatsApp, a chave Pix e os dados da empresa já salvos.
    if (!loaded) return;
    save.mutate();
  }

  // O que falta em cada área, lido dos campos como estão na tela agora:
  // o aviso dentro da área reage na hora, antes mesmo de salvar.
  const missingCompany = [
    !companyLegalName.trim() && "razão social",
    !companyCnpj.trim() && "CNPJ",
    !companyAddress.trim() && "endereço",
  ].filter((x): x is string => Boolean(x));
  const missingPixReceiver = [
    !pixReceiverName.trim() && "nome do recebedor",
    !pixReceiverCity.trim() && "cidade do recebedor",
  ].filter((x): x is string => Boolean(x));

  // Situação do que está SALVO (não do que está sendo digitado): é o resumo
  // no topo da página, com um atalho para cada área dos ajustes.
  const saved = settingsQuery.data;
  const savedMissingCompany = saved
    ? [
        !saved.companyLegalName && "razão social",
        !saved.companyCnpj && "CNPJ",
        !saved.companyAddress && "endereço",
      ].filter((x): x is string => Boolean(x))
    : [];
  const statusItems: { anchor: string; label: string; ok: boolean; note: string }[] =
    saved
      ? [
          {
            anchor: "settings-empresa",
            label: "Dados da empresa",
            ok: savedMissingCompany.length === 0,
            note:
              savedMissingCompany.length === 0
                ? "Aparecem no rodapé e nas páginas oficiais"
                : `Falta: ${savedMissingCompany.join(", ")} — não aparece no site`,
          },
          {
            anchor: "settings-pix",
            label: "Chave Pix",
            ok: isValidCnpj(saved.pixKey),
            note: isValidCnpj(saved.pixKey)
              ? "Chave Pix CNPJ cadastrada — QR Code e copia e cola automáticos ativos"
              : saved.pixKey
                ? "A chave salva não é um CNPJ válido — o QR Code não sai dela"
                : "Sem a chave CNPJ, o Pix não gera QR Code real",
          },
          {
            anchor: "settings-contato",
            label: "WhatsApp",
            ok: Boolean(saved.whatsapp),
            note: saved.whatsapp
              ? saved.whatsapp
              : "Botões de WhatsApp não aparecem no site",
          },
          {
            anchor: "settings-contato",
            label: "E-mail oficial",
            ok: Boolean(saved.officialEmail),
            note: saved.officialEmail || "Remetente das cobranças e dos códigos",
          },
          {
            anchor: "settings-contato",
            label: "Horário de atendimento",
            ok: Boolean(saved.supportHours),
            note: saved.supportHours
              ? saved.supportHours
              : "Não aparece no cartão de atendimento da loja",
          },
        ]
      : [];

  return (
    <section aria-labelledby="settings-office-title">
      <h3 id="settings-office-title" className={xl2TitleCls}>
        Ajustes da loja
      </h3>
      <p className="mt-2 max-w-2xl text-sm text-[var(--dim)]">
        Tudo o que o site mostra de identificação da empresa, pagamento por
        Pix e canais de atendimento vem daqui. Cada área abaixo explica o que
        os campos fazem e onde aparecem. Campo vazio não aparece no site: o
        que não estiver cadastrado aqui simplesmente não é mostrado — nenhum
        dado é inventado — e a área avisa o que está faltando.
      </p>
      {settingsQuery.isError && (
        <p role="alert" className="mt-4 max-w-2xl border border-[var(--danger)] px-4 py-3 text-sm text-[var(--text)]">
          Não foi possível carregar os ajustes salvos. Enquanto eles não
          carregam, o salvamento fica travado — assim nenhum dado já
          cadastrado (WhatsApp, chave Pix, dados da empresa) é apagado por
          engano.{" "}
          <button type="button" className="font-bold underline" onClick={() => void settingsQuery.refetch()}>
            Tentar carregar de novo
          </button>
        </p>
      )}
      {settingsQuery.isPending && (
        <p className="mt-4 text-sm text-[var(--dim)]">Carregando os ajustes salvos…</p>
      )}
      {loaded && saved && (
        <div className="mt-4 max-w-2xl rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4">
          <h4 className={boldTitleCls}>Situação de cada área</h4>
          <ul className="mt-2 space-y-2">
            {statusItems.map((item) => (
              <li key={item.label} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <a href={`#${item.anchor}`} className="font-semibold text-[var(--text)] underline">
                  {item.label}
                </a>
                <span
                  className={`rounded-[6px] border px-2 py-0.5 text-xs font-bold ${
                    item.ok
                      ? "border-[var(--ok)] text-[var(--ok)]"
                      : "border-[var(--danger)] text-[var(--danger)]"
                  }`}
                >
                  {item.ok ? "Cadastrado" : "Falta cadastrar"}
                </span>
                <span className="text-[var(--dim)]">{item.note}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-[var(--dim)]">
            A situação mostra o que está salvo agora. Ao mexer num campo, o
            aviso dentro da área mostra na hora o que muda — e o novo valor
            passa a valer no site depois de salvar no fim desta página.
          </p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="mt-4 max-w-2xl">
        <div id="settings-empresa" className="scroll-mt-24 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4">
          <h4 className={lgTitleCls}>Dados da empresa</h4>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Razão social, CNPJ e endereço são a identificação oficial da RCI.
            Eles aparecem no rodapé do site e nas páginas oficiais (Sobre a
            RCI, Termos de Uso e Política de Privacidade) — mas só o que
            estiver preenchido aqui. Enquanto um campo estiver vazio, ele não
            aparece em lugar nenhum: o site mostra só o nome RCI, sem inventar
            razão social, CNPJ ou endereço.
          </p>
          {loaded && missingCompany.length > 0 && (
            <p role="alert" className={alertBoxMtCls}>
              Falta cadastrar: {missingCompany.join(", ")}. Enquanto estiver
              vazio, esse dado não aparece no rodapé nem nas páginas oficiais
              do site.
            </p>
          )}
          <label className={`${labelCls} mt-4`}>
            Razão social
            <input
              {...FIELDS.updateSettings.companyLegalName}
              value={companyLegalName}
              onChange={(e) => setCompanyLegalName(e.target.value)}
              placeholder="Ex.: RCI Rede de Consumo Inteligente LTDA"
              className={inputCls}
            />
            <span className={hintCls}>
              O nome completo da empresa, como está no CNPJ. É esse nome que o
              rodapé e as páginas oficiais mostram.
            </span>
          </label>
          <label className={`${labelCls} mt-4`}>
            CNPJ
            <input
              {...FIELDS.updateSettings.companyCnpj}
              value={companyCnpj}
              onChange={(e) => setCompanyCnpj(formatCnpjInput(e.target.value))}
              placeholder="00.000.000/0001-00"
              inputMode="numeric"
              className={inputCls}
            />
            <span className={hintCls}>
              O CNPJ da empresa. Aparece no rodapé e nas páginas oficiais
              junto da razão social.
            </span>
          </label>
          <label className={`${labelCls} mt-4`}>
            Endereço da empresa
            <input
              {...FIELDS.updateSettings.companyAddress}
              value={companyAddress}
              onChange={(e) => setCompanyAddress(e.target.value)}
              placeholder="Rua, número, bairro, cidade – UF, CEP"
              className={inputCls}
            />
            <span className={hintCls}>
              O endereço oficial da empresa, mostrado no rodapé e nas páginas
              oficiais.
            </span>
          </label>
        </div>
        <div id="settings-pix" className="mt-4 scroll-mt-24 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4">
          <h4 className={lgTitleCls}>Chave Pix</h4>
          <p className="mt-1 text-sm text-[var(--dim)]">
            A chave Pix é o que permite ao site gerar o QR Code e o código
            copia e cola reais das cobranças e da compra direta. A chave da
            RCI é o CNPJ da empresa. O nome e a cidade do recebedor entram no
            QR Code: é o nome que quem paga confere na tela do banco antes de
            confirmar o pagamento.
          </p>
          {loaded && !pixKey.trim() && (
            <p role="alert" className={alertBoxMtCls}>
              Chave Pix não cadastrada: sem ela, o site <strong>não gera QR
              Code real</strong> — as cobranças por Pix saem sem o QR Code e
              sem o copia e cola, e a compra direta não recebe por Pix na
              tela; o pagamento precisa ser combinado no atendimento.
              Cadastre a chave CNPJ da empresa para o Pix funcionar sozinho.
            </p>
          )}
          {loaded && pixKey.trim() && !isValidCnpj(pixKey) && (
            <p role="alert" className={alertBoxMtCls}>
              A chave Pix precisa ser o <strong>CNPJ válido da empresa</strong>{" "}
              (14 números, com os dígitos verificadores certos). Do jeito que
              está, salvar é recusado e o site <strong>não gera QR Code nem
              copia e cola</strong> a partir dela. Confira o CNPJ da RCI e
              corrija aqui.
            </p>
          )}
          {loaded && pixKey.trim() && missingPixReceiver.length > 0 && (
            <p role="alert" className={alertBoxMtCls}>
              Falta cadastrar: {missingPixReceiver.join(" e ")}. Sem eles, o
              QR Code sai com o nome genérico “RCI” na tela do banco de quem
              paga.
            </p>
          )}
          <label className={`${labelCls} mt-4`}>
            Chave Pix da RCI (a chave CNPJ da empresa)
            <input
              {...FIELDS.updateSettings.pixKey}
              value={pixKey}
              onChange={(e) => setPixKey(formatCnpjInput(e.target.value))}
              placeholder="00.000.000/0001-00"
              inputMode="numeric"
              className={inputCls}
            />
            <span className={hintCls}>
              É a chave que recebe o dinheiro das vendas e das cobranças. Com
              ela cadastrada, toda cobrança por Pix gerada no Escritório nasce
              com o QR Code e o código copia e cola dela, no valor e no
              vencimento certos. As cobranças no cartão não dependem da chave
              Pix — e a RCI não trabalha com boleto.
            </span>
          </label>
          <label className={`${labelCls} mt-4`}>
            Nome do recebedor do Pix (como aparece no banco de quem paga)
            <input
              {...FIELDS.updateSettings.pixReceiverName}
              value={pixReceiverName}
              onChange={(e) => setPixReceiverName(e.target.value)}
              placeholder="Ex.: RCI Rede de Consumo Inteligente"
              className={inputCls}
            />
            <span className={`mt-1 block text-xs font-normal ${pixReceiverName.length > 25 ? "font-bold text-[var(--danger)]" : "text-[var(--dim)]"}`}>
              {pixReceiverName.length}/25 caracteres — o padrão Pix aceita no máximo 25 no nome do recebedor; acima disso o banco de quem paga pode cortar ou recusar o QR Code.
            </span>
          </label>
          <label className={`${labelCls} mt-4`}>
            Cidade do recebedor do Pix
            <input
              {...FIELDS.updateSettings.pixReceiverCity}
              value={pixReceiverCity}
              onChange={(e) => setPixReceiverCity(e.target.value)}
              placeholder="Ex.: Manaus"
              className={inputCls}
            />
            <span className={hintCls}>
              A cidade entra no QR Code junto do nome do recebedor — é a
              cidade da conta que recebe o Pix.
            </span>
          </label>
        </div>
        <div id="settings-contato" className="mt-4 scroll-mt-24 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4">
          <h4 className={lgTitleCls}>WhatsApp, e-mail oficial e horário</h4>
          <p className="mt-1 text-sm text-[var(--dim)]">
            São os canais oficiais da RCI: o WhatsApp é o atendimento que o
            cliente vê no site, o e-mail oficial aparece no cartão de
            atendimento da loja e é o remetente de tudo o que o site envia
            sozinho, e o horário de atendimento só aparece no site se estiver
            escrito aqui — o site não inventa horário nenhum.
          </p>
          {loaded && !whatsapp.trim() && (
            <p role="alert" className={alertBoxMtCls}>
              WhatsApp não cadastrado: os botões de atendimento por WhatsApp
              não aparecem na loja, na Central de Ajuda nem na confirmação do
              cadastro.
            </p>
          )}
          <label className={`${labelCls} mt-4`}>
            WhatsApp oficial da RCI (com DDD)
            <input
              {...FIELDS.updateSettings.whatsapp}
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="Ex.: 5592999999999"
              className={inputCls}
            />
            <span className={hintCls}>
              É o número dos botões de WhatsApp da loja, da Central de Ajuda e
              da confirmação do cadastro — é para ele que o cliente chama.
              Deixe vazio para não mostrar os botões.
            </span>
          </label>
          {loaded && !officialEmail.trim() && (
            <p role="alert" className={alertBoxMtCls}>
              E-mail oficial vazio: ao salvar assim, o site volta a usar o
              e-mail oficial padrão da RCI (rededeconsumointeligenterci@gmail.com)
              como remetente.
            </p>
          )}
          <label className={`${labelCls} mt-4`}>
            E-mail oficial da RCI (remetente das cobranças e códigos)
            <input
              {...FIELDS.updateSettings.officialEmail}
              type="email"
              value={officialEmail}
              onChange={(e) => setOfficialEmail(e.target.value)}
              placeholder="rededeconsumointeligenterci@gmail.com"
              className={inputCls}
            />
            <span className={hintCls}>
              É o e-mail de onde saem, automaticamente, as cobranças, os
              códigos de acesso dos donos e os códigos de recuperação de
              senha. Ele precisa estar conectado ao Gmail do Muse para os
              envios saírem dele — veja a explicação na seção Cobranças.
            </span>
          </label>
          <label className={`${labelCls} mt-4`}>
            Horário de atendimento
            <input
              {...FIELDS.updateSettings.supportHours}
              value={supportHours}
              onChange={(e) => setSupportHours(e.target.value)}
              placeholder="Ex.: Segunda a sexta, das 8h às 18h"
              className={inputCls}
            />
            <span className={hintCls}>
              Escreva o horário como a equipe atende de verdade. Ele aparece
              no cartão de atendimento da loja e na Central de Ajuda. Deixe
              vazio para não mostrar horário nenhum — o site nunca inventa um
              horário de atendimento.
            </span>
          </label>
          {loaded && !supportHours.trim() && (
            <p className="mt-3 text-sm text-[var(--dim)]">
              Agora está vazio: nenhum horário de atendimento aparece no
              cartão de atendimento da loja nem na Central de Ajuda.
            </p>
          )}
        </div>
        <div id="settings-aviso" className="mt-4 scroll-mt-24 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4">
          <h4 className={lgTitleCls}>Aviso no topo da loja</h4>
          <label className={`${labelCls} mt-3`}>
            Texto do aviso
            <input
              {...FIELDS.updateSettings.announcement}
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder="Ex.: Frete a combinar no atendimento"
              className={inputCls}
            />
            <span className={hintCls}>
              Aparece numa faixa no topo da vitrine, visível para todo
              visitante. Deixe vazio para esconder a faixa.
            </span>
          </label>
          {loaded && !announcement.trim() && (
            <p className="mt-3 text-sm text-[var(--dim)]">
              Agora está vazio: nenhuma faixa de aviso aparece no topo da loja.
            </p>
          )}
        </div>
        {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}
        <button type="submit" disabled={save.isPending || settingsQuery.isPending || !loaded} className={`${primaryBtn} mt-4`}>
          {save.isPending ? "Salvando…" : "Salvar ajustes"}
        </button>
        {!loaded && !settingsQuery.isPending && (
          <p className="mt-2 text-sm text-[var(--dim)]">
            O botão de salvar libera quando os ajustes salvos terminarem de carregar.
          </p>
        )}
      </form>
      <div className="mt-4 max-w-2xl rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4">
        <h4 className={boldTitleCls}>Cadastros sem indicação</h4>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Os cadastros feitos sem código de indicação entram vinculados
          direto à rede da RCI, sem um consultor responsável individual.
        </p>
      </div>
    </section>
  );
}
