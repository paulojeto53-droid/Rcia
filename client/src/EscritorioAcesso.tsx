import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { Eye, EyeOff } from "lucide-react";
import { formatDateTime, matchesSearch, officeToken, setOfficeToken, alertDangerCls, alertBoxCls, boldTitleCls, xl2TitleCls, hintCls } from "./lib";
import { SearchCountRow, ghostBtn, inputCls, labelCls, primaryBtn } from "./Escritorio";
import { EmailFailureHelp, EmailServiceBanner } from "./EmailAvisos";

const FIELDS = actionFields<typeof Actions>();

export function OfficeAccess({
  onLoggedIn,
  onGoStore,
}: {
  onLoggedIn: (token: string) => void;
  onGoStore?: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-5 py-6 shadow-sm sm:px-7">
        <h1 className={xl2TitleCls}>
          Escritório RCI — acesso fechado
        </h1>
        <p className="mt-2 text-sm text-[var(--dim)]">
          Só entra quem já é dono cadastrado: e-mail e código de dono.
          Cadastro de dono não é feito nesta tela — é feito por um dono,
          dentro do Escritório, em Equipe e convites. Consultores e afiliados não
          entram aqui: a área deles é a Minha conta.
        </p>
        <EmailServiceBanner />
        <OfficeLoginForm onLoggedIn={onLoggedIn} />
        {onGoStore && (
          <button
            type="button"
            onClick={onGoStore}
            className="mt-4 w-full border-2 border-[var(--accent)] px-4 py-3 font-display font-bold text-[var(--text)]"
          >
            Ir para a loja
          </button>
        )}
        <OwnerCodeResendForm />
      </div>
    </div>
  );
}

function OfficeLoginForm({
  onLoggedIn,
}: {
  onLoggedIn: (token: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [credential, setCredential] = useState("");
  const [showCredential, setShowCredential] = useState(false);
  const [error, setError] = useState("");

  const login = useMutation({
    mutationFn: async () => await api.officeLogin({ email, credential }),
    onSuccess: (data) => {
      if (data.ok) {
        setOfficeToken(data.token);
        onLoggedIn(data.token);
      } else {
        setError("E-mail ou código não conferem, ou este e-mail não tem acesso ao Escritório.");
      }
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível entrar. Tente de novo."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) return setError("Informe seu e-mail.");
    if (!credential) return setError("Informe seu código de dono.");
    login.mutate();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
      <label className={labelCls}>
        E-mail
        <input {...FIELDS.officeLogin.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputCls} />
      </label>
      <label className={labelCls}>
        Código de dono
        <span className="relative mt-1 block">
          <input {...FIELDS.officeLogin.credential} type={showCredential ? "text" : "password"} value={credential} onChange={(e) => setCredential(e.target.value)} autoComplete="current-password" className="w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 pr-12 text-[var(--text)]" />
          <button
            type="button"
            onClick={() => setShowCredential((v) => !v)}
            aria-label={showCredential ? "Ocultar código" : "Mostrar código"}
            aria-pressed={showCredential}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-[var(--dim)]"
          >
            {showCredential ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </span>
        <span className={hintCls}>
          Digite o seu código de dono — o que o site enviou para o seu
          e-mail quando você foi cadastrado. Ele é só seu, não muda e não
          expira.
        </span>
      </label>
      {error && (
        <p role="alert" className={alertDangerCls}>
          {error}
        </p>
      )}
      <button type="submit" disabled={login.isPending} className="w-full bg-[var(--accent)] px-4 py-3 font-display text-lg font-bold text-[var(--accent-text)] disabled:opacity-60">
        {login.isPending ? "Entrando…" : "Entrar no Escritório"}
      </button>
    </form>
  );
}


type ResendResult = ApiResponse<typeof api, "resendOwnerAccessCode">;

function OwnerCodeResendForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResendResult | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const resend = useMutation({
    mutationFn: async () => await api.resendOwnerAccessCode({ email }),
    onSuccess: (data) => {
      setSubmittedEmail(email.trim().toLowerCase());
      setResult(data);
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Não foi possível pedir o código novo. Tente de novo."),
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
    queryKey: ["owner-code-delivery", submittedEmail],
    queryFn: async () =>
      await api.getOwnerCodeDeliveryStatus({ email: submittedEmail }),
    enabled: watching && submittedEmail !== "",
    refetchInterval: (query) => {
      const d = query.state.data;
      return !d || d.delivery === "pending" ? 8000 : false;
    },
  });
  const delivery = deliveryQuery.data?.delivery ?? result?.delivery ?? "none";
  const deliveryNote = deliveryQuery.data?.note ?? "";
  const deliveryReason = deliveryQuery.data?.reason ?? "";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.includes("@")) return setError("Informe o e-mail cadastrado como dono.");
    resend.mutate();
  }

  function reset() {
    setResult(null);
    setSubmittedEmail("");
    setError("");
  }

  return (
    <div className="mt-6 border-t border-[var(--border)] pt-5">
      <h3 className="font-display text-base font-bold text-[var(--text)]">
        É dono e o código não chegou?
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Informe o e-mail cadastrado como dono: o site gera um código de dono
        novo e envia para esse e-mail, do e-mail oficial da RCI. O código novo
        substitui o anterior — se um código antigo aparecer depois, use o mais
        novo.
      </p>
      {result === null ? (
        <form onSubmit={handleSubmit} className="mt-3 space-y-3" noValidate>
          <label className={labelCls}>
            E-mail cadastrado como dono
            <input {...FIELDS.resendOwnerAccessCode.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputCls} />
          </label>
          {error && (
            <p role="alert" className={alertDangerCls}>
              {error}
            </p>
          )}
          <button type="submit" disabled={resend.isPending} className={ghostBtn}>
            {resend.isPending ? "Pedindo…" : "Enviar um código novo"}
          </button>
        </form>
      ) : result.status === "not_owner" ? (
        <div className="mt-3 space-y-3">
          <p role="alert" className={alertBoxCls}>
            Nenhum código foi gerado: este e-mail não está cadastrado como
            dono do Escritório. Confira se digitou o e-mail certo — o código
            só é gerado para o e-mail cadastrado como dono. Se o e-mail
            estiver certo, um dono precisa cadastrar você em Equipe e
            convites, dentro do Escritório.
          </p>
          <button type="button" onClick={reset} className={ghostBtn}>
            Tentar com outro e-mail
          </button>
        </div>
      ) : result.status === "failed" ? (
        <div className="mt-3 space-y-3">
          <div role="alert" className={alertBoxCls}>
            <p>
              O código novo foi gerado, mas o envio do e-mail não começou —
              nenhum e-mail foi enviado. Tente de novo agora; não precisa
              esperar.
            </p>
            <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setError("");
                resend.mutate();
              }}
              disabled={resend.isPending}
              className={ghostBtn}
            >
              {resend.isPending ? "Tentando de novo…" : "Tentar enviar de novo agora"}
            </button>
            <button type="button" onClick={reset} className={ghostBtn}>
              Usar outro e-mail
            </button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>
          )}
        </div>
      ) : result.status === "cooldown" ? (
        <div className="mt-3 space-y-3">
          <p role="status" className="border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)]">
            Nenhum código novo foi gerado agora: um código já foi gerado para
            este e-mail há poucos minutos e continua valendo — gerar outro
            cancelaria esse.{" "}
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
            <div role="alert" className={alertBoxCls}>
              <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
            </div>
          )}
          <button type="button" onClick={reset} className={ghostBtn}>
            {delivery === "failed" ? "Pedir um código novo" : "Usar outro e-mail"}
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {delivery === "sent" ? (
            <p role="status" className="border border-[var(--ok)] px-3 py-2 text-sm text-[var(--text)]">
              Pronto: o e-mail com o seu código de dono novo foi enviado para{" "}
              {submittedEmail}. Confira a caixa de entrada e o spam e entre
              com esse código — o código anterior não vale mais.
            </p>
          ) : delivery === "failed" ? (
            <>
              <div role="alert" className={alertBoxCls}>
                <p>
                  O código novo foi gerado, mas o envio do e-mail falhou.
                  Peça um código novo para tentar de novo; não precisa
                  esperar.
                </p>
                <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
              </div>
              <button type="button" onClick={reset} className={ghostBtn}>
                Pedir um código novo
              </button>
            </>
          ) : (
            <p role="status" className="border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)]">
              Código novo gerado agora para {submittedEmail}. O envio do
              e-mail está em andamento — aguarde nesta tela: ela avisa aqui
              mesmo quando o envio confirmar. Não peça outro código enquanto
              isso, porque um código novo cancela este. Se o envio travar
              por mais de 3 minutos sem confirmar, esta tela mostra a falha
              e libera um pedido novo na hora — você nunca fica preso
              esperando um envio que não anda.
            </p>
          )}
        </div>
      )}
    </div>
  );
}


/* ---------------- Equipe e convites (dentro do Escritório) ---------------- */

type TeamData = ApiResponse<typeof api, "listOfficeTeam">;
type TeamMember = TeamData["members"][number];
type ResendOfficeResult = ApiResponse<typeof api, "resendOwnerCodeFromOffice">;

// Rótulo claro, em linguagem direta, da situação do e-mail com o código de
// dono mais recente daquela pessoa — o código em si nunca aparece na tela.
function codeEmailLabel(status: string): string {
  switch (status) {
    case "Enviado":
      return "código enviado por e-mail";
    case "Pendente":
      return "envio do código em andamento";
    case "Falhou":
      return "envio do código falhou";
    case "Usado":
      return "código já usado para entrar";
    case "Expirado":
      return "código expirado";
    default:
      return "";
  }
}

function TeamMemberRow({
  member,
  isMe,
  isOwner,
  onRemove,
  removing,
}: {
  member: TeamMember;
  isMe: boolean;
  isOwner: boolean;
  onRemove: (userId: number) => void;
  removing: boolean;
}) {
  const queryClient = useQueryClient();
  const [confirmResend, setConfirmResend] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [resendResult, setResendResult] = useState<ResendOfficeResult | null>(null);
  const [resendError, setResendError] = useState("");

  const resend = useMutation({
    mutationFn: async () =>
      await api.resendOwnerCodeFromOffice({ officeToken: officeToken(), userId: member.id }),
    onSuccess: (data) => {
      setResendResult(data);
      setConfirmResend(false);
      setResendError("");
      void queryClient.invalidateQueries({ queryKey: ["office-team"] });
    },
    onError: (e) =>
      setResendError(e instanceof Error ? e.message : "Não foi possível reenviar o código. Tente de novo."),
  });

  // Depois de um reenvio, a linha acompanha a entrega real do e-mail com o
  // código novo — nada de dizer "enviado" sem a confirmação do envio.
  const deliveryQuery = useQuery({
    queryKey: ["owner-code-delivery-row", member.email],
    queryFn: async () =>
      await api.getOwnerCodeDeliveryStatus({ email: member.email }),
    enabled: resendResult !== null,
    refetchInterval: (query) => {
      const d = query.state.data;
      return !d || d.delivery === "pending" ? 8000 : false;
    },
  });
  const delivery = deliveryQuery.data?.delivery ?? resendResult?.delivery ?? "none";
  const deliveryNote = deliveryQuery.data?.note ?? "";
  const deliveryReason = deliveryQuery.data?.reason ?? "";

  const displayName = member.name.trim();
  const codeStatus = codeEmailLabel(member.codeEmailStatus);

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-44 flex-1">
          <p className="font-semibold text-[var(--text)]">
            {displayName || member.email}
            {isMe && (
              <span className="ml-2 rounded-full border border-[var(--border)] bg-[var(--gold-soft)] px-2 py-0.5 align-middle text-xs font-bold text-[var(--text)]">
                Você
              </span>
            )}
          </p>
          <p className="text-sm text-[var(--dim)]">
            {member.email} · Dono · desde {formatDateTime(member.createdAt)}
          </p>
          <p className="text-sm text-[var(--dim)]">
            Nome de exibição na rede:{" "}
            {displayName ? (
              <span className="font-semibold text-[var(--text)]">{displayName}</span>
            ) : (
              "ainda não definido — na árvore da rede e para quem ele convida, aparece o e-mail dele"
            )}
          </p>
          {codeStatus && (
            <p className="text-sm text-[var(--dim)]">
              Código de dono: {codeStatus}
              {member.codeEmailAt && (
                <> · gerado em {formatDateTime(member.codeEmailAt)}</>
              )}
              {member.codeEmailNote && <> — {member.codeEmailNote}</>}
            </p>
          )}
        </div>
        {isOwner && !confirmResend && !confirmRemove && resendResult === null && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={ghostBtn}
              aria-label={`Reenviar código de dono para ${member.email}`}
              onClick={() => {
                setResendError("");
                setConfirmResend(true);
              }}
            >
              Reenviar código
            </button>
            {!isMe && (
              <button
                type="button"
                className={ghostBtn}
                aria-label={`Remover acesso de ${displayName || member.email}`}
                onClick={() => setConfirmRemove(true)}
              >
                Remover acesso
              </button>
            )}
          </div>
        )}
      </div>

      {isOwner && confirmResend && (
        <div className="mt-3 border border-[var(--border)] px-3 py-3 text-sm text-[var(--text)]">
          <p>
            Reenviar o código de {displayName || member.email}? O site gera
            um código de dono NOVO para {member.email} e envia
            automaticamente do e-mail oficial da RCI — o código atual para
            de valer. O código novo não aparece aqui: vai só para o e-mail{" "}
            {isMe ? "desse dono (o seu)" : "dele"}.
          </p>
          {resendError && (
            <p role="alert" className="mt-2 text-[var(--danger)]">{resendError}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={primaryBtn}
              disabled={resend.isPending}
              onClick={() => resend.mutate()}
            >
              {resend.isPending ? "Gerando e enviando…" : "Confirmar reenvio"}
            </button>
            <button
              type="button"
              className={ghostBtn}
              disabled={resend.isPending}
              onClick={() => setConfirmResend(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {isOwner && resendResult !== null && (
        <div className="mt-3">
          {resendResult.status === "failed" ? (
            <div role="alert" className={alertBoxCls}>
              <p>
                Um código novo foi gerado para {member.email}, mas o envio
                do e-mail não começou — nenhum e-mail foi enviado e o código
                anterior não vale mais. Tente reenviar de novo agora; não
                precisa esperar.
              </p>
              <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
            </div>
          ) : resendResult.status === "cooldown" ? (
            <div role="status" className="border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)]">
              <p>
                Nenhum código novo foi gerado agora para {member.email}: um
                código já foi gerado há poucos minutos e continua valendo —
                gerar outro cancelaria esse.{" "}
                {delivery === "sent" &&
                  "Esse código já foi enviado por e-mail: vale o código do e-mail mais recente."}
                {delivery === "pending" &&
                  "O envio desse código ainda está em andamento; esta linha atualiza sozinha quando o envio confirmar."}
                {delivery === "failed" &&
                  "O envio desse código falhou, então já dá para reenviar de novo agora, sem esperar."}
                {delivery === "none" &&
                  "Vale o código do e-mail mais recente."}
                {delivery !== "failed" && (
                  <>
                    {" "}
                    Se nenhum código chegar, dá para pedir outro em{" "}
                    {resendResult.waitMinutes}{" "}
                    {resendResult.waitMinutes === 1 ? "minuto" : "minutos"}.
                  </>
                )}
              </p>
              {delivery === "failed" && (
                <div className="mt-2">
                  <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
                </div>
              )}
            </div>
          ) : delivery === "sent" ? (
            <p role="status" className="border border-[var(--ok)] px-3 py-2 text-sm text-[var(--text)]">
              Código novo enviado para {member.email}.{" "}
              {isMe
                ? "Confira a sua caixa de entrada e o spam: para entrar de novo, use esse código novo — o anterior não vale mais. Você continua dentro do Escritório nesta sessão."
                : "Ele já pode entrar com o e-mail dele e esse código novo — o anterior não vale mais."}
            </p>
          ) : delivery === "failed" ? (
            <div role="alert" className={alertBoxCls}>
              <p>
                O código novo foi gerado para {member.email}, mas o envio do
                e-mail falhou — e o código anterior não vale mais. Reenvie de
                novo para tentar outra vez; não precisa esperar.
              </p>
              <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
            </div>
          ) : (
            <p role="status" className="border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)]">
              Código novo gerado para {member.email}. O envio do e-mail está
              em andamento — esta linha avisa aqui mesmo quando o envio
              confirmar ou falhar. Não reenvie outro enquanto isso: um código
              novo cancela este.
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {(resendResult.status === "failed" ||
              (resendResult.status === "cooldown" && delivery === "failed") ||
              (resendResult.status === "sent" && delivery === "failed")) && (
              <button
                type="button"
                className={ghostBtn}
                onClick={() => {
                  setResendResult(null);
                  setResendError("");
                  setConfirmResend(true);
                }}
              >
                Reenviar de novo
              </button>
            )}
            <button
              type="button"
              className={ghostBtn}
              onClick={() => setResendResult(null)}
            >
              Fechar aviso
            </button>
          </div>
        </div>
      )}

      {isOwner && confirmRemove && !isMe && (
        <div role="alert" className="mt-3 border border-[var(--danger)] px-3 py-3 text-sm text-[var(--text)]">
          <p>
            Remover o acesso de {displayName || member.email} ({member.email})?
            Ele perde o acesso ao Escritório na hora e as sessões abertas
            dele são encerradas. Só o acesso é removido: nenhum outro dado
            do site é apagado. Se ele precisar voltar, cadastre o e-mail
            dele de novo em “Cadastrar novo dono”.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="bg-[var(--danger)] px-4 py-2 font-semibold text-white disabled:opacity-60"
              disabled={removing}
              onClick={() => onRemove(member.id)}
            >
              {removing ? "Removendo…" : "Remover acesso"}
            </button>
            <button
              type="button"
              className={ghostBtn}
              disabled={removing}
              onClick={() => setConfirmRemove(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export function TeamSection({ myRole }: { myRole: string }) {
  const queryClient = useQueryClient();
  const teamQuery = useQuery({
    queryKey: ["office-team"],
    queryFn: () => api.listOfficeTeam({ officeToken: officeToken() }),
    // Enquanto o envio do e-mail com um código de dono não confirmou
    // ("Pendente"), a lista se atualiza sozinha: ninguém precisa
    // adivinhar se o e-mail saiu.
    refetchInterval: (query) => {
      const d = query.state.data;
      if (!d) return false;
      const sending = d.members.some((m) => m.codeEmailStatus === "Pendente");
      return sending ? 8000 : false;
    },
  });
  const [notice, setNotice] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [createdOwnerEmail, setCreatedOwnerEmail] = useState("");
  const [createdEmailQueued, setCreatedEmailQueued] = useState(true);
  const [teamSearch, setTeamSearch] = useState("");

  // Acompanha a entrega real do e-mail com o código do dono recém-cadastrado.
  // O código em si nunca aparece nesta tela — só vai para o e-mail do novo
  // dono; aqui aparece apenas a situação verdadeira do envio.
  const ownerDeliveryQuery = useQuery({
    queryKey: ["owner-code-delivery-team", createdOwnerEmail],
    queryFn: async () =>
      await api.getOwnerCodeDeliveryStatus({ email: createdOwnerEmail }),
    enabled: createdOwnerEmail !== "",
    refetchInterval: (query) => {
      const d = query.state.data;
      return !d || d.delivery === "pending" ? 8000 : false;
    },
  });
  const ownerDelivery = ownerDeliveryQuery.data?.delivery;
  const ownerDeliveryNote = ownerDeliveryQuery.data?.note ?? "";
  const ownerDeliveryReason = ownerDeliveryQuery.data?.reason ?? "";

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["office-team"] });
  };

  const removeUser = useMutation({
    mutationFn: async (userId: number) =>
      await api.removeOfficeUser({ officeToken: officeToken(), userId }),
    onSuccess: () => {
      setNotice("Acesso removido. Só o acesso saiu — nenhum outro dado do site foi apagado.");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível remover o acesso."),
  });

  const registerOwner = useMutation({
    mutationFn: async () =>
      await api.registerOwnerByEmail({ officeToken: officeToken(), email: ownerEmail }),
    onSuccess: (data) => {
      setCreatedOwnerEmail(data.ownerEmail);
      setCreatedEmailQueued(data.emailQueued);
      setNotice(
        data.emailQueued
          ? "Novo dono cadastrado e o envio do e-mail com o código dele começou, do e-mail oficial da RCI. A situação real da entrega aparece logo abaixo e se atualiza sozinha. O código não aparece nesta tela: ele vai só para o e-mail do novo dono, que entra com o e-mail dele e esse código."
          : "Novo dono cadastrado, mas o envio automático do e-mail com o código não começou. A situação aparece logo abaixo; na lista de donos, use “Reenviar código” ao lado do nome dele para o site gerar um código novo e tentar o envio de novo.",
      );
      setOwnerEmail("");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível cadastrar o dono."),
  });

  const [myNameDraft, setMyNameDraft] = useState<string | null>(null);

  const saveMyName = useMutation({
    mutationFn: async (name: string) =>
      await api.updateOfficeDisplayName({ officeToken: officeToken(), name }),
    onSuccess: (r) => {
      setNotice(
        `Nome de exibição salvo: ${r.name}. É assim que você aparece na árvore da rede e para quem se cadastra com o seu código.`,
      );
      setMyNameDraft(null);
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["office-network"] });
      void queryClient.invalidateQueries({ queryKey: ["office-session"] });
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Não foi possível salvar o nome de exibição."),
  });

  const data: TeamData | undefined = teamQuery.data;
  const isOwner = myRole === "owner";
  const me = data?.members.find((m) => m.id === data.myId);
  // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e sem
  // maiúsculas dos dois lados, por todas as palavras.
  const visibleMembers = (data?.members ?? []).filter((m) =>
    matchesSearch(`${m.name} ${m.email}`, teamSearch),
  );

  function handleSaveMyName(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    if (!me) return;
    const name = (myNameDraft ?? me.name).trim();
    if (!name) {
      setNotice("Informe o nome de exibição — é ele que aparece na árvore da rede.");
      return;
    }
    saveMyName.mutate(name);
  }

  function handleRegisterOwner(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    setCreatedOwnerEmail("");
    if (!ownerEmail.includes("@")) {
      setNotice("Informe o e-mail do novo dono.");
      return;
    }
    registerOwner.mutate();
  }

  return (
    <section aria-labelledby="team-office-title">
      <h3 id="team-office-title" className={xl2TitleCls}>
        Equipe e convites
      </h3>
      <p className="mt-1 max-w-xl text-sm text-[var(--dim)]">
        Quem tem acesso ao Escritório: só os donos — e é aqui, dentro do
        Escritório, que um dono cuida dos outros donos. A lista abaixo
        mostra cada dono com o e-mail dele, o nome de exibição na rede e a
        situação do e-mail com o código dele. Cadastrar novo dono é só pelo
        e-mail: o site gera o código pessoal dele e envia automaticamente
        do e-mail oficial da RCI — o código nunca aparece nesta tela, vai
        só para o e-mail do dono. Você não pode remover o seu próprio
        acesso, e o último dono nunca pode ser removido. Consultores e
        afiliados não entram no Escritório — cada um cuida da sua loja e
        da sua rede em Minha conta. Ninguém se cadastra como dono fora
        daqui.
      </p>
      {notice && <p role="status" className="mt-3 text-sm text-[var(--dim)]">{notice}</p>}

      {data && me && (
        <form onSubmit={handleSaveMyName} className="mt-4 max-w-xl rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4" noValidate>
          <h4 className={boldTitleCls}>Seu nome de exibição na rede</h4>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Dono é cadastrado só pelo e-mail, sem nome. Este é o nome que
            aparece para você na árvore da rede (Rede e comissões) e para
            quem se cadastra com o seu código de indicação. Enquanto ele
            estiver vazio, a árvore mostra o seu e-mail ({me.email}) e quem
            você convida vê apenas o nome institucional da RCI.
          </p>
          <label className={`${labelCls} mt-3`}>
            Nome de exibição
            <input {...FIELDS.updateOfficeDisplayName.name} type="text" value={myNameDraft ?? me.name} onChange={(e) => setMyNameDraft(e.target.value)} autoComplete="name" className={inputCls} placeholder="Como você aparece na árvore" />
          </label>
          <button type="submit" disabled={saveMyName.isPending} className={`${primaryBtn} mt-3`}>
            {saveMyName.isPending ? "Salvando…" : "Salvar nome de exibição"}
          </button>
        </form>
      )}

      {isOwner && (
        <form onSubmit={handleRegisterOwner} className="mt-4 max-w-xl rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm px-4 py-4" noValidate>
          <h4 className={boldTitleCls}>Cadastrar novo dono</h4>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Não há um dono único: você pode cadastrar outros donos, com o
            mesmo acesso que você. Cadastre só o e-mail da pessoa: o site
            gera o código de dono dela e envia automaticamente para esse
            e-mail, do e-mail oficial da RCI. Ela entra com o e-mail dela e
            esse código — o código não expira e não aparece nesta tela.
          </p>
          <label className={`${labelCls} mt-3`}>
            E-mail do novo dono
            <input {...FIELDS.registerOwnerByEmail.email} type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} autoComplete="email" className={inputCls} />
          </label>
          <button type="submit" disabled={registerOwner.isPending} className={`${primaryBtn} mt-3`}>
            {registerOwner.isPending ? "Cadastrando…" : "Cadastrar dono e enviar o código"}
          </button>
          {createdOwnerEmail && (
            <div className="mt-4">
              {!createdEmailQueued ? (
                <div role="alert" className={alertBoxCls}>
                  <p>
                    O dono {createdOwnerEmail} foi cadastrado, mas o envio
                    automático do e-mail com o código dele não começou —
                    nenhum e-mail foi enviado. Na lista de donos abaixo, use
                    “Reenviar código” ao lado do nome dele para o site gerar
                    um código novo e tentar o envio de novo.
                  </p>
                  <EmailFailureHelp reason={ownerDeliveryReason} note={ownerDeliveryNote} />
                </div>
              ) : ownerDelivery === "sent" ? (
                <p role="status" className="border border-[var(--ok)] px-3 py-2 text-sm text-[var(--text)]">
                  E-mail com o código enviado para {createdOwnerEmail}. O
                  novo dono já pode entrar com o e-mail dele e o código que
                  chegou nesse e-mail.
                </p>
              ) : ownerDelivery === "failed" ? (
                <div role="alert" className={alertBoxCls}>
                  <p>
                    O envio do e-mail com o código para {createdOwnerEmail}{" "}
                    falhou. Na lista de donos abaixo, use “Reenviar código”
                    ao lado do nome dele para o site gerar um código novo e
                    tentar o envio de novo.
                  </p>
                  <EmailFailureHelp reason={ownerDeliveryReason} note={ownerDeliveryNote} />
                </div>
              ) : (
                <p role="status" className="border border-[var(--border)] px-3 py-2 text-sm text-[var(--text)]">
                  O envio do e-mail com o código para {createdOwnerEmail}{" "}
                  está em andamento — esta tela avisa aqui mesmo quando o
                  envio confirmar ou falhar.
                </p>
              )}
              <button
                type="button"
                className={`${ghostBtn} mt-2`}
                onClick={() => setCreatedOwnerEmail("")}
              >
                Fechar aviso
              </button>
            </div>
          )}
        </form>
      )}

      {teamQuery.isPending && <p className="mt-4 text-[var(--dim)]">Carregando equipe…</p>}
      {teamQuery.isError && (
        <p className="mt-4 text-[var(--danger)]">
          Não foi possível carregar a equipe.{" "}
          <button type="button" className="underline" onClick={() => void teamQuery.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {data && (
        <>
          <label className={`${labelCls} mt-6 max-w-md`}>
            Buscar na equipe
            <input type="search" value={teamSearch} onChange={(e) => setTeamSearch(e.target.value)} placeholder="Nome ou e-mail — pode escrever sem acento" className={inputCls} />
          </label>
          <SearchCountRow
            clearLabel="Limpar busca da equipe"
            onClear={
              teamSearch.trim() !== ""
                ? () => setTeamSearch("")
                : undefined
            }
          >
            {visibleMembers.length} de {data.members.length}{" "}
            {data.members.length === 1 ? "pessoa" : "pessoas"} da equipe
            {teamSearch.trim() !== "" && " nesta busca"}
          </SearchCountRow>
          <h4 className="mt-6 font-display font-bold text-[var(--text)]">Quem tem acesso</h4>
          {data.members.length === 1 && (
            <p className="mt-2 max-w-xl text-sm text-[var(--dim)]">
              Hoje só há um dono com acesso ao Escritório. É preciso manter
              pelo menos um dono: o último dono não pode ser removido. Para
              trocar de dono, cadastre o novo primeiro e só depois remova o
              antigo.
            </p>
          )}
          {visibleMembers.length === 0 && (
            <p className="mt-2 text-sm text-[var(--dim)]">Ninguém da equipe bate com essa busca.</p>
          )}
          <ul className="mt-2 divide-y divide-[var(--border)] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            {visibleMembers.map((m) => (
              <TeamMemberRow
                key={m.id}
                member={m}
                isMe={m.id === data.myId}
                isOwner={isOwner}
                removing={removeUser.isPending && removeUser.variables === m.id}
                onRemove={(userId) => {
                  setNotice("");
                  removeUser.mutate(userId);
                }}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
