import { lazy, Suspense, useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, Copy, Eye, EyeOff, Share2, ShieldCheck } from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, formatDateTime, STORE_TYPE_LABELS, STORE_TYPES, type StoreType, linkCls, statNumCls, alertDangerCls, cardBoxCls, chipStrongCls, alertDangerMtCls, chipPlainCls, kickerCls, boldTitleCls, lgTitleCls, xl2TitleCls, centerDimCls, xlTitleCls, goldBoxCls } from "./lib";
import { catalogShareText, StoreShareButtons } from "./StoreShare";
import { NetworkTree } from "./ArvoreRede";
import { inviteText, MateriaisDeVenda } from "./Materiais";
import { EmailFailureHelp, EmailServiceBanner } from "./EmailAvisos";
import { StatusHistory } from "./Historico";
// O pagamento Pix (QR Code) carrega sob demanda: só quando a pessoa tem
// uma cobrança Pix aberta para ver.
const PixPayment = lazy(() =>
  import("./PixQr").then((m) => ({ default: m.PixPayment })),
);
// NÃO importar "@hatch/space-sdk/pdf" (PdfViewer) aqui — NUNCA, nem com
// lazy: o pdf.js tem 1,44 MB (72% do pacote) e a plataforma publica o site
// num arquivo único, então ele entrava no download obrigatório de TODA
// abertura e o site ficava preso no "Carregando…" no telefone (causa raiz
// das travas de abertura de 2026-12-04/05). A apostila abre pelo link
// direto do arquivo (ver BookletFile abaixo): o PDF abre no leitor do
// próprio aparelho, fora do pacote do site. O build (client/build.mjs)
// recusa publicar se o pacote passar de 900 KB, para isso não voltar.

const FIELDS = actionFields<typeof Actions>();

const inputCls =
  "mt-1 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)]";
const labelCls = "block text-sm font-medium text-[var(--text)]";

type LoginData = ApiResponse<typeof api, "verifyLogin">;

/* Selo de situação do atendimento, com as mesmas três situações que o
 * Escritório usa: Novo, Em atendimento e Resolvido. */
function ticketStatusBadgeCls(status: string): string {
  if (status === "Resolvido") return "bg-[var(--ok)] text-white";
  if (status === "Em atendimento")
    return "bg-[var(--accent)] text-[var(--accent-text)]";
  return "bg-[var(--gold-strong)] text-[#231a00]";
}

/* Botão de copiar a chave Pix de uma cobrança que tem a chave guardada mas
 * ainda não tem o código Pix copia e cola (payload). Mesmo comportamento do
 * botão do PixPayment: confirma com "Chave copiada" por alguns segundos. */
function PixKeyCopyButton({ pixKey }: { pixKey: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copiar chave Pix"
      className="mt-2 inline-flex w-full items-center justify-center gap-2 bg-[var(--accent)] px-4 py-3 font-display text-base font-bold text-[var(--accent-text)] sm:w-auto"
    >
      {copied ? (
        <Check size={18} aria-hidden="true" />
      ) : (
        <Copy size={18} aria-hidden="true" />
      )}
      {copied ? "Chave copiada" : "Copiar chave Pix"}
    </button>
  );
}

/* Percentual REAL gravado na comissão (pontos-base → %), mostrado só
 * quando o Escritório definiu um percentual maior que zero — 0% é o
 * "a definir" da RCI e não vira número na tela. */
function formatPercentBp(bp: number): string {
  return `${(bp / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

/* Data de venda gravada como AAAA-MM-DD (venda do contrato B2B), no
 * mesmo formato que o Escritório usa. */
function formatSaleDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function chargeOverdue(dueDate: string): boolean {
  if (!dueDate) return false;
  const [y = 1970, m = 1, d = 1] = dueDate.split("-").map(Number);
  const due = Date.UTC(y, m - 1, d);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return due < today;
}

export function Conta({
  officialEmail,
  onGoRegister,
  onGoStore,
}: {
  officialEmail: string;
  onGoRegister?: () => void;
  onGoStore?: () => void;
}) {
  const [tab, setTab] = useState<"entrar" | "recuperar">("entrar");
  const [session, setSession] = useState<LoginData | null>(null);
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null);
  const [chargesFilter, setChargesFilter] = useState<"todas" | "abertas" | "vencidas" | "pagas">("todas");

  if (session?.ok) {
    const openCharges = session.boletos.filter(
      (b) => b.status === "Pendente" || b.status === "Enviado",
    );
    const openTotal = openCharges.reduce((sum, b) => sum + b.amountCents, 0);
    const overdueCharges = openCharges.filter((b) => chargeOverdue(b.dueDate));
    const visibleCharges = session.boletos
      .filter((b) => {
        if (chargesFilter === "abertas") return b.status === "Pendente" || b.status === "Enviado";
        if (chargesFilter === "vencidas") return (b.status === "Pendente" || b.status === "Enviado") && chargeOverdue(b.dueDate);
        if (chargesFilter === "pagas") return b.status === "Pago";
        return true;
      })
      // Ordem por urgência: vencidas primeiro (vencimento mais antigo no
      // topo), depois as abertas por vencimento, e pagas/canceladas por
      // último — a pessoa vê primeiro o que precisa resolver.
      .sort((a, b) => {
        const rank = (x: (typeof session.boletos)[number]) => {
          const open = x.status === "Pendente" || x.status === "Enviado";
          if (open && chargeOverdue(x.dueDate)) return 0;
          if (open) return 1;
          return 2;
        };
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
      });
    const visibleTotal = visibleCharges.reduce((sum, b) => sum + b.amountCents, 0);
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-5 py-6">
          <h1 className={xl2TitleCls}>
            Olá, {session.name.split(" ")[0] || "bem-vindo(a)"}!
          </h1>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {session.name}
            {session.profile && <> · {session.profile}</>}
            {session.registrationStatus && (
              <> · Cadastro: {session.registrationStatus}</>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setSession(null);
              setCredentials(null);
            }}
            className="mt-4 border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)]"
          >
            Sair da conta
          </button>
        </div>

        {credentials && (
          <AccountSummary
            email={credentials.email}
            password={credentials.password}
            boletos={session.boletos}
          />
        )}

        {credentials && (
          <AffiliateArea
            email={credentials.email}
            password={credentials.password}
            boletos={session.boletos}
            onGoRegister={onGoRegister}
          />
        )}

        {credentials && (
          <MySupportTickets
            email={credentials.email}
            password={credentials.password}
          />
        )}

        <h3 id="minhas-cobrancas" className="mt-8 scroll-mt-36 font-display text-xl font-bold text-[var(--text)]">
          Minhas cobranças
        </h3>
        {session.boletos.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Nenhuma cobrança no seu e-mail até agora. Quando a RCI gerar uma
            cobrança para você — por Pix ou no cartão —, ela chega no seu
            e-mail ({officialEmail ? `enviado de ${officialEmail}` : "do e-mail oficial da RCI"}) e também aparece aqui.
          </p>
        ) : (
          <>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <span className={chipPlainCls}>
              Em aberto: {openCharges.length} · {brl.format(openTotal / 100)}
            </span>
            {overdueCharges.length > 0 && (
              <span className="bg-[var(--danger)] px-3 py-1.5 font-bold text-white">
                {overdueCharges.length} vencida(s) — pague ou fale com a RCI
              </span>
            )}
          </div>
          <div className="mt-3 flex gap-1.5" role="group" aria-label="Filtrar minhas cobranças">
            {(
              [
                { id: "todas", label: "Todas" },
                { id: "abertas", label: "Em aberto" },
                { id: "vencidas", label: "Vencidas" },
                { id: "pagas", label: "Pagas" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={chargesFilter === f.id}
                onClick={() => setChargesFilter(f.id)}
                className={
                  chargesFilter === f.id
                    ? "bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--accent-text)]"
                    : "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
                }
              >
                {f.label}
              </button>
            ))}
          </div>
          {visibleCharges.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--dim)]">Nenhuma cobrança neste filtro.</p>
          ) : (
          <>
          <p className="mt-3 text-sm font-semibold text-[var(--text)]" role="status">
            Total neste filtro: {brl.format(visibleTotal / 100)} · {visibleCharges.length}{" "}
            {visibleCharges.length === 1 ? "cobrança" : "cobranças"}
            {chargesFilter === "todas" && overdueCharges.length > 0
              ? " · as vencidas aparecem primeiro"
              : ""}
          </p>
          <ul className="mt-3 space-y-3">
            {visibleCharges.map((b) => {
              const isOpen = b.status === "Pendente" || b.status === "Enviado";
              const isOverdue = isOpen && chargeOverdue(b.dueDate);
              const chargeLabel =
                b.status === "Pago"
                  ? "Paga"
                  : b.status === "Cancelado"
                    ? "Cancelada"
                    : isOverdue
                      ? "Vencida"
                      : "Em aberto";
              const chargeBadgeCls =
                b.status === "Pago"
                  ? "bg-[var(--ok)] text-white"
                  : b.status === "Cancelado"
                    ? "bg-[var(--surface-alt)] text-[var(--dim)]"
                    : isOverdue
                      ? "bg-[var(--danger)] text-white"
                      : "bg-[var(--gold-strong)] text-[#231a00]";
              return (
              <li
                key={b.id}
                className={cardBoxCls}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className={boldTitleCls}>
                    {b.description || "Cobrança RCI"}
                  </p>
                  <p className={lgTitleCls}>
                    {brl.format(b.amountCents / 100)}
                  </p>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className={`px-2.5 py-1 text-xs font-extrabold ${chargeBadgeCls}`}>
                    {chargeLabel}
                  </span>
                  <span className="border border-[var(--border)] px-2.5 py-1 text-xs font-bold text-[var(--text)]">
                    {b.paymentMethod === "cartao" ? "Pagamento no cartão" : "Pagamento por Pix"}
                  </span>
                  {b.installmentNumber && b.installmentCount && (
                    <span className="border border-[var(--border)] px-2.5 py-1 text-xs font-bold text-[var(--text)]">
                      Parcela {b.installmentNumber} de {b.installmentCount}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-[var(--dim)]">
                  {b.dueDate ? (
                    <>Vencimento: {b.dueDate}</>
                  ) : (
                    "Sem data de vencimento registrada"
                  )}
                  {isOverdue && (
                    <span className="font-bold text-[var(--danger)]">
                      {" "}· já venceu — pague ou fale com a RCI
                    </span>
                  )}
                </p>
                <p className="mt-1.5 text-sm">
                  <span className="font-semibold text-[var(--text)]">Status do pagamento: </span>
                  {b.status === "Pago" ? (
                    <span className="font-semibold text-[var(--ok)]">
                      Pago — pagamento confirmado, nada mais a fazer.
                    </span>
                  ) : b.status === "Cancelado" ? (
                    <span className="text-[var(--dim)]">
                      Cancelada — você não precisa pagar esta cobrança.
                    </span>
                  ) : b.paymentMethod === "cartao" ? (
                    <span className="text-[var(--text)]">
                      Em aberto — o pagamento é concluído com a RCI pelo
                      e-mail da cobrança, como explicado abaixo.
                    </span>
                  ) : b.pixPayload ? (
                    <span className="text-[var(--text)]">
                      Em aberto — pague pelo QR Code ou pelo código Pix
                      abaixo; quando a RCI confirmar o recebimento, o status
                      muda para Pago aqui.
                    </span>
                  ) : b.pixKey ? (
                    <span className="text-[var(--text)]">
                      Em aberto — pague pela chave Pix abaixo, no aplicativo
                      do seu banco; quando a RCI confirmar o recebimento, o
                      status muda para Pago aqui.
                    </span>
                  ) : (
                    <span className="text-[var(--text)]">
                      Em aberto — o pagamento ainda não está disponível
                      aqui; fale com a RCI no atendimento para combinar.
                      Quando a RCI confirmar um pagamento, o status muda
                      para Pago aqui.
                    </span>
                  )}
                </p>
                <p className="mt-1.5 text-sm">
                  <span className="font-semibold text-[var(--text)]">E-mail da cobrança: </span>
                  {b.emailStatus === "Enviado" ? (
                    <span className="font-semibold text-[var(--ok)]">
                      Enviado{b.sentAt ? ` em ${formatDateTime(b.sentAt)}` : ""}
                      {officialEmail ? `, de ${officialEmail}` : ""} — confira sua caixa de entrada e o spam.
                    </span>
                  ) : b.emailStatus === "Enviando" ? (
                    <span className="text-[var(--dim)]">
                      envio em andamento — a confirmação aparece aqui assim que o e-mail sair.
                    </span>
                  ) : b.emailStatus === "Falhou" ? (
                    <span className="font-semibold text-[var(--danger)]">
                      o envio falhou{b.emailNote ? ` — ${b.emailNote}` : ""}.{" "}
                      {b.paymentMethod === "cartao"
                        ? "Chame a RCI no WhatsApp para concluir o pagamento no cartão."
                        : b.pixPayload || b.pixKey
                          ? "Você pode pagar por aqui mesmo, pelas instruções de pagamento abaixo."
                          : "Fale com a RCI no atendimento para combinar o pagamento."}
                    </span>
                  ) : (
                    <span className="text-[var(--dim)]">
                      ainda não enviado.{" "}
                      {b.paymentMethod === "cartao"
                        ? "Chame a RCI no WhatsApp para concluir o pagamento no cartão."
                        : b.pixPayload || b.pixKey
                          ? "Você pode pagar por aqui mesmo, pelas instruções de pagamento abaixo."
                          : "Fale com a RCI no atendimento para combinar o pagamento."}
                    </span>
                  )}
                </p>
                {b.status === "Pago" || b.status === "Cancelado" ? null : b.paymentMethod === "cartao" ? (
                  <div className="mt-3 border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3">
                    <p className={boldTitleCls}>
                      Como pagar no cartão
                    </p>
                    <p className="mt-1 text-sm text-[var(--text)]">
                      O pagamento desta cobrança é concluído com a RCI pelo
                      e-mail da cobrança: abra o e-mail enviado para você e
                      siga as instruções dele para pagar no cartão. Se o
                      e-mail não chegou, chame a RCI no WhatsApp.
                    </p>
                    <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-[var(--text)]">
                      <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--accent)]" />
                      <span>
                        A RCI não pede os dados do seu cartão aqui no site:
                        nunca digite número, validade ou código de segurança
                        do cartão nesta página. Se alguma página ou mensagem
                        pedir isso em nome da RCI, não informe e fale com a
                        RCI.
                      </span>
                    </p>
                  </div>
                ) : b.pixPayload ? (
                  <Suspense fallback={<p className="mt-3 text-sm text-[var(--dim)]">Carregando o pagamento Pix…</p>}>
                    <PixPayment payload={b.pixPayload} payerName={b.payerName} amountCents={b.amountCents} />
                  </Suspense>
                ) : b.pixKey ? (
                  <div className="mt-3">
                    <p className="break-all text-sm text-[var(--text)]">
                      <span className="font-semibold">Chave Pix:</span> {b.pixKey}
                    </p>
                    <PixKeyCopyButton pixKey={b.pixKey} />
                    <p className="mt-2 border-2 border-[var(--gold-strong)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm font-semibold text-[var(--text)]">
                      Antes de confirmar no aplicativo do banco, confira: o
                      recebedor deve ser a <strong>RCI</strong> e o valor,{" "}
                      <strong>{brl.format(b.amountCents / 100)}</strong>. Se
                      aparecer outro nome ou outro valor,{" "}
                      <strong>não pague</strong> e fale com a RCI.
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-[var(--dim)]">
                    Esta cobrança ainda está sem o QR Code Pix. Fale com a RCI
                    no atendimento para combinar o pagamento.
                  </p>
                )}
              </li>
              );
            })}
          </ul>
          </>
          )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-6 shadow-sm sm:px-7">
        <h1 className={xl2TitleCls}>
          Minha conta
        </h1>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Entre com o e-mail do seu cadastro e a sua senha para ver suas
          cobranças, seus cursos, sua rede e a sua loja.
        </p>
        <div className="mt-5 flex gap-1 bg-[var(--surface-alt)] p-1" role="group" aria-label="Acesso à conta">
          <button
            type="button"
            aria-pressed={tab === "entrar"}
            onClick={() => setTab("entrar")}
            className={
              tab === "entrar"
                ? "flex-1 bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)] shadow-sm"
                : "flex-1 px-4 py-2 font-semibold text-[var(--text)]"
            }
          >
            Entrar
          </button>
          <button
            type="button"
            aria-pressed={tab === "recuperar"}
            onClick={() => setTab("recuperar")}
            className={
              tab === "recuperar"
                ? "flex-1 bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)] shadow-sm"
                : "flex-1 px-4 py-2 font-semibold text-[var(--text)]"
            }
          >
            Recuperar senha
          </button>
        </div>

        {tab === "entrar" ? (
          <>
            <div className="mt-5 border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3 text-sm text-[var(--text)]">
              <p className="font-display font-bold">
                Acabou de se cadastrar? Entre com a senha que você criou.
              </p>
              <p className="mt-1">
                A senha é criada na etapa 1 do cadastro: entre abaixo com o
                e-mail do cadastro e essa senha. Só quem se cadastrou antes,
                ainda sem senha, usa o botão{" "}
                <strong>“Recuperar senha / primeiro acesso”</strong>: um código
                de 6 números chega no e-mail, vale por 1 hora, e com ele a
                senha é criada.
              </p>
              <button
                type="button"
                onClick={() => setTab("recuperar")}
                className="mt-3 bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)]"
              >
                Criar minha senha (primeiro acesso)
              </button>
            </div>
            <LoginForm
              onSuccess={(data, email, password) => {
                setSession(data);
                setCredentials({ email, password });
              }}
              onGoRecover={() => setTab("recuperar")}
            />
          </>
        ) : (
          <>
            <EmailServiceBanner />
            <RecoverForm
              officialEmail={officialEmail}
              onDone={() => setTab("entrar")}
              onGoRegister={onGoRegister}
            />
          </>
        )}
        {onGoStore && (
          <button
            type="button"
            onClick={onGoStore}
            className="mt-5 w-full border-2 border-[var(--accent)] px-4 py-3 font-display font-bold text-[var(--text)]"
          >
            Ir para a loja
          </button>
        )}
      </div>
    </div>
  );
}

function LoginForm({
  onSuccess,
  onGoRecover,
}: {
  onSuccess: (data: LoginData, email: string, password: string) => void;
  onGoRecover: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [needsFirstAccess, setNeedsFirstAccess] = useState(false);

  const login = useMutation({
    mutationFn: async () => await api.verifyLogin({ email, password }),
    onSuccess: (data) => {
      if (data.ok) {
        onSuccess(data, email, password);
      } else if (data.needsFirstAccess) {
        // O servidor confirmou: este e-mail TEM cadastro, mas a senha
        // ainda não foi criada. Não é "senha errada" — é primeiro acesso.
        setNeedsFirstAccess(true);
      } else {
        setError(
          "E-mail ou senha não conferem. Se você ainda não criou uma senha, use “Recuperar senha / primeiro acesso” para receber o código por e-mail.",
        );
      }
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível entrar. Tente de novo."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNeedsFirstAccess(false);
    if (!email.trim()) return setError("Informe seu e-mail.");
    if (!password) return setError("Informe sua senha.");
    login.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
      <label className={labelCls}>
        E-mail do cadastro
        <input
          {...FIELDS.verifyLogin.email}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          className={inputCls}
        />
      </label>
      <label className={labelCls}>
        Senha
        <span className="relative mt-1 block">
          <input
            {...FIELDS.verifyLogin.password}
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 pr-12 text-[var(--text)]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-[var(--dim)]"
          >
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </span>
      </label>
      {needsFirstAccess && (
        <div role="alert" className="border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3 text-sm text-[var(--text)]">
          <p>
            <strong>Este e-mail tem cadastro na RCI, mas ainda não tem senha.</strong>{" "}
            Isso acontece com quem se cadastrou antes de a senha passar a ser
            criada no cadastro. Toque no botão abaixo, receba o código de 6
            números no seu e-mail (ele vale por 1 hora) e crie a sua senha.
          </p>
          <button
            type="button"
            onClick={onGoRecover}
            className="mt-3 bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)]"
          >
            Criar minha senha agora
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className={alertDangerCls}>
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={login.isPending}
        className="w-full bg-[var(--accent)] px-4 py-3 font-display text-lg font-bold text-[var(--accent-text)] disabled:opacity-60"
      >
        {login.isPending ? "Entrando…" : "Entrar"}
      </button>
      <button
        type="button"
        onClick={onGoRecover}
        className="w-full text-center text-sm font-semibold text-[var(--text)] underline underline-offset-2"
      >
        Esqueci minha senha ou é meu primeiro acesso
      </button>
    </form>
  );
}

type ResetResult = ApiResponse<typeof api, "requestPasswordReset">;

function RecoverForm({
  officialEmail,
  onDone,
  onGoRegister,
}: {
  officialEmail: string;
  onDone: () => void;
  onGoRegister?: () => void;
}) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResetResult | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [resendNote, setResendNote] = useState("");

  const request = useMutation({
    mutationFn: async () => await api.requestPasswordReset({ email }),
    onSuccess: (data) => {
      setSubmittedEmail(email.trim().toLowerCase());
      setResult(data);
      if (data.status === "sent") setStep(2);
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível enviar o código. Tente de novo."),
  });

  // Enquanto o envio automático não confirma, a tela confere o estado real
  // da entrega de tempos em tempos — nada de dizer "enviado" sem saber.
  // Também confere quando o envio nem começou ("failed"), para mostrar o
  // motivo real da falha, e não um aviso genérico.
  const watching =
    result !== null &&
    (result.status === "sent" ||
      result.status === "cooldown" ||
      result.status === "failed");
  const deliveryQuery = useQuery({
    queryKey: ["reset-code-delivery", submittedEmail],
    queryFn: async () =>
      await api.getPasswordResetDeliveryStatus({ email: submittedEmail }),
    enabled: watching && submittedEmail !== "",
    refetchInterval: (query) => {
      const d = query.state.data;
      return !d || d.delivery === "pending" ? 8000 : false;
    },
  });
  const delivery = deliveryQuery.data?.delivery ?? result?.delivery ?? "none";
  const deliveryNote = deliveryQuery.data?.note ?? "";
  const deliveryReason = deliveryQuery.data?.reason ?? "";
  const deliveryMinutesAgo = deliveryQuery.data?.minutesAgo ?? 0;

  function restart() {
    setResult(null);
    setSubmittedEmail("");
    setError("");
    setResendNote("");
    setStep(1);
  }

  // Reenviar o código para o MESMO e-mail, sem voltar à primeira tela:
  // o servidor decide a verdade — código novo enviado (o anterior para de
  // valer), cooldown (o código anterior continua valendo e a tela diz em
  // quantos minutos dá para pedir outro) ou falha de envio (a etapa 2
  // passa a mostrar a falha, com o motivo e a liberação imediata).
  const resend = useMutation({
    mutationFn: async () =>
      await api.requestPasswordReset({ email: submittedEmail || email }),
    onSuccess: (data) => {
      setResult(data);
      void queryClient.invalidateQueries({
        queryKey: ["reset-code-delivery", submittedEmail],
      });
      if (data.status === "sent") {
        setCode("");
        setResendNote(
          "Novo código a caminho: confira o e-mail mais recente. O código anterior não vale mais.",
        );
      } else if (data.status === "cooldown") {
        setResendNote(
          `Nenhum código novo foi gerado: o código anterior continua valendo (ele vale por 1 hora). Use o código do e-mail mais recente; se ele não chegar, você pode pedir outro em ${data.waitMinutes} ${data.waitMinutes === 1 ? "minuto" : "minutos"}.`,
        );
      } else if (data.status === "failed") {
        setResendNote("");
      }
    },
    onError: (e) =>
      setError(
        e instanceof Error ? e.message : "Não foi possível reenviar o código. Tente de novo.",
      ),
  });

  const reset = useMutation({
    mutationFn: async () =>
      await api.resetPassword({ email, code, newPassword }),
    onSuccess: () => setStep(3),
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível salvar a nova senha."),
  });

  function handleRequest(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) return setError("Informe o e-mail do seu cadastro.");
    request.mutate();
  }

  function handleReset(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (code.trim().length !== 6) return setError("Digite o código de 6 números que chegou no seu e-mail.");
    if (newPassword.length < 8) return setError("A nova senha precisa ter pelo menos 8 caracteres.");
    if (newPassword !== confirm) return setError("A confirmação não bate com a nova senha.");
    reset.mutate();
  }

  if (step === 3) {
    return (
      <div className="mt-5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-5 py-6 text-center">
        <h3 className={xlTitleCls}>
          Senha salva!
        </h3>
        <p className={centerDimCls}>
          Sua senha foi definida. Agora entre com seu e-mail e a nova senha.
        </p>
        <button
          type="button"
          onClick={onDone}
          className="mt-4 bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)]"
        >
          Ir para Entrar
        </button>
      </div>
    );
  }

  if (step === 2) {
    return (
      <form onSubmit={handleReset} className="mt-5 space-y-4" noValidate>
        {delivery === "sent" ? (
          <p role="status" className="border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3 text-sm text-[var(--text)]">
            Enviamos automaticamente um código de 6 números para{" "}
            <strong>{submittedEmail || email}</strong>
            {officialEmail && (
              <>
                {" "}do e-mail oficial da RCI ({officialEmail})
              </>
            )}
            . Ele vale por 1 hora
            {deliveryMinutesAgo > 0 && (
              <> (código gerado há {deliveryMinutesAgo}{" "}
              {deliveryMinutesAgo === 1 ? "minuto" : "minutos"})</>
            )}
            . Confira também a caixa de spam. Digite o
            código abaixo e escolha sua nova senha.
          </p>
        ) : delivery === "failed" ? (
          <div role="alert" className="border border-[var(--danger)] px-4 py-3 text-sm text-[var(--text)]">
            <p>
              O código foi gerado, mas o envio do e-mail falhou. Nenhum
              código chegou para você. Peça um código novo para tentar de
              novo; não precisa esperar.
            </p>
            <EmailFailureHelp reason={deliveryReason} note={deliveryNote} officialEmail={officialEmail} />
            <button
              type="button"
              onClick={() => {
                setError("");
                request.mutate();
              }}
              disabled={request.isPending}
              className="mt-2 block border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)] disabled:opacity-60"
            >
              {request.isPending ? "Pedindo…" : "Pedir um código novo"}
            </button>
          </div>
        ) : (
          <p role="status" className="border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
            Código gerado para <strong>{submittedEmail || email}</strong>. O
            envio do e-mail está em andamento — aguarde nesta tela: ela avisa
            aqui mesmo quando o envio confirmar. Não peça outro código
            enquanto isso, porque um código novo cancela este. Quando o
            e-mail chegar, digite o código abaixo (ele vale por 1 hora). Se
            o envio travar por mais de 3 minutos sem confirmar, esta tela
            mostra a falha e libera um pedido novo na hora — você nunca
            fica preso esperando um envio que não anda.
          </p>
        )}
        {resendNote && (
          <p role="status" className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--text)]">
            {resendNote}
          </p>
        )}
        <label className={labelCls}>
          Código de 6 números
          <input
            {...FIELDS.resetPassword.code}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Nova senha (mínimo 8 caracteres)
          <input
            {...FIELDS.resetPassword.newPassword}
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Repita a nova senha
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            className={inputCls}
            aria-label="Repita a nova senha"
          />
        </label>
        {error && (
          <p role="alert" className={alertDangerCls}>
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={reset.isPending}
            className="bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-text)] disabled:opacity-60"
          >
            {reset.isPending ? "Salvando…" : "Salvar nova senha"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              resend.mutate();
            }}
            disabled={resend.isPending || request.isPending}
            className="border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)] disabled:opacity-60"
          >
            {resend.isPending ? "Reenviando…" : "Reenviar código"}
          </button>
          <button
            type="button"
            onClick={restart}
            className="border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)]"
          >
            Trocar e-mail
          </button>
        </div>
        <p className="text-sm text-[var(--dim)]">
          Não chegou? Confira o spam e toque em <strong>Reenviar código</strong>:
          se um código novo for gerado, o anterior para de valer — use sempre
          o código do e-mail mais recente.
        </p>
      </form>
    );
  }

  if (result?.status === "not_registered") {
    return (
      <div className="mt-5 space-y-3">
        <p role="alert" className="border border-[var(--danger)] px-4 py-3 text-sm text-[var(--text)]">
          Nenhum código foi gerado: este e-mail não tem cadastro na RCI.
          Confira se digitou o e-mail certo — o código só é gerado para quem
          já se cadastrou com esse e-mail. Se você ainda não se cadastrou,
          faça primeiro o cadastro na aba Cadastro; depois volte aqui para
          criar a sua senha.
        </p>
        <div className="flex flex-wrap gap-2">
          {onGoRegister && (
            <button
              type="button"
              onClick={onGoRegister}
              className="bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)]"
            >
              Ir para o Cadastro
            </button>
          )}
          <button type="button" onClick={restart} className="border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)]">
            Tentar com outro e-mail
          </button>
        </div>
      </div>
    );
  }

  if (result?.status === "failed") {
    return (
      <div className="mt-5 space-y-3">
        <div role="alert" className="border border-[var(--danger)] px-4 py-3 text-sm text-[var(--text)]">
          <p>
            O código foi gerado, mas o envio do e-mail não começou — nenhum
            e-mail foi enviado. Tente de novo agora; não precisa esperar.
          </p>
          <EmailFailureHelp reason={deliveryReason} note={deliveryNote} officialEmail={officialEmail} />
        </div>
        {error && (
          <p role="alert" className={alertDangerCls}>
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setError("");
              request.mutate();
            }}
            disabled={request.isPending}
            className="bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)] disabled:opacity-60"
          >
            {request.isPending ? "Tentando de novo…" : "Tentar enviar de novo agora"}
          </button>
          <button type="button" onClick={restart} className="border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)]">
            Usar outro e-mail
          </button>
        </div>
      </div>
    );
  }

  if (result?.status === "cooldown") {
    return (
      <div className="mt-5 space-y-3">
        <p role="status" className="border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
          Nenhum código novo foi gerado agora: um código já foi gerado para{" "}
          <strong>{submittedEmail}</strong> há poucos minutos e continua
          valendo — gerar outro cancelaria esse.{" "}
          {delivery === "sent" &&
            "Esse código já foi enviado para o seu e-mail: use o código do e-mail mais recente e confira também o spam."}
          {delivery === "pending" &&
            "O envio desse código ainda está em andamento; esta tela atualiza sozinha quando o envio confirmar."}
          {delivery === "failed" &&
            "O envio desse código falhou, então você já pode pedir outro agora, sem esperar."}
          {delivery === "none" &&
            "Confira a caixa de entrada e o spam pelo e-mail mais recente."}
          {delivery !== "failed" && (
            <>
              {" "}
              Se nenhum código chegar, você pode pedir outro em{" "}
              {result.waitMinutes}{" "}
              {result.waitMinutes === 1 ? "minuto" : "minutos"}.
            </>
          )}
        </p>
        {delivery === "failed" && (
          <div role="alert" className="border border-[var(--danger)] px-4 py-3 text-sm text-[var(--text)]">
            <EmailFailureHelp reason={deliveryReason} note={deliveryNote} officialEmail={officialEmail} />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {delivery !== "failed" && (
            <button
              type="button"
              onClick={() => setStep(2)}
              className="bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)]"
            >
              Digitar o código que chegou
            </button>
          )}
          <button type="button" onClick={restart} className="border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)]">
            {delivery === "failed" ? "Pedir um código novo" : "Usar outro e-mail"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleRequest} className="mt-5 space-y-4" noValidate>
      <p className="text-sm text-[var(--dim)]">
        Serve para recuperar a senha esquecida e para o primeiro acesso de quem
        se cadastrou antes, ainda sem senha. O código chega sozinho no seu e-mail, enviado
        automaticamente do e-mail oficial da RCI
        {officialEmail && <> ({officialEmail})</>}.
      </p>
      <ol className="list-decimal space-y-1.5 border border-[var(--border)] px-8 py-3 text-sm text-[var(--text)]">
        <li>Informe abaixo o e-mail do seu cadastro e toque em enviar.</li>
        <li>
          Um código de <strong>6 números</strong> chega nesse e-mail e vale por{" "}
          <strong>1 hora</strong>. Esta tela mostra o estado real do envio:
          enviando, enviado ou falhou (com o motivo).
        </li>
        <li>Digite o código aqui e crie a sua senha. Pronto: depois é só entrar.</li>
      </ol>
      <p className="text-sm text-[var(--dim)]">
        Se o e-mail informado não tiver cadastro na RCI, nenhum código é
        gerado e esta tela avisa na hora.
      </p>
      <label className={labelCls}>
        E-mail do cadastro
        <input
          {...FIELDS.requestPasswordReset.email}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          className={inputCls}
        />
      </label>
      {error && (
        <p role="alert" className={alertDangerCls}>
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={request.isPending}
        className="w-full bg-[var(--accent)] px-4 py-3 font-display text-lg font-bold text-[var(--accent-text)] disabled:opacity-60"
      >
        {request.isPending ? "Enviando código…" : "Enviar código para meu e-mail"}
      </button>
    </form>
  );
}

type WelcomeStepKey = "dia1" | "dia2" | "dia3" | "dia4" | "dia5" | "dia6" | "dia7";

/* Trilha de boas-vindas de 7 dias: o roteiro dos primeiros passos do novo
 * afiliado ou consultor. Cada dia marcado fica salvo na conta da pessoa
 * (no servidor), então o progresso continua o mesmo em qualquer aparelho.
 * Nenhuma etapa promete renda: são tarefas práticas dentro do próprio site. */
function WelcomeTrail({
  email,
  password,
  boxCls,
}: {
  email: string;
  password: string;
  boxCls: string;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const progress = useQuery({
    queryKey: ["welcome-progress", email],
    queryFn: () => api.getWelcomeProgress({ email, password }),
  });
  const toggle = useMutation({
    mutationFn: async (v: { step: WelcomeStepKey; done: boolean }) =>
      await api.setWelcomeStep({ email, password, step: v.step, done: v.done }),
    onSuccess: () => {
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["welcome-progress", email] });
    },
    onError: () =>
      setError("Não foi possível salvar agora. Confira sua conexão e tente de novo."),
  });
  const d = progress.data;
  if (progress.isPending) {
    return (
      <div id="boas-vindas" className={boxCls}>
        <p className="text-sm text-[var(--dim)]">Carregando sua trilha de boas-vindas…</p>
      </div>
    );
  }
  // Sem trilha para quem não é afiliado/consultor (ou se a consulta falhar):
  // a área da conta segue igual, sem a seção.
  if (!d?.ok || !d.eligible) return null;

  const h = d.hints;
  const pctDone = Math.round((d.doneCount / d.steps.length) * 100);

  return (
    <div id="boas-vindas" className={boxCls}>
      <h3 className={xlTitleCls}>
        Trilha de boas-vindas · seus primeiros 7 dias
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Um roteiro simples para você começar bem na RCI: um passo por dia, na
        ordem. Marque cada dia quando terminar — seu progresso fica salvo na
        sua conta e aparece igual em qualquer aparelho.
      </p>
      <div className="mt-3 flex items-center gap-3">
        <div
          className="h-2.5 flex-1 bg-[var(--surface-alt)]"
          role="img"
          aria-label={`Progresso da trilha: ${d.doneCount} de ${d.steps.length} dias concluídos`}
        >
          <div className="h-2.5 bg-[var(--accent)]" style={{ width: `${pctDone}%` }} />
        </div>
        <span className="text-sm font-bold text-[var(--text)]">
          {d.doneCount} de {d.steps.length} dias
        </span>
      </div>
      <p className="mt-3 text-sm text-[var(--dim)]">
        Seus números reais até agora: {h.directReferrals} indicação(ões)
        direta(s) · {h.salesCount} venda(s) registrada(s) das suas indicações ·{" "}
        {h.quotesCount} orçamento(s) no seu telefone · {h.publishedCourses}{" "}
        curso(s) publicado(s) para você conhecer
        {h.hasStore ? " · sua loja já está montada" : ""}.
      </p>
      {d.doneCount === d.steps.length ? (
        <p className={goldBoxCls}>
          <strong>Você concluiu os 7 dias da trilha.</strong> Continue
          acompanhando sua rede, suas vendas e seus cursos aqui na Minha
          conta — e revise este roteiro sempre que quiser.
        </p>
      ) : null}
      {error && (
        <p role="alert" className={alertDangerMtCls}>
          {error}
        </p>
      )}
      <ol className="mt-4 space-y-3">
        {d.steps.map((s) => (
          <li
            key={s.key}
            className={`border px-4 py-3 ${
              s.done
                ? "border-[var(--accent)] bg-[var(--gold-soft)]"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <div className="flex items-start gap-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={s.done}
                aria-label={`Dia ${s.day}: ${s.title} — ${s.done ? "marcar como não feito" : "marcar como feito"}`}
                disabled={toggle.isPending}
                onClick={() =>
                  toggle.mutate({ step: s.key as WelcomeStepKey, done: !s.done })
                }
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border-2 disabled:opacity-60 ${
                  s.done
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-transparent"
                }`}
              >
                <Check size={16} aria-hidden="true" />
              </button>
              <div className="min-w-0 flex-1">
                <p className={boldTitleCls}>
                  <span className="mr-2 bg-[var(--accent-deep)] px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-white">
                    Dia {s.day}
                  </span>
                  {s.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{s.description}</p>
                {s.done && s.doneAt && (
                  <p className="mt-1 text-xs font-semibold text-[var(--ok)]">
                    Feito em {formatDateTime(s.doneAt)}
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Materiais de venda da pessoa na Minha conta: textos prontos com o
 * código de indicação dela e, quando a loja de consultor está no ar, o
 * link e o catálogo dela. Os produtos vêm da própria loja do consultor
 * (mesma consulta do painel da loja) ou, sem loja no ar, da vitrine
 * pública — sempre produtos e preços reais.
 */
function MateriaisConta({
  data,
  boxCls,
}: {
  data: AffiliateData;
  boxCls: string;
}) {
  const storeQuery = useQuery({
    queryKey: ["consultant-store", data.storeSlug],
    queryFn: () => api.getConsultantStore({ slug: data.storeSlug }),
    enabled: data.storeActive && data.storeSlug.length > 0,
  });
  const publicQuery = useQuery({
    queryKey: ["public-products"],
    queryFn: () => api.listPublicProducts({}),
  });
  const myStore = storeQuery.data?.found ? storeQuery.data.store : null;
  const products = myStore
    ? (storeQuery.data?.products ?? [])
    : (publicQuery.data?.products ?? []);
  return (
    <div id="materiais" className={boxCls}>
      <MateriaisDeVenda
        referralCode={data.referralCode}
        storeSlug={myStore ? data.storeSlug : undefined}
        storeName={myStore?.storeName}
        storeTypeLabel={myStore?.storeTypeLabel}
        consultantName={myStore?.consultantName}
        products={products}
      />
    </div>
  );
}

type ChargeRow = LoginData["boletos"][number];

/**
 * Resumo da conta em um só lugar, logo no topo da área logada: os números
 * reais da rede, das comissões, das compras, dos orçamentos, das cobranças
 * e dos cursos da pessoa, cada bloco apontando para a seção completa logo
 * abaixo. Rede, comissões, compras, orçamentos e cursos vêm da mesma
 * consulta da área do afiliado (mesma chave de cache — sem busca dobrada);
 * as cobranças vêm do próprio login. Para o consumidor, o bloco de
 * comissões não aparece: consumidor não ganha comissão na RCI (a
 * explicação fica no quadro da Minha rede). Nada é estimado: sem dado
 * real, o bloco simplesmente não aparece.
 */
function AccountSummary({
  email,
  password,
  boletos,
}: {
  email: string;
  password: string;
  boletos: ChargeRow[];
}) {
  const area = useQuery({
    queryKey: ["affiliate-area", email],
    queryFn: () => api.getAffiliateArea({ email, password }),
  });
  const courseProgress = useQuery({
    queryKey: ["course-progress", email],
    queryFn: () => api.getCourseProgress({ email, password }),
  });
  // Mesma chave de cache da trilha de boas-vindas mais abaixo: o resumo
  // mostra o progresso real dela sem buscar duas vezes.
  const welcome = useQuery({
    queryKey: ["welcome-progress", email],
    queryFn: () => api.getWelcomeProgress({ email, password }),
  });
  const myTicketsQuery = useQuery({
    queryKey: ["my-support-tickets", email],
    queryFn: () => api.listMyAccountSupportTickets({ email, password }),
  });
  const myTickets = myTicketsQuery.data?.tickets ?? [];
  const openTickets = myTickets.filter((t) => t.status !== "Resolvido").length;
  const completedLearning =
    courseProgress.data?.items.filter((i) => i.completed).length ?? 0;
  const d = area.data;
  const open = boletos.filter(
    (b) => b.status === "Pendente" || b.status === "Enviado",
  );
  const openTotal = open.reduce((sum, b) => sum + b.amountCents, 0);
  const overdue = open.filter((b) => chargeOverdue(b.dueDate));
  const paidCount = boletos.filter((b) => b.status === "Pago").length;
  const paidTotalCents = boletos
    .filter((b) => b.status === "Pago")
    .reduce((sum, b) => sum + b.amountCents, 0);
  const isConsumer = d?.profile === "consumer";
  const purchasesCount = paidCount + (d?.myPurchases.length ?? 0);
  const purchasesTotalCents =
    paidTotalCents +
    (d?.myPurchases.reduce((sum, p) => sum + p.amountCents, 0) ?? 0);
  const quotesCount = d?.myQuotes.length ?? 0;
  const openQuotesCount =
    d?.myQuotes.filter((q) => q.status === "Novo" || q.status === "Em análise")
      .length ?? 0;
  const hasNetwork = Boolean(d?.ok && d.referralCode);
  const courseCount = d?.learning.filter((l) => l.kind === "course").length ?? 0;
  const bookletCount = d?.learning.filter((l) => l.kind !== "course").length ?? 0;

  const cardCls = "block bg-[var(--gold-soft)] px-4 py-4";
  const cardTitle =
    "block text-xs font-extrabold uppercase tracking-wide text-[var(--gold)]";
  const cardValue =
    "mt-1 block font-display text-2xl font-extrabold text-[var(--text)]";
  const cardSub = "text-xs font-semibold text-[var(--dim)]";

  return (
    <div
      id="resumo-conta"
      className="mt-6 scroll-mt-36 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm"
    >
      <h3 className={xlTitleCls}>
        Resumo da sua conta
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {isConsumer
          ? "Suas compras, seus orçamentos, suas cobranças, seus cursos e a sua rede em um só lugar — toque em um bloco para ir direto à seção completa."
          : "Sua loja, sua rede, suas comissões, suas cobranças, seus cursos e sua trilha de boas-vindas em um só lugar — toque em um bloco para ir direto à seção completa."}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {hasNetwork && d && (
          <a href="#minha-rede" className={cardCls}>
            <span className={cardTitle}>Minha rede</span>
            <span className={cardValue}>{d.directReferrals.length}</span>
            <span className={cardSub}>
              indicações diretas · {d.subtreeCount}{" "}
              {d.subtreeCount === 1 ? "pessoa" : "pessoas"} na sua árvore
            </span>
          </a>
        )}
        {hasNetwork && d && !isConsumer && (
          <a href="#minhas-comissoes" className={cardCls}>
            <span className={cardTitle}>Comissões</span>
            <span className={cardValue}>{brl.format(d.pendingCents / 100)}</span>
            <span className={cardSub}>
              a receber · {brl.format(d.paidCents / 100)} já recebidas
            </span>
          </a>
        )}
        {d?.profile === "consultant" && (
          <a href="#minha-loja" className={cardCls}>
            <span className={cardTitle}>Minha loja</span>
            <span className={cardValue}>{d.linkClicks}</span>
            <span className={cardSub}>
              {d.linkClicks === 1 ? "clique" : "cliques"} no link da sua loja
              {d.linkSalesTotalCents > 0
                ? ` · vendas pelo link: ${brl.format(d.linkSalesTotalCents / 100)}`
                : ""}
            </span>
            <span
              className={`mt-1 block text-xs font-extrabold ${
                d.storeActive ? "text-[var(--ok)]" : "text-[var(--gold)]"
              }`}
            >
              {d.storeActive
                ? "Loja no ar"
                : d.kitStatus === "Kit ativo"
                  ? "Kit ativo — a loja ainda não está no ar"
                  : d.kitStatus === "Kit pendente"
                    ? "Kit pendente de confirmação"
                    : "Sem kit — escolha um kit no painel da loja"}
            </span>
          </a>
        )}
        {hasNetwork && d && (
          <a href="#meus-negocios" className={cardCls}>
            <span className={cardTitle}>Negócios indicados</span>
            <span className={cardValue}>{d.businessReferrals.length}</span>
            <span className={cardSub}>
              indicações B2B suas ·{" "}
              {d.businessReferrals.filter((b) => b.status === "Contrato fechado").length}{" "}
              com contrato fechado
            </span>
          </a>
        )}
        {purchasesCount > 0 && (
          <a href="#minhas-compras" className={cardCls}>
            <span className={cardTitle}>Minhas compras</span>
            <span className={cardValue}>{purchasesCount}</span>
            <span className={cardSub}>
              {purchasesCount === 1 ? "compra concluída" : "compras concluídas"} ·{" "}
              {brl.format(purchasesTotalCents / 100)} no total
            </span>
          </a>
        )}
        {quotesCount > 0 && (
          <a href="#meus-orcamentos" className={cardCls}>
            <span className={cardTitle}>Meus orçamentos</span>
            <span className={cardValue}>{quotesCount}</span>
            <span className={cardSub}>
              {quotesCount === 1 ? "orçamento feito" : "orçamentos feitos"}
              {openQuotesCount > 0
                ? ` · ${openQuotesCount} em aberto`
                : " · nenhum em aberto"}
            </span>
          </a>
        )}
        <a href="#minhas-cobrancas" className={cardCls}>
          <span className={cardTitle}>Minhas cobranças</span>
          <span className={cardValue}>{open.length}</span>
          <span className={cardSub}>
            em aberto · {brl.format(openTotal / 100)}
            {paidCount > 0 ? ` · ${paidCount} paga(s)` : ""}
          </span>
          {overdue.length > 0 && (
            <span className="mt-1 block text-xs font-extrabold text-[var(--danger)]">
              {overdue.length} vencida(s) — pague ou fale com a RCI
            </span>
          )}
        </a>
        {myTickets.length > 0 && (
          <a href="#meus-atendimentos" className={cardCls}>
            <span className={cardTitle}>Meus atendimentos</span>
            <span className={cardValue}>{myTickets.length}</span>
            <span className={cardSub}>
              {openTickets > 0
                ? `${openTickets} em aberto · ${myTickets.length - openTickets} resolvido(s)`
                : "todos resolvidos"}
            </span>
          </a>
        )}
        {d && d.learning.length > 0 && (
          <a href="#meus-cursos" className={cardCls}>
            <span className={cardTitle}>Cursos e apostilas</span>
            <span className={cardValue}>{d.learning.length}</span>
            <span className={cardSub}>
              liberados para você
              {courseCount > 0 ? ` · ${courseCount} curso(s) gratuito(s)` : ""}
              {bookletCount > 0 ? ` · ${bookletCount} apostila(s)` : ""}
              {completedLearning > 0
                ? ` · ${completedLearning} concluído(s) por você`
                : ""}
            </span>
          </a>
        )}
        {welcome.data?.ok && welcome.data.eligible && (
          <a href="#boas-vindas" className={cardCls}>
            <span className={cardTitle}>Trilha de boas-vindas</span>
            <span className={cardValue}>
              {welcome.data.doneCount} de {welcome.data.steps.length}
            </span>
            <span className={cardSub}>
              {welcome.data.doneCount >= welcome.data.steps.length
                ? "trilha concluída — continue acompanhando sua loja, sua rede e suas vendas aqui"
                : "dias concluídos dos seus primeiros 7 dias na RCI"}
            </span>
          </a>
        )}
      </div>
      {area.isPending && (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Carregando o resumo da sua rede, das suas comissões e dos seus
          cursos…
        </p>
      )}
    </div>
  );
}

/* Meus atendimentos: as mensagens que a própria pessoa enviou pela
 * Central de Ajuda com o e-mail da conta, cada uma com a situação que o
 * Escritório mantém — Novo, Em atendimento ou Resolvido. Só os
 * atendimentos dela: a consulta é feita com o login da conta e devolve
 * apenas os registros do e-mail dela, sem a observação interna do
 * Escritório. */
function MySupportTickets({
  email,
  password,
}: {
  email: string;
  password: string;
}) {
  const query = useQuery({
    queryKey: ["my-support-tickets", email],
    queryFn: () => api.listMyAccountSupportTickets({ email, password }),
  });
  const tickets = query.data?.tickets ?? [];
  const openCount = tickets.filter((t) => t.status !== "Resolvido").length;

  return (
    <div id="meus-atendimentos" className="mt-8 scroll-mt-36">
      <h3 className={xlTitleCls}>
        Meus atendimentos
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        As mensagens que você enviou pela Central de Ajuda com o e-mail
        desta conta, com a situação de cada uma:{" "}
        <strong className="text-[var(--text)]">Novo</strong>,{" "}
        <strong className="text-[var(--text)]">Em atendimento</strong> ou{" "}
        <strong className="text-[var(--text)]">Resolvido</strong>. Cada
        atendimento mostra o histórico da situação, com a data de cada
        mudança. A resposta da equipe chega no seu e-mail.
      </p>
      {query.isPending ? (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Carregando os seus atendimentos…
        </p>
      ) : query.isError ? (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Não foi possível carregar os seus atendimentos agora.{" "}
          <button
            type="button"
            onClick={() => void query.refetch()}
            className={linkCls}
          >
            Tentar de novo
          </button>
        </p>
      ) : tickets.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Você ainda não tem nenhum atendimento com este e-mail. Quando
          escrever pelo formulário da Central de Ajuda usando o e-mail
          desta conta, a sua mensagem e a situação dela aparecem aqui.
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <span className={chipPlainCls}>
              {tickets.length}{" "}
              {tickets.length === 1 ? "atendimento" : "atendimentos"}
            </span>
            {openCount > 0 && (
              <span className={chipPlainCls}>
                {openCount} em aberto
              </span>
            )}
            {tickets.length - openCount > 0 && (
              <span className={chipPlainCls}>
                {tickets.length - openCount} resolvido(s)
              </span>
            )}
          </div>
          <ul className="mt-3 space-y-3">
            {tickets.map((t) => (
              <li
                key={t.id}
                className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className={boldTitleCls}>
                    {t.subject}
                  </p>
                  <span
                    className={`px-2.5 py-1 text-xs font-extrabold ${ticketStatusBadgeCls(t.status)}`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text)]">
                  {t.message}
                </p>
                <p className="mt-2 text-sm text-[var(--dim)]">
                  Enviado em {formatDateTime(t.createdAt)}
                  {t.updatedAt !== t.createdAt && (
                    <>
                      {" "}· situação atualizada em{" "}
                      {formatDateTime(t.updatedAt)}
                    </>
                  )}
                </p>
                <StatusHistory entries={t.history} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function AffiliateArea({
  email,
  password,
  boletos,
  onGoRegister,
}: {
  email: string;
  password: string;
  boletos: ChargeRow[];
  onGoRegister?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [copyNote, setCopyNote] = useState("");
  const [inviteCopied, setInviteCopied] = useState(false);
  const [inviteCopyNote, setInviteCopyNote] = useState("");
  const [refFilter, setRefFilter] = useState<"todas" | "Aprovado" | "Pendente" | "Recusado">("todas");
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [copied]);
  useEffect(() => {
    if (!inviteCopied) return;
    const t = window.setTimeout(() => setInviteCopied(false), 3000);
    return () => window.clearTimeout(t);
  }, [inviteCopied]);
  const area = useQuery({
    queryKey: ["affiliate-area", email],
    queryFn: () => api.getAffiliateArea({ email, password }),
  });
  const d = area.data;
  if (area.isPending) {
    return <p className="mt-6 text-sm text-[var(--dim)]">Carregando sua área da rede…</p>;
  }
  if (area.isError) {
    // Sem esta saída, uma falha de conexão fazia a área inteira da rede
    // sumir em silêncio — a pessoa achava que não tinha rede nenhuma.
    return (
      <p className="mt-6 border border-[var(--danger)] px-4 py-3 text-sm text-[var(--text)]" role="alert">
        Não foi possível carregar a sua área da rede agora (sua conta e suas
        cobranças, logo abaixo, continuam valendo).{" "}
        <button type="button" className="font-bold underline" onClick={() => void area.refetch()}>
          Tentar de novo
        </button>
      </p>
    );
  }
  if (!d?.ok) return null;

  // Consumidor: ele tem código próprio, indica e é numerado na rede,
  // mas NÃO ganha comissão — comissão é só de afiliado, consultor e
  // dono (regra do servidor em recordNetworkSale). Para ele, os blocos
  // de comissão desta área são trocados pela explicação dessa regra e
  // pelos números dele de compras e orçamentos.
  const isConsumer = d.profile === "consumer";
  const paidCharges = boletos.filter((b) => b.status === "Pago");
  const purchasesCount = paidCharges.length + d.myPurchases.length;
  const purchasesTotalCents =
    paidCharges.reduce((sum, b) => sum + b.amountCents, 0) +
    d.myPurchases.reduce((sum, p) => sum + p.amountCents, 0);
  const openQuotesCount = d.myQuotes.filter(
    (q) => q.status === "Novo" || q.status === "Em análise",
  ).length;

  async function copyCode() {
    if (!d) return;
    try {
      await navigator.clipboard.writeText(d.referralCode);
      setCopied(true);
      setCopyNote("");
    } catch {
      setCopied(false);
      setCopyNote(`Copie seu código manualmente: ${d.referralCode}`);
    }
  }

  async function copyInvite() {
    if (!d) return;
    try {
      await navigator.clipboard.writeText(inviteText(d.referralCode));
      setInviteCopied(true);
      setInviteCopyNote("");
    } catch {
      setInviteCopied(false);
      setInviteCopyNote(
        "Não foi possível copiar automaticamente — o convite completo está na seção Materiais de venda, logo abaixo.",
      );
    }
  }

  const box =
    "mt-6 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-5 py-5 scroll-mt-36";

  // Menu rápido da conta: uma faixa fixa com as seções da área da pessoa,
  // na mesma ordem em que elas aparecem na página — cada área em um toque.
  const menuItems: { href: string; label: string }[] = [
    { href: "#resumo-conta", label: "Resumo" },
    { href: "#boas-vindas", label: "Boas-vindas" },
    { href: "#minha-rede", label: "Minha rede" },
    ...(d.profile === "consultant" ? [{ href: "#minha-loja", label: "Minha loja" }] : []),
    { href: "#materiais", label: "Materiais de venda" },
    { href: "#minhas-indicacoes", label: "Indicações" },
    { href: "#meus-negocios", label: "Negócios indicados" },
    ...(isConsumer
      ? []
      : [{ href: "#minhas-comissoes", label: "Comissões" }]),
    { href: "#meus-orcamentos", label: "Orçamentos e vendas" },
    { href: "#minhas-compras", label: "Minhas compras" },
    ...(d.learning.length > 0
      ? [{ href: "#meus-cursos", label: "Cursos e apostilas" }]
      : []),
    { href: "#meus-atendimentos", label: "Meus atendimentos" },
    { href: "#minhas-cobrancas", label: "Minhas cobranças" },
  ];

  // Comissões separadas pela situação real de cada linha: a receber,
  // recebidas e canceladas — cada grupo com o seu total, para a pessoa
  // ver de uma vez o que ainda vai receber e o que já recebeu.
  const commissionGroups = (
    [
      {
        id: "pending",
        title: "A receber",
        rows: d.commissions.filter((c) => c.status === "A receber"),
        total: d.pendingCents,
        badgeCls: "bg-[var(--gold-strong)] text-[#231a00]",
        emptyText: "Nenhuma comissão a receber no momento.",
      },
      {
        id: "paid",
        title: "Recebidas",
        rows: d.commissions.filter((c) => c.status === "Recebida"),
        total: d.paidCents,
        badgeCls: "bg-[var(--ok)] text-white",
        emptyText: "Nenhuma comissão recebida ainda — quando a RCI marcar uma comissão sua como recebida, ela aparece aqui.",
      },
      {
        id: "cancelled",
        title: "Canceladas",
        rows: d.commissions.filter((c) => c.status === "Cancelada"),
        total: d.commissions
          .filter((c) => c.status === "Cancelada")
          .reduce((sum, c) => sum + c.amountCents, 0),
        badgeCls: "bg-[var(--surface-alt)] text-[var(--dim)]",
        emptyText: "",
      },
    ] as const
  ).filter((g) => g.id !== "cancelled" || g.rows.length > 0);

  return (
    <section aria-labelledby="minha-rede-title">
      <div className="sticky top-[60px] z-30 -mx-4 mt-4 bg-[var(--bg)]/95 px-4 py-2 backdrop-blur">
        <nav aria-label="Nesta página" className="flex flex-wrap gap-1.5">
          {menuItems.map((l) => (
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
      <WelcomeTrail email={email} password={password} boxCls={box} />

      <div id="minha-rede" className={box}>
        <h3 id="minha-rede-title" className={xlTitleCls}>
          Minha rede {d.networkLabel && <span className="text-[var(--gold)]">· {d.networkLabel}</span>}
        </h3>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {d.sponsorName
            ? <>Quem te indicou: <strong className="text-[var(--text)]">{d.sponsorName}</strong>. </>
            : null}
          {isConsumer
            ? "Esta é a sua área exclusiva: seu código de indicação, quem você indicou e a sua rede — só os seus dados."
            : "Esta é a sua área exclusiva: seu código de indicação, suas indicações, sua rede e suas comissões — só os seus dados."}
        </p>
        <p className="mt-3 text-sm font-semibold text-[var(--text)]">Seu código de indicação</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="bg-[var(--accent-deep)] px-4 py-2.5 font-display text-lg font-extrabold tracking-wider text-white">
            {d.referralCode}
          </span>
          <button
            type="button"
            onClick={() => void copyCode()}
            className="border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
          >
            <Copy size={15} aria-hidden="true" className="mr-1 inline" />
            {copied ? "Copiado!" : "Copiar código"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(inviteText(d.referralCode))}`}
            target="_blank"
            rel="noreferrer"
            className="border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
          >
            <Share2 size={15} aria-hidden="true" className="mr-1 inline" />
            Compartilhar no WhatsApp
          </a>
          <button
            type="button"
            onClick={() => void copyInvite()}
            className="border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
          >
            <Copy size={15} aria-hidden="true" className="mr-1 inline" />
            {inviteCopied ? "Convite copiado!" : "Copiar convite completo"}
          </button>
        </div>
        {copyNote && <p className="mt-2 text-sm text-[var(--dim)]" role="status">{copyNote}</p>}
        {inviteCopyNote && <p className="mt-2 text-sm text-[var(--dim)]" role="status">{inviteCopyNote}</p>}
        <p className="mt-2 text-sm text-[var(--dim)]">
          Compartilhe este código: quem se cadastrar informando ele (ou pelo seu
          link de indicação) entra logo abaixo de você na sua árvore, com o
          próximo número do perfil dela — Meu Afiliado, Meu Consultor ou Meu
          Consumidor.
        </p>
        {isConsumer && (
          <div className="mt-3 border border-[var(--gold)] bg-[var(--gold-soft)] px-4 py-3 text-sm text-[var(--text)]">
            <p className="font-display font-bold">
              Como consumidor, você também pode indicar — sem comissão
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
              <li>
                Você faz parte da rede e tem o seu número nela
                {d.networkLabel ? (
                  <>
                    : na rede de quem te indicou, você é{" "}
                    <strong>{d.networkLabel}</strong>.
                  </>
                ) : (
                  " — ele aparece ao lado do título “Minha rede”, aqui em cima, quando o seu cadastro entrou pela indicação de alguém."
                )}
              </li>
              <li>
                Quem se cadastrar com o seu código entra logo abaixo de você
                na árvore, com o número dela na sua rede — e aparece nas suas
                indicações diretas, logo abaixo.
              </li>
              <li>
                <strong>Indicar como consumidor não gera comissão.</strong>{" "}
                Na RCI, comissão é só de quem se cadastra como{" "}
                <strong>Afiliado</strong> ou <strong>Consultor</strong> (e dos
                donos, sobre a rede deles). Suas indicações valem para montar
                a sua rede — não viram valor a receber para você.
              </li>
              <li>
                Quer passar a ganhar comissão pelas suas indicações? Faça um
                cadastro como Afiliado ou Consultor: é esse cadastro que dá
                direito a comissão, à numeração como afiliado/consultor e,
                no caso do consultor com kit, à sua própria loja.
              </li>
            </ul>
            {onGoRegister && (
              <button
                type="button"
                onClick={onGoRegister}
                className="mt-3 bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-text)]"
              >
                Quero me cadastrar como afiliado ou consultor
              </button>
            )}
          </div>
        )}
        <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-3">
          <p className="bg-[var(--gold-soft)] px-2 py-3">
            <span className={statNumCls}>{d.directReferrals.length}</span>
            <span className="text-xs font-semibold text-[var(--dim)]">indicações diretas</span>
          </p>
          <p className="bg-[var(--gold-soft)] px-2 py-3">
            <span className={statNumCls}>{d.subtreeCount}</span>
            <span className="text-xs font-semibold text-[var(--dim)]">pessoas na sua árvore</span>
          </p>
          {isConsumer ? (
            <>
              <p className="bg-[var(--gold-soft)] px-2 py-3">
                <span className={statNumCls}>{purchasesCount}</span>
                <span className="text-xs font-semibold text-[var(--dim)]">
                  suas compras · {brl.format(purchasesTotalCents / 100)}
                </span>
              </p>
              <p className="bg-[var(--gold-soft)] px-2 py-3">
                <span className={statNumCls}>{d.myQuotes.length}</span>
                <span className="text-xs font-semibold text-[var(--dim)]">
                  seus orçamentos{openQuotesCount > 0 ? ` · ${openQuotesCount} em aberto` : ""}
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="bg-[var(--gold-soft)] px-2 py-3">
                <span className={statNumCls}>{brl.format(d.pendingCents / 100)}</span>
                <span className="text-xs font-semibold text-[var(--dim)]">comissões a receber</span>
              </p>
              <p className="bg-[var(--gold-soft)] px-2 py-3">
                <span className={statNumCls}>{brl.format(d.paidCents / 100)}</span>
                <span className="text-xs font-semibold text-[var(--dim)]">comissões já recebidas</span>
              </p>
            </>
          )}
          <p className="bg-[var(--gold-soft)] px-2 py-3">
            <span className={statNumCls}>{d.businessReferrals.length}</span>
            <span className="text-xs font-semibold text-[var(--dim)]">negócios B2B indicados</span>
          </p>
          <p className="bg-[var(--gold-soft)] px-2 py-3">
            <span className={statNumCls}>
              {d.businessReferrals.filter((b) => b.status === "Contrato fechado").length}
            </span>
            <span className="text-xs font-semibold text-[var(--dim)]">contratos B2B fechados</span>
          </p>
        </div>
        <h4 className="mt-5 font-display font-bold text-[var(--text)]">
          Árvore da sua rede
        </h4>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Você no topo e todas as pessoas abaixo de você — não só as
          indicações diretas —, cada uma com o seu papel (Afiliado, Consultor
          ou Consumidor) e o número dela na rede de quem a indicou: Meu
          Afiliado N, Meu Consultor N, Meu Consumidor N. Toque nas setas para
          abrir e fechar cada ramo, ou busque pelo nome para achar uma pessoa
          e ver quem a indicou.
        </p>
        <NetworkTree
          people={d.tree}
          emptyText="Sua árvore ainda não aparece aqui. Quando alguém se cadastrar pelo seu código, a pessoa entra na sua árvore com o papel e o número dela."
        />
        {d.tree.length <= 1 && (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Ainda não há ninguém abaixo de você na árvore. Compartilhe seu
            código de indicação para sua rede começar a crescer.
          </p>
        )}
      </div>

      {/* Painel da loja: só de quem se cadastrou como Consultor. O Afiliado
          (perfil próprio, sem kit e sem loja) usa a área da rede, as
          indicações e as comissões — sem o painel da loja, cujas ações o
          servidor só aceita de consultor. */}
      {d.profile === "consultant" && (
        <ConsultantStorePanel email={email} password={password} data={d} boxCls={box} />
      )}

      <MateriaisConta data={d} boxCls={box} />

      <div id="minhas-indicacoes" className={box}>
        <h4 className={boldTitleCls}>Minhas indicações diretas</h4>
        {d.directReferrals.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Ninguém se cadastrou pelo seu código ainda. Compartilhe seu código
            para sua árvore começar a crescer.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {d.directReferrals.length}{" "}
              {d.directReferrals.length === 1 ? "pessoa indicada" : "pessoas indicadas"} por você, cada uma com o número dela na sua rede:
              {(
                [
                  { p: "Afiliado", one: "afiliado", many: "afiliados" },
                  { p: "Consultor", one: "consultor", many: "consultores" },
                  { p: "Consumidor", one: "consumidor", many: "consumidores" },
                ] as const
              )
                .map((x) => ({
                  ...x,
                  n: d.directReferrals.filter((r) => r.profile === x.p).length,
                }))
                .filter((x) => x.n > 0)
                .map((x) => ` ${x.n} ${x.n === 1 ? x.one : x.many}`)
                .join(" ·")}
              .
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar indicações por situação">
              {(
                [
                  { id: "todas", label: "Todas" },
                  { id: "Aprovado", label: "Aprovadas" },
                  { id: "Pendente", label: "Pendentes" },
                  { id: "Recusado", label: "Recusadas" },
                ] as const
              )
                .map((f) => ({
                  ...f,
                  count:
                    f.id === "todas"
                      ? d.directReferrals.length
                      : d.directReferrals.filter((r) => r.status === f.id).length,
                }))
                .filter((f) => f.id === "todas" || f.count > 0)
                .map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={refFilter === f.id}
                    onClick={() => setRefFilter(f.id)}
                    className={
                      refFilter === f.id
                        ? "bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--accent-text)]"
                        : "border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
                    }
                  >
                    {f.label} · {f.count}
                  </button>
                ))}
            </div>
            {(() => {
              const visible =
                refFilter === "todas"
                  ? d.directReferrals
                  : d.directReferrals.filter((r) => r.status === refFilter);
              return visible.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--dim)]">Nenhuma indicação nesta situação.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--border)]">
                  {visible.map((r) => (
                    <li key={`${r.label}-${r.name}`} className="py-2 text-sm">
                      <span className="font-bold text-[var(--gold)]">{r.label || r.profile}</span>{" "}
                      <span className="font-semibold text-[var(--text)]">{r.name}</span>{" "}
                      <span className="text-[var(--dim)]">· {r.profile} · </span>
                      <span
                        className={
                          r.status === "Aprovado"
                            ? "font-bold text-[var(--ok)]"
                            : r.status === "Recusado"
                              ? "font-bold text-[var(--danger)]"
                              : "font-bold text-[var(--gold)]"
                        }
                      >
                        {r.status}
                      </span>
                      <span className="text-[var(--dim)]"> · {formatDateTime(r.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </>
        )}
      </div>

      <div id="meus-negocios" className={box}>
        <h4 className={boldTitleCls}>
          Minhas indicações de negócios (B2B)
        </h4>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Os negócios que você indicou pelo formulário da página Rede —
          maquininha, plataforma digital, seguro ou telecom — com a situação
          real do acompanhamento no Escritório e o histórico de cada
          mudança de situação, com as datas. Para indicar um negócio
          novo, use o formulário “Indicar um negócio agora” na página Rede,
          informando o seu código.
        </p>
        {d.businessReferrals.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Você ainda não indicou nenhum negócio. Quando indicar, ele
            aparece aqui com a situação: Novo, Em contato, Em negociação,
            Contrato fechado ou Não fechou.
          </p>
        ) : (
          <>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <span className={chipPlainCls}>
              {d.businessReferrals.length}{" "}
              {d.businessReferrals.length === 1 ? "negócio indicado" : "negócios indicados"}
            </span>
            {(() => {
              const inProgress = d.businessReferrals.filter(
                (b) => b.status === "Novo" || b.status === "Em contato" || b.status === "Em negociação",
              ).length;
              const closed = d.businessReferrals.filter((b) => b.status === "Contrato fechado").length;
              const lost = d.businessReferrals.filter((b) => b.status === "Não fechou").length;
              return (
                <>
                  {inProgress > 0 && (
                    <span className={chipPlainCls}>
                      {inProgress} em andamento
                    </span>
                  )}
                  {closed > 0 && (
                    <span className="bg-[var(--ok)] px-3 py-1.5 font-bold text-white">
                      {closed} com contrato fechado
                    </span>
                  )}
                  {lost > 0 && (
                    <span className="border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-semibold text-[var(--dim)]">
                      {lost} não fechou
                    </span>
                  )}
                </>
              );
            })()}
          </div>
          <ul className="mt-2 divide-y divide-[var(--border)]">
            {d.businessReferrals.map((b) => (
              <li key={b.id} className="py-2.5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-44 flex-1">
                    <span className="font-semibold text-[var(--text)]">{b.businessName}</span>{" "}
                    <span className="text-[var(--dim)]">
                      · {b.businessTypeLabel} · contato: {b.contact} · indicado em{" "}
                      {formatDateTime(b.createdAt)}
                    </span>
                  </span>
                  <span
                    className={
                      b.status === "Contrato fechado"
                        ? "bg-[var(--ok)] px-2 py-0.5 text-xs font-extrabold text-white"
                        : b.status === "Não fechou"
                          ? "bg-[var(--surface-alt)] px-2 py-0.5 text-xs font-extrabold text-[var(--dim)]"
                          : b.status === "Novo"
                            ? "bg-[var(--gold-strong)] px-2 py-0.5 text-xs font-extrabold text-[#231a00]"
                            : "bg-[var(--accent)] px-2 py-0.5 text-xs font-extrabold text-[var(--accent-text)]"
                    }
                  >
                    {b.status}
                  </span>
                </div>
                {b.contractSaleAmountCents != null && (
                  <p className="mt-1.5 border border-[var(--border)] bg-[var(--gold-soft)] px-3 py-2 text-sm text-[var(--text)]">
                    <strong>Contrato registrado:</strong>{" "}
                    {brl.format(b.contractSaleAmountCents / 100)}
                    {b.contractSaleDate ? ` · em ${formatSaleDate(b.contractSaleDate)}` : ""}
                    {b.contractCommissionsCount > 0
                      ? isConsumer
                        ? ` · gerou ${b.contractCommissionsCount} ${b.contractCommissionsCount === 1 ? "comissão" : "comissões"} (${brl.format(b.contractCommissionsTotalCents / 100)}) para a rede — como consumidor, você não recebe comissão: ela é só de afiliados, consultores e donos.`
                        : ` · gerou ${b.contractCommissionsCount} ${b.contractCommissionsCount === 1 ? "comissão" : "comissões"} (${brl.format(b.contractCommissionsTotalCents / 100)}) para a rede — as suas estão na seção Minhas comissões, logo abaixo.`
                      : " · nenhuma comissão foi gerada por esta venda com os percentuais definidos até agora."}
                  </p>
                )}
                <StatusHistory entries={b.history} />
              </li>
            ))}
          </ul>
          </>
        )}
      </div>

      {/* Comissões: só de afiliado, consultor e dono. O consumidor não
          ganha comissão (regra do servidor), então para ele esta seção
          não aparece — a explicação fica no quadro da Minha rede. */}
      {!isConsumer && (
      <div id="minhas-comissoes" className={box}>
        <h4 className={boldTitleCls}>
          Minhas comissões{" "}
          <span className="text-sm font-semibold text-[var(--dim)]">
            · a receber {brl.format(d.pendingCents / 100)} · recebidas {brl.format(d.paidCents / 100)}
          </span>
        </h4>
        {d.commissions.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Nenhuma comissão ainda. Quando alguém da sua rede comprar um kit ou
            produto, a comissão aparece aqui com o valor e a situação do
            pagamento.
          </p>
        ) : (
          commissionGroups.map((g) => (
            <div key={g.id} className="mt-4">
              <h5 className="flex flex-wrap items-baseline justify-between gap-2 font-display text-base font-bold text-[var(--text)]">
                <span>
                  {g.title}{" "}
                  <span className="text-sm font-semibold text-[var(--dim)]">
                    · {g.rows.length} {g.rows.length === 1 ? "comissão" : "comissões"}
                  </span>
                </span>
                <span>{brl.format(g.total / 100)}</span>
              </h5>
              {g.rows.length === 0 ? (
                <p className="mt-1.5 text-sm text-[var(--dim)]">{g.emptyText}</p>
              ) : (
                <ul className="mt-1 divide-y divide-[var(--border)]">
                  {g.rows.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                      <span className="min-w-44 flex-1">
                        <span className="font-semibold text-[var(--text)]">{c.reason}</span>{" "}
                        <span className="text-[var(--dim)]">
                          · {c.sourceName} · venda de {brl.format(c.saleAmountCents / 100)}
                          {c.percentBp > 0 ? ` · ${formatPercentBp(c.percentBp)}` : ""} ·{" "}
                          {formatDateTime(c.createdAt)}
                        </span>
                      </span>
                      <span className={boldTitleCls}>{brl.format(c.amountCents / 100)}</span>
                      <span className={`px-2 py-0.5 text-xs font-extrabold ${g.badgeCls}`}>
                        {c.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}
      </div>
      )}

      <div id="meus-orcamentos" className={box}>
        <h4 className={boldTitleCls}>Meus orçamentos e vendas</h4>
        {d.myQuotes.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Nenhum orçamento feito com o seu telefone até agora.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--border)]">
            {d.myQuotes.map((q) => (
              <li key={q.id} className="py-2 text-sm">
                <span className="font-semibold text-[var(--text)]">{q.need || "Orçamento"}</span>{" "}
                <span className="text-[var(--dim)]">· {brl.format(q.totalCents / 100)} · </span>
                <span
                  className={
                    q.status === "Concluído"
                      ? "font-bold text-[var(--ok)]"
                      : q.status === "Cancelado"
                        ? "font-bold text-[var(--danger)]"
                        : "font-bold text-[var(--gold)]"
                  }
                >
                  {q.status}
                </span>
                <span className="text-[var(--dim)]"> · {formatDateTime(q.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div id="minhas-compras" className={box}>
        <h4 className={boldTitleCls}>
          Minhas compras{" "}
          {purchasesCount > 0 && (
            <span className="text-sm font-semibold text-[var(--dim)]">
              · {purchasesCount}{" "}
              {purchasesCount === 1 ? "compra" : "compras"} ·{" "}
              {brl.format(purchasesTotalCents / 100)} no total
            </span>
          )}
        </h4>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Tudo que você já comprou na RCI: as cobranças suas que já foram
          pagas (compra direta na loja e cobranças quitadas) e as vendas
          que a RCI registrou no seu nome. Cobrança ainda em aberto não é
          compra concluída — ela fica na seção Minhas cobranças, logo
          abaixo.
        </p>
        {purchasesCount === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            Nenhuma compra concluída no seu nome até agora. Quando você
            comprar na loja e o pagamento for confirmado, ou a RCI
            registrar uma venda no seu nome, a compra aparece aqui.
          </p>
        ) : (
          <>
            {paidCharges.length > 0 && (
              <ul className="mt-2 divide-y divide-[var(--border)]">
                {paidCharges.map((b) => (
                  <li key={`charge-${b.id}`} className="py-2 text-sm">
                    <span className="font-semibold text-[var(--text)]">
                      {b.description || "Compra na RCI"}
                    </span>{" "}
                    <span className="text-[var(--dim)]">
                      · {brl.format(b.amountCents / 100)} ·{" "}
                      {b.paymentMethod === "cartao"
                        ? "paga no cartão"
                        : "paga por Pix"}{" "}
                      · compra de {formatDateTime(b.createdAt)}
                    </span>{" "}
                    <span className="bg-[var(--ok)] px-2 py-0.5 text-xs font-extrabold text-white">
                      Paga
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {d.myPurchases.length > 0 && (
              <ul className="mt-2 divide-y divide-[var(--border)]">
                {d.myPurchases.map((p, i) => (
                  <li key={`sale-${p.createdAt}-${i}`} className="py-2 text-sm">
                    <span className="font-semibold text-[var(--text)]">
                      {p.itemName ||
                        (p.kind === "kit" ? "Compra de kit" : "Compra de produto")}
                    </span>{" "}
                    <span className="text-[var(--dim)]">
                      · {p.kind === "kit" ? "kit" : "produto"} ·{" "}
                      {brl.format(p.amountCents / 100)} ·{" "}
                      {p.saleDate
                        ? `em ${formatSaleDate(p.saleDate)}`
                        : `registrada em ${formatDateTime(p.createdAt)}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {d.learning.length > 0 && (
        <div id="meus-cursos" className={box}>
          <h4 className={boldTitleCls}>
            Cursos e apostilas liberados para você
          </h4>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Você já fez o cadastro e entrou na sua conta, por isso o conteúdo
            completo aparece aqui. Na vitrine pública, quem ainda não se
            cadastrou vê só o título, a categoria e a apresentação. Marque
            cada módulo quando terminar de estudar: seu progresso fica salvo
            na sua conta e aparece igual em qualquer aparelho.
          </p>
          <p className="mt-2 border border-[var(--border)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]">
            <strong>Os cursos são gratuitos.</strong> Você não paga nada para
            fazer o curso. Ao concluir, se quiser receber o diploma, você paga
            só a emissão do diploma — é o único custo do curso.
          </p>
          <LearningProgressList
            email={email}
            password={password}
            learning={d.learning}
          />
        </div>
      )}
    </section>
  );
}

type LearningItem = AffiliateData["learning"][number];

/**
 * Cursos e apostilas liberados, com o progresso por módulo da pessoa.
 * Os módulos vêm da descrição real cadastrada de cada material (linhas
 * "Módulo N — …" — o servidor é quem reconhece; material sem linhas de
 * módulo tem uma etapa única, "Material completo"). Cada módulo pode ser
 * marcado como concluído e o estado fica salvo na conta (no servidor),
 * com barra de progresso por material. Ao concluir todos os módulos, o
 * aviso de conclusão aparece — e, nos cursos, lembra que o curso é
 * gratuito e só a emissão do diploma é paga, com o valor somente quando
 * a RCI o cadastrou (nenhum valor é inventado).
 */
function LearningProgressList({
  email,
  password,
  learning,
}: {
  email: string;
  password: string;
  learning: LearningItem[];
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const progress = useQuery({
    queryKey: ["course-progress", email],
    queryFn: () => api.getCourseProgress({ email, password }),
  });
  const toggle = useMutation({
    mutationFn: async (v: { learningId: number; moduleIndex: number; done: boolean }) =>
      await api.setCourseModuleDone({
        email,
        password,
        learningId: v.learningId,
        moduleIndex: v.moduleIndex,
        done: v.done,
      }),
    onSuccess: () => {
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["course-progress", email] });
    },
    onError: () =>
      setError("Não foi possível salvar seu progresso agora. Confira sua conexão e tente de novo."),
  });
  const byId = new Map(
    (progress.data?.items ?? []).map((i) => [i.learningId, i]),
  );

  return (
    <div>
      {progress.isPending && (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Carregando seu progresso nos cursos…
        </p>
      )}
      {progress.isError && (
        <p className="mt-3 text-sm text-[var(--dim)]" role="status">
          Não foi possível carregar seu progresso agora — os cursos continuam
          liberados abaixo.{" "}
          <button
            type="button"
            className="font-bold underline"
            onClick={() => void progress.refetch()}
          >
            Tentar de novo
          </button>
        </p>
      )}
      {error && (
        <p
          role="alert"
          className={alertDangerMtCls}
        >
          {error}
        </p>
      )}
      <ul className="mt-3 space-y-5">
        {learning.map((l) => {
          const p = byId.get(l.id);
          const intro = p ? p.intro : l.description;
          const pct =
            p && p.totalCount > 0
              ? Math.round((p.doneCount / p.totalCount) * 100)
              : 0;
          return (
            <li
              key={l.id}
              className="border-t border-[var(--border)] pt-4 first:border-t-0 first:pt-0"
            >
              <p className={kickerCls}>
                {l.kind === "course" ? "Curso" : "Apostila"}
              </p>
              <p className="mt-1 font-display text-lg font-bold text-[var(--text)]">
                {l.title}
              </p>
              {intro && (
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[var(--dim)]">
                  {intro}
                </p>
              )}
              {l.kind === "course" && (
                <div className="mt-2 space-y-1">
                  <p className="text-sm font-semibold text-[var(--dim)]">
                    <span className="inline-block bg-[var(--accent)] px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-[var(--accent-text)]">
                      Curso gratuito
                    </span>
                    {l.hours ? <span className="ml-2">{l.hours} horas</span> : null}
                  </p>
                  {!p?.completed && (
                    <p className="text-sm text-[var(--dim)]">
                      {l.certificateFeeCents ? (
                        <>
                          Diploma ao concluir: você só paga a emissão —{" "}
                          <strong className="text-[var(--text)]">
                            {brl.format(l.certificateFeeCents / 100)}
                          </strong>
                          .
                        </>
                      ) : (
                        <>
                          Diploma ao concluir: você só paga a emissão do diploma
                          (valor cadastrado pela RCI). O curso em si é gratuito.
                        </>
                      )}
                    </p>
                  )}
                </div>
              )}
              {l.kind !== "course" && l.hours && (
                <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
                  {l.hours} horas
                </p>
              )}
              {p && (
                <div className="mt-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-2.5 flex-1 bg-[var(--surface-alt)]"
                      role="img"
                      aria-label={`Progresso de ${l.title}: ${p.doneCount} de ${p.totalCount} ${p.totalCount === 1 ? "etapa concluída" : "módulos concluídos"}`}
                    >
                      <div
                        className="h-2.5 bg-[var(--accent)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-[var(--text)]">
                      {p.doneCount} de {p.totalCount}{" "}
                      {p.totalCount === 1 ? "etapa" : "módulos"}
                    </span>
                  </div>
                  <ol className="mt-3 space-y-2">
                    {p.modules.map((m) => (
                      <li
                        key={m.index}
                        className={`border px-3 py-2.5 ${
                          m.done
                            ? "border-[var(--accent)] bg-[var(--gold-soft)]"
                            : "border-[var(--border)] bg-[var(--surface)]"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={m.done}
                            aria-label={`${m.title} — ${m.done ? "marcar como não concluído" : "marcar como concluído"}`}
                            disabled={toggle.isPending}
                            onClick={() =>
                              toggle.mutate({
                                learningId: l.id,
                                moduleIndex: m.index,
                                done: !m.done,
                              })
                            }
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border-2 disabled:opacity-60 ${
                              m.done
                                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-transparent"
                            }`}
                          >
                            <Check size={16} aria-hidden="true" />
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[var(--text)]">
                              {m.title}
                            </p>
                            {m.done && m.doneAt && (
                              <p className="mt-0.5 text-xs font-semibold text-[var(--ok)]">
                                Concluído em {formatDateTime(m.doneAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                  {p.completed &&
                    (l.kind === "course" ? (
                      <p
                        className="mt-3 border border-[var(--accent)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]"
                        role="status"
                      >
                        <strong>Curso concluído!</strong> Você concluiu todos
                        os módulos. O curso é gratuito — o único valor é a
                        emissão do diploma, se você quiser recebê-lo:{" "}
                        {l.certificateFeeCents ? (
                          <strong>
                            {brl.format(l.certificateFeeCents / 100)}
                          </strong>
                        ) : (
                          "valor cadastrado pela RCI"
                        )}
                        . Para pedir o seu diploma, fale com a RCI pelo
                        atendimento.
                      </p>
                    ) : (
                      <p
                        className="mt-3 border border-[var(--accent)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]"
                        role="status"
                      >
                        <strong>Material concluído!</strong> Você marcou este
                        material como concluído. Ele continua liberado aqui
                        para você rever quando quiser.
                      </p>
                    ))}
                </div>
              )}
              {l.courseUrl && (
                <a
                  href={l.courseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
                >
                  Acessar as aulas
                </a>
              )}
              {l.link && (
                <a
                  href={l.link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block border-2 border-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--text)]"
                >
                  Abrir apostila (PDF)
                </a>
              )}
              {l.hasFile && (
                <BookletFile
                  email={email}
                  password={password}
                  learningId={l.id}
                  title={l.title}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BookletFile({
  email,
  password,
  learningId,
  title,
}: {
  email: string;
  password: string;
  learningId: number;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const file = useQuery({
    queryKey: ["learning-file", learningId],
    queryFn: () => api.getLearningFileUrl({ email, password, learningId }),
    enabled: open,
  });

  if (!open) {
    return (
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="border-2 border-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--text)]"
        >
          Ler a apostila (PDF)
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-[var(--text)]">{title} — PDF</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--text)]"
        >
          Fechar apostila
        </button>
      </div>
      {file.isPending ? (
        <p className="mt-3 text-sm text-[var(--dim)]">Preparando a apostila…</p>
      ) : file.isError || !file.data?.ok || !file.data.url ? (
        <p className="mt-3 text-sm text-[var(--danger)]" role="alert">
          Não foi possível preparar a apostila agora.{" "}
          <button type="button" className="underline" onClick={() => void file.refetch()}>
            Tentar de novo
          </button>
        </p>
      ) : file.data.contentType !== "application/pdf" ? (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Este arquivo não é um PDF e não pode ser lido aqui dentro.
        </p>
      ) : (
        <div className="mt-3 border border-[var(--border)] p-4">
          <p className="text-sm text-[var(--dim)]">
            A apostila é um arquivo PDF guardado no site. Toque no botão para
            abrir: ela abre no leitor de PDF do seu aparelho, sem pesar na
            abertura do site.
          </p>
          <a
            href={file.data.url}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block border-2 border-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--text)]"
          >
            Abrir a apostila (PDF)
          </a>
        </div>
      )}
    </div>
  );
}

type AffiliateData = ApiResponse<typeof api, "getAffiliateArea">;

/* Um item da situação da loja: pronto ou pendente, sempre com a situação
 * real vinda do cadastro da pessoa — nenhum item é estimado ou presumido. */
function StoreStatusItem({
  done,
  label,
  detail,
}: {
  done: boolean;
  label: string;
  detail: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border-2 ${
          done
            ? "border-[var(--ok)] bg-[var(--ok)] text-white"
            : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
        }`}
      >
        {done ? <Check size={14} /> : <Clock size={13} />}
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="font-bold text-[var(--text)]">
          {label} — {done ? "pronto" : "pendente"}
        </span>
        <span className="block text-[var(--dim)]">{detail}</span>
      </span>
    </li>
  );
}

function ConsultantStorePanel({
  email,
  password,
  data,
  boxCls,
}: {
  email: string;
  password: string;
  data: AffiliateData;
  boxCls: string;
}) {
  const queryClient = useQueryClient();
  const [storeName, setStoreName] = useState<string | null>(null);
  const [storeDescription, setStoreDescription] = useState<string | null>(null);
  const [storeType, setStoreType] = useState<StoreType | null>(null);
  const [kitId, setKitId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  // Produtos reais da própria loja, para montar o catálogo digital
  // compartilhável — só busca quando a loja está no ar.
  const storeQuery = useQuery({
    queryKey: ["consultant-store", data.storeSlug],
    queryFn: () => api.getConsultantStore({ slug: data.storeSlug }),
    enabled: data.storeActive && data.storeSlug.length > 0,
  });
  const myStore = storeQuery.data?.found ? storeQuery.data.store : null;
  const myCatalogText =
    storeQuery.data?.found && storeQuery.data.products.length > 0 && myStore
      ? catalogShareText(
          myStore.storeName,
          myStore.storeTypeLabel,
          myStore.consultantName,
          myStore.slug,
          data.referralCode,
          storeQuery.data.products,
        )
      : undefined;
  const hasLinkStats = data.linkClicks > 0 || data.linkSales.length > 0;

  const save = useMutation({
    mutationFn: async () =>
      await api.updateMyConsultantStore({
        email,
        password,
        storeName: storeName ?? data.storeName,
        storeDescription: storeDescription ?? data.storeDescription,
        storeType: (storeType ?? (data.storeType || "complete")) as StoreType,
        kitId,
      }),
    onSuccess: () => {
      setNotice("Sua loja foi atualizada.");
      setKitId(null);
      void queryClient.invalidateQueries({ queryKey: ["affiliate-area", email] });
      void queryClient.invalidateQueries({ queryKey: ["consultant-stores"] });
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Não foi possível salvar sua loja."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    save.mutate();
  }

  const kitBadge =
    data.kitStatus === "Kit ativo"
      ? "bg-[var(--ok)] text-white"
      : data.kitStatus === "Kit pendente"
        ? "bg-[var(--gold-strong)] text-[#231a00]"
        : "bg-[var(--surface-alt)] text-[var(--text)]";

  return (
    <div id="minha-loja" className={boxCls}>
      <h4 className="flex flex-wrap items-center gap-2 font-display font-bold text-[var(--text)]">
        Minha loja de consultor
        <span className={`px-2 py-0.5 text-xs font-extrabold ${kitBadge}`}>
          {data.kitStatus}
          {data.kitName ? ` · ${data.kitName}` : ""}
        </span>
      </h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        {data.storeActive ? (
          <>
            Sua loja está no ar na página de Consultores, como loja de{" "}
            {data.storeTypeLabel.toLowerCase()}, mostrando os produtos da RCI
            desse tipo. Cuide do nome e da apresentação dela aqui.
          </>
        ) : data.kitStatus === "Kit ativo" ? (
          <>
            Seu kit está ativo. Sua loja entra no ar quando a equipe da RCI
            publicá-la no Escritório
            {data.storePublished ? " e o seu cadastro estiver aprovado" : ""}.
          </>
        ) : data.kitStatus === "Kit pendente" ? (
          <>
            Seu kit{data.kitName ? ` (${data.kitName})` : ""} está pendente: a
            equipe da RCI confirma a compra com você e ativa o kit — aí sua
            loja de {data.storeTypeLabel.toLowerCase()} entra no ar.
          </>
        ) : (
          <>
            Você ainda não tem um kit. Escolha um kit abaixo (ou fale com a
            equipe da RCI): com o kit ativo, você ganha a sua própria loja —
            de óculos, de suplementos, de diversos ou completa.
          </>
        )}
      </p>
      <div className="mt-4 border border-[var(--border)] px-4 py-4">
        <p className={boldTitleCls}>Situação da sua loja</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          A loja entra no ar quando estes três itens estão prontos — cada um
          com a situação real do seu cadastro:
        </p>
        <ul className="mt-3 space-y-2.5">
          <StoreStatusItem
            done={data.registrationStatus === "Aprovado"}
            label="Cadastro aprovado"
            detail={
              data.registrationStatus === "Aprovado"
                ? "Seu cadastro está aprovado."
                : data.registrationStatus === "Recusado"
                  ? "Seu cadastro foi recusado — fale com a RCI no atendimento para entender e regularizar."
                  : "Seu cadastro está pendente de aprovação no Escritório."
            }
          />
          <StoreStatusItem
            done={data.kitStatus === "Kit ativo"}
            label="Kit ativo"
            detail={
              data.kitStatus === "Kit ativo"
                ? `Seu kit${data.kitName ? ` (${data.kitName})` : ""} está ativo.`
                : data.kitStatus === "Kit pendente"
                  ? `Seu kit${data.kitName ? ` (${data.kitName})` : ""} está pendente: a RCI confirma a compra com você e ativa o kit.`
                  : "Você ainda não tem um kit — escolha um no formulário abaixo ou fale com a RCI."
            }
          />
          <StoreStatusItem
            done={data.storePublished}
            label="Loja publicada pela RCI"
            detail={
              data.storePublished
                ? "A RCI já publicou a sua loja."
                : "A RCI publica a sua loja no Escritório — com o cadastro aprovado e o kit ativo, ela entra no ar."
            }
          />
        </ul>
        {data.storeActive ? (
          <p
            className="mt-3 border border-[var(--accent)] bg-[var(--gold-soft)] px-3 py-2.5 text-sm text-[var(--text)]"
            role="status"
          >
            <strong>Sua loja está no ar</strong> na página de Consultores, e o
            seu link curto, logo abaixo, leva direto para ela.
          </p>
        ) : (
          <p className="mt-3 text-sm text-[var(--dim)]">
            Quando os três itens estiverem prontos, sua loja entra no ar
            nesta mesma conta — sem outro cadastro e sem perder nada do que
            você já fez aqui.
          </p>
        )}
      </div>
      {data.storeSlug && (
        <div className="mt-4 border border-[var(--border)] bg-[var(--gold-soft)] px-4 py-4">
          <p className={boldTitleCls}>Link da sua loja</p>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Este é o endereço curto da sua loja, pelo nome dela. Compartilhe:
            quem abrir o site da RCI com ?loja={data.storeSlug} cai direto na
            sua loja, e a abertura conta no painel abaixo.
          </p>
          <div className="mt-3">
            <StoreShareButtons
              slug={data.storeSlug}
              storeName={data.storeName || "Minha loja"}
              referralCode={data.referralCode}
              catalogText={myCatalogText}
            />
          </div>
          {data.storeActive && (
            <p className="mt-2 text-sm text-[var(--dim)]">
              O botão “Compartilhar catálogo” manda o catálogo digital da sua
              loja — produtos e preços reais da vitrine — junto do seu link.
            </p>
          )}
        </div>
      )}
      <div className="mt-4 border border-[var(--border)] px-4 py-4">
        <p className={boldTitleCls}>Sua loja pelo seu link: cliques, vendas e comissões</p>
          {!hasLinkStats ? (
            <p className="mt-1 text-sm text-[var(--dim)]">
              Ainda não há cliques nem vendas registrados pelo seu link.
              Compartilhe o link da sua loja: cada abertura pelo link e cada
              venda registrada de quem entrou por ele aparecem aqui, com os
              dados reais.
            </p>
          ) : (
            <>
              {data.linkClicks > 0 && (
                <p className="mt-2 bg-[var(--gold-soft)] px-3 py-3 text-center">
                  <span className={statNumCls}>
                    {data.linkClicks}
                  </span>
                  <span className="text-xs font-semibold text-[var(--dim)]">
                    {data.linkClicks === 1 ? "clique no link da sua loja" : "cliques no link da sua loja"}
                  </span>
                </p>
              )}
              {data.linkSales.length > 0 && (
                <>
                  <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                    Vendas de quem entrou pelo seu link · total{" "}
                    {brl.format(data.linkSalesTotalCents / 100)}
                  </p>
                  <ul className="mt-1 divide-y divide-[var(--border)]">
                    {data.linkSales.map((s, i) => (
                      <li key={`${s.buyerName}-${s.createdAt}-${i}`} className="py-2 text-sm">
                        <span className="font-semibold text-[var(--text)]">{s.buyerName}</span>{" "}
                        <span className="text-[var(--dim)]">
                          · {s.kind === "kit" ? "compra de kit" : "venda de produto"} ·{" "}
                          {brl.format(s.amountCents / 100)} · {formatDateTime(s.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
          <p className="mt-3 border-t border-[var(--border)] pt-3 text-sm text-[var(--text)]">
            Suas comissões até agora:{" "}
            <strong>a receber {brl.format(data.pendingCents / 100)}</strong> ·{" "}
            <strong>{brl.format(data.paidCents / 100)} já recebidas</strong>.{" "}
            <a href="#minhas-comissoes" className="font-bold underline underline-offset-2">
              Ver o detalhe das comissões
            </a>
          </p>
        </div>
      <form onSubmit={handleSubmit} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={labelCls}>
          Nome da sua loja
          <input
            {...FIELDS.updateMyConsultantStore.storeName}
            value={storeName ?? data.storeName}
            onChange={(e) => setStoreName(e.target.value)}
            placeholder="Ex.: Ótica da Maria"
            className={inputCls}
          />
        </label>
        <label className={labelCls}>
          Tipo da loja
          <select
            value={storeType ?? (data.storeType || "complete")}
            onChange={(e) => setStoreType(e.target.value as StoreType)}
            className={inputCls}
            aria-label="Tipo da sua loja"
          >
            {STORE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "complete" ? "Loja completa (todos os produtos)" : `Loja de ${STORE_TYPE_LABELS[t].toLowerCase()}`}
              </option>
            ))}
          </select>
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          Apresentação da loja
          <textarea
            {...FIELDS.updateMyConsultantStore.storeDescription}
            value={storeDescription ?? data.storeDescription}
            onChange={(e) => setStoreDescription(e.target.value)}
            rows={2}
            className={inputCls}
            placeholder="Conte em uma frase o que a sua loja vende e como você atende."
          />
        </label>
        {data.kitStatus !== "Kit ativo" && data.availableKits.length > 0 && (
          <label className={`${labelCls} sm:col-span-2`}>
            Kit que você quer comprar
            <select
              value={kitId ?? ""}
              onChange={(e) => setKitId(e.target.value ? Number(e.target.value) : null)}
              className={inputCls}
              aria-label="Kit que você quer comprar"
            >
              <option value="">Manter como está</option>
              {data.availableKits.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name} — loja de {STORE_TYPE_LABELS[k.storeType as StoreType] ?? k.storeType}
                  {k.priceCents > 0 ? ` — ${brl.format(k.priceCents / 100)}` : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={save.isPending}
            className="bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)] disabled:opacity-60"
          >
            {save.isPending ? "Salvando…" : "Salvar minha loja"}
          </button>
          {notice && (
            <p role="status" className="mt-2 text-sm text-[var(--dim)]">{notice}</p>
          )}
        </div>
      </form>
    </div>
  );
}
