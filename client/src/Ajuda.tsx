import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import { EmailFailureHelp } from "./EmailAvisos";
import { StatusHistory } from "./Historico";
import type { Actions } from "../../server/src/actions";
import {
  ArrowLeft,
  ArrowLeftRight,
  Clock,
  GraduationCap,
  LifeBuoy,
  ListChecks,
  Mail,
  MessageCircle,
  Network,
  Package,
  Receipt,
  Search,
  Send,
  Store,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import type { CompanyInfo } from "./Institucional";
import { formatDateTime, normalizeSearchText, whatsappLink, secTitleCls, chipStrongCls, leadCls, boldTitleCls, lgTitleCls, dimTextCls, xlTitleCls } from "./lib";

const FIELDS = actionFields<typeof Actions>();

const formInputCls =
  "mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)]";
const formLabelCls = "block text-sm font-semibold text-[var(--text)]";

/* Formulário de contato da Central de Ajuda: nome, e-mail, assunto e
 * mensagem. Ao enviar, a mensagem é salva como um atendimento com
 * situação "Novo" e aparece na seção Atendimento do Escritório, onde a
 * equipe acompanha (Novo → Em atendimento → Resolvido) e responde pelo
 * e-mail informado. Nada é enviado por e-mail automaticamente aqui: o
 * registro fica guardado no site para a equipe acompanhar. */
function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const send = useMutation({
    mutationFn: async () =>
      await api.submitSupportTicket({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      }),
    onSuccess: () => {
      setSent(true);
      setError("");
    },
    onError: (e) =>
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível enviar a sua mensagem. Tente de novo.",
      ),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Informe o seu nome.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Informe um e-mail válido — é nele que a RCI responde.");
      return;
    }
    if (!subject.trim()) {
      setError("Informe o assunto da sua mensagem.");
      return;
    }
    if (!message.trim()) {
      setError("Escreva a sua mensagem.");
      return;
    }
    setError("");
    send.mutate();
  }

  if (sent) {
    return (
      <div className="mt-5 border border-[var(--border)] bg-[var(--gold-soft)] px-5 py-5">
        <p className={lgTitleCls}>
          Mensagem enviada. Obrigado, {name.trim().split(" ")[0]}!
        </p>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
          O seu atendimento entrou como <strong className="text-[var(--text)]">Novo</strong> no
          Escritório da RCI. A equipe acompanha cada atendimento — Novo, Em
          atendimento e Resolvido — e responde no e-mail{" "}
          <strong className="text-[var(--text)]">{email.trim()}</strong>. Guarde esse
          e-mail: é por ele que a resposta chega e é para ele que a RCI
          envia o código de acompanhamento — com o código, você vê a
          situação do seu atendimento logo abaixo, em{" "}
          <strong className="text-[var(--text)]">Acompanhe o seu atendimento</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setName("");
            setEmail("");
            setSubject("");
            setMessage("");
          }}
          className="mt-4 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
        >
          Escrever outra mensagem
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 max-w-2xl" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={formLabelCls}>
          Seu nome
          <input
            {...FIELDS.submitSupportTicket.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Como podemos te chamar"
            className={formInputCls}
            autoComplete="name"
          />
        </label>
        <label className={formLabelCls}>
          Seu e-mail
          <input
            {...FIELDS.submitSupportTicket.email}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            className={formInputCls}
            autoComplete="email"
          />
        </label>
      </div>
      <label className={`${formLabelCls} mt-4`}>
        Assunto
        <input
          {...FIELDS.submitSupportTicket.subject}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Ex.: dúvida sobre uma cobrança, troca de produto…"
          className={formInputCls}
        />
      </label>
      <label className={`${formLabelCls} mt-4`}>
        Mensagem
        <textarea
          {...FIELDS.submitSupportTicket.message}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          placeholder="Conte com detalhes o que você precisa: pedido, cobrança, produto, curso…"
          className={formInputCls}
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-[var(--danger)]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={send.isPending}
        className="mt-4 flex items-center gap-2 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)] disabled:opacity-60"
      >
        <Send size={16} aria-hidden="true" />
        {send.isPending ? "Enviando…" : "Enviar mensagem para a RCI"}
      </button>
    </form>
  );
}

/* Selo de situação do atendimento, com as mesmas três situações que o
 * Escritório usa: Novo, Em atendimento e Resolvido. */
function ticketStatusBadgeCls(status: string): string {
  if (status === "Resolvido") return "bg-[var(--ok)] text-white";
  if (status === "Em atendimento")
    return "bg-[var(--accent)] text-[var(--accent-text)]";
  return "bg-[var(--gold-strong)] text-[#231a00]";
}

type TrackingRequestResult = ApiResponse<
  typeof api,
  "requestSupportTrackingCode"
>;

/* Acompanhamento do próprio atendimento, em duas etapas: (1) a pessoa
 * informa o MESMO e-mail que usou no formulário de contato e a RCI
 * envia um código de 6 números para esse e-mail — é o código que prova
 * que o e-mail é dela, porque saber um e-mail não prova nada; (2) com o
 * código, ela vê somente os atendimentos dela — assunto, situação
 * (Novo, Em atendimento ou Resolvido) e datas, sem a mensagem e sem a
 * observação interna do Escritório. Sem o código certo, nenhum
 * atendimento é mostrado a ninguém. Quem tem conta também vê os
 * atendimentos, com a mensagem, dentro da Minha conta, com o login. */
function TicketTracking() {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [result, setResult] = useState<TrackingRequestResult | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [resendNote, setResendNote] = useState("");

  const request = useMutation({
    mutationFn: async () =>
      await api.requestSupportTrackingCode({ email: email.trim() }),
    onSuccess: (data) => {
      setResult(data);
      setError("");
      if (
        data.status === "sent" ||
        data.status === "cooldown" ||
        data.status === "failed"
      ) {
        setSubmittedEmail(email.trim().toLowerCase());
      }
      if (data.status === "sent" || data.status === "cooldown") {
        setStep(2);
      }
    },
    onError: (e) =>
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível pedir o código agora. Tente de novo.",
      ),
  });

  // Enquanto o envio automático não confirma, a tela confere o estado
  // real da entrega de tempos em tempos — nada de dizer "enviado" sem
  // saber. Também confere quando o envio falhou, para mostrar o motivo.
  const watching =
    result !== null &&
    submittedEmail !== "" &&
    result.status !== "no_tickets";
  const deliveryQuery = useQuery({
    queryKey: ["support-tracking-delivery", submittedEmail],
    queryFn: async () =>
      await api.getSupportTrackingDeliveryStatus({ email: submittedEmail }),
    enabled: watching,
    refetchInterval: (query) => {
      const d = query.state.data;
      return !d || d.delivery === "pending" ? 8000 : false;
    },
  });
  const delivery = deliveryQuery.data?.delivery ?? result?.delivery ?? "none";
  const deliveryNote = deliveryQuery.data?.note ?? "";
  const deliveryReason = deliveryQuery.data?.reason ?? "";
  const deliveryMinutesAgo = deliveryQuery.data?.minutesAgo ?? 0;

  // Reenviar o código para o MESMO e-mail, sem voltar à primeira etapa:
  // o servidor decide a verdade — código novo enviado (o anterior para
  // de valer), cooldown (o anterior continua valendo) ou falha (dá para
  // tentar de novo na hora).
  const resend = useMutation({
    mutationFn: async () =>
      await api.requestSupportTrackingCode({ email: submittedEmail }),
    onSuccess: (data) => {
      setResult(data);
      void queryClient.invalidateQueries({
        queryKey: ["support-tracking-delivery", submittedEmail],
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
      setCodeError(
        e instanceof Error
          ? e.message
          : "Não foi possível reenviar o código. Tente de novo.",
      ),
  });

  const lookup = useMutation({
    mutationFn: async () =>
      await api.listSupportTicketsWithCode({
        email: submittedEmail,
        code: code.trim(),
      }),
    onSuccess: () => setCodeError(""),
    onError: (e) =>
      setCodeError(
        e instanceof Error
          ? e.message
          : "Não foi possível consultar os seus atendimentos agora. Tente de novo.",
      ),
  });
  const tickets = lookup.data?.tickets ?? [];

  function onRequestSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(
        "Informe o e-mail válido que você usou no formulário de contato.",
      );
      return;
    }
    setError("");
    request.mutate();
  }

  function onCodeSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      setCodeError("Digite o código de 6 números que chegou no seu e-mail.");
      return;
    }
    setCodeError("");
    lookup.mutate();
  }

  function restart() {
    setStep(1);
    setResult(null);
    setSubmittedEmail("");
    setCode("");
    setError("");
    setCodeError("");
    setResendNote("");
    lookup.reset();
  }

  return (
    <div className="mt-8 border-t border-[var(--border)] pt-6">
      <h3 className={secTitleCls}>
        <ListChecks size={20} aria-hidden="true" className="text-[var(--gold)]" />
        Acompanhe o seu atendimento
      </h3>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
        Já escreveu para a RCI pelo formulário acima? Veja a situação de
        cada atendimento seu: <strong className="text-[var(--text)]">Novo</strong>,
        quando a mensagem chegou e aguarda a equipe;{" "}
        <strong className="text-[var(--text)]">Em atendimento</strong>,
        enquanto a equipe cuida do caso; e{" "}
        <strong className="text-[var(--text)]">Resolvido</strong>, quando
        ele foi concluído. Cada atendimento mostra também o{" "}
        <strong className="text-[var(--text)]">histórico da situação</strong>,
        com a data de cada mudança. Para proteger os seus dados, a
        consulta é em duas etapas: informe o mesmo e-mail do formulário e
        a RCI envia um <strong className="text-[var(--text)]">código de 6 números</strong>{" "}
        para ele; só com o código você vê os seus atendimentos — ninguém
        vê atendimento de outra pessoa só por saber o e-mail dela.
      </p>

      {lookup.isSuccess ? (
        <div className="mt-5 max-w-2xl">
          <p role="status" className="text-sm font-semibold text-[var(--text)]">
            {tickets.length}{" "}
            {tickets.length === 1 ? "atendimento" : "atendimentos"} de{" "}
            {submittedEmail}:
          </p>
          <ul className="mt-3 space-y-3">
            {tickets.map((t) => (
              <li
                key={t.id}
                className="border border-[var(--border)] bg-[var(--surface)] px-4 py-4"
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
                <p className="mt-1 text-sm text-[var(--dim)]">
                  {t.status === "Resolvido"
                    ? "Este atendimento foi concluído pela equipe. Se precisar de mais alguma coisa, escreva uma nova mensagem no formulário acima."
                    : "A resposta da equipe chega no seu e-mail. Quando a situação mudar, a nova situação aparece aqui."}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[var(--dim)]">
            O código que você usou não vale de novo. Para consultar outra
            vez, peça um código novo.
          </p>
          <button
            type="button"
            onClick={restart}
            className="mt-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
          >
            Fazer outra consulta
          </button>
        </div>
      ) : step === 1 ? (
        <div className="mt-4 max-w-2xl">
          <form onSubmit={onRequestSubmit} noValidate>
            <label className={formLabelCls}>
              E-mail usado no formulário de contato
              <input
                {...FIELDS.requestSupportTrackingCode.email}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className={formInputCls}
                autoComplete="email"
              />
            </label>
            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-[var(--danger)]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={request.isPending}
              className="mt-4 flex items-center gap-2 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)] disabled:opacity-60"
            >
              <Mail size={16} aria-hidden="true" />
              {request.isPending
                ? "Pedindo o código…"
                : "Enviar o código para o meu e-mail"}
            </button>
          </form>
          {result?.status === "no_tickets" && (
            <p role="status" className="mt-4 border border-[var(--border)] bg-[var(--gold-soft)] px-4 py-4 text-sm leading-relaxed text-[var(--text)]">
              Nenhum atendimento encontrado para{" "}
              <strong>{email.trim()}</strong>, então nenhum código foi
              enviado. Confira se o e-mail é o mesmo que você informou ao
              enviar a mensagem — é só com ele que os seus atendimentos
              aparecem. Se ainda não escreveu, use o formulário de contato
              acima.
            </p>
          )}
          {result?.status === "failed" && (
            <div role="alert" className="mt-4 border border-[var(--danger)] bg-[var(--surface)] px-4 py-4 text-sm leading-relaxed text-[var(--text)]">
              <p className="font-display font-bold">
                O código de acompanhamento não saiu desta vez.
              </p>
              {delivery === "failed" ? (
                <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
              ) : (
                <p className="mt-1">
                  O envio automático não começou. Tente de novo agora —
                  não precisa esperar.
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 max-w-2xl">
          {result?.status === "cooldown" && delivery !== "failed" && (
            <p role="status" className="border border-[var(--border)] bg-[var(--gold-soft)] px-4 py-3 text-sm leading-relaxed text-[var(--text)]">
              Um código já foi enviado para{" "}
              <strong>{submittedEmail}</strong> e continua valendo (ele
              vale por 1 hora). Digite o código do e-mail mais recente
              aqui embaixo; um código novo só pode ser pedido em{" "}
              {result.waitMinutes}{" "}
              {result.waitMinutes === 1 ? "minuto" : "minutos"}.
            </p>
          )}
          {delivery === "pending" && (
            <p role="status" className="mt-3 text-sm text-[var(--dim)]">
              Enviando o código para <strong className="text-[var(--text)]">{submittedEmail}</strong>…
              confira a caixa de entrada e o spam. Esta tela confirma aqui
              mesmo quando o envio sair.
            </p>
          )}
          {delivery === "sent" && (
            <p role="status" className="mt-3 text-sm text-[var(--dim)]">
              Código enviado para{" "}
              <strong className="text-[var(--text)]">{submittedEmail}</strong>
              {deliveryMinutesAgo > 0
                ? ` há ${deliveryMinutesAgo} ${deliveryMinutesAgo === 1 ? "minuto" : "minutos"}`
                : " agora há pouco"}
              . Confira a caixa de entrada e o spam: ele vale por 1 hora e
              serve uma única vez.
            </p>
          )}
          {delivery === "failed" && (
            <div role="alert" className="mt-3 border border-[var(--danger)] bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed text-[var(--text)]">
              <p className="font-display font-bold">
                O envio do código falhou — nenhum e-mail chegou.
              </p>
              <EmailFailureHelp reason={deliveryReason} note={deliveryNote} />
              <p className="mt-1">
                Use o botão “Reenviar código” aqui embaixo para tentar de
                novo, sem esperar.
              </p>
            </div>
          )}
          {resendNote && (
            <p role="status" className="mt-3 text-sm font-semibold text-[var(--text)]">
              {resendNote}
            </p>
          )}
          <form onSubmit={onCodeSubmit} className="mt-4" noValidate>
            <label className={formLabelCls}>
              Código de 6 números que chegou no seu e-mail
              <input
                {...FIELDS.listSupportTicketsWithCode.code}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex.: 123456"
                className={formInputCls}
                autoComplete="one-time-code"
                inputMode="numeric"
              />
            </label>
            {codeError && (
              <p role="alert" className="mt-3 text-sm font-semibold text-[var(--danger)]">
                {codeError}
              </p>
            )}
            <button
              type="submit"
              disabled={lookup.isPending}
              className="mt-4 flex items-center gap-2 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)] disabled:opacity-60"
            >
              <ListChecks size={16} aria-hidden="true" />
              {lookup.isPending ? "Consultando…" : "Ver meus atendimentos"}
            </button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resend.mutate()}
              disabled={resend.isPending}
              className="border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)] disabled:opacity-60"
            >
              {resend.isPending ? "Reenviando…" : "Reenviar código"}
            </button>
            <button
              type="button"
              onClick={restart}
              className="border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
            >
              Trocar e-mail
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Para onde um botão de resposta pode levar a pessoa dentro do site.
export type AjudaTarget =
  | "loja"
  | "cadastro"
  | "conta"
  | "consultores"
  | "rede"
  | "seja-consultor"
  | "trocas"
  | "pagamentos"
  | "privacidade";

type Qa = {
  q: string;
  a: string;
  link?: { label: string; target: AjudaTarget };
};

type Topic = {
  id: string;
  label: string;
  Icon: typeof Store;
  intro: string;
  items: Qa[];
};

// Todas as respostas abaixo descrevem SOMENTE o funcionamento real do
// site, com as mesmas palavras das páginas Loja, Cadastro, Rede,
// Consultores, Seja Consultor e das páginas oficiais (Termos, Trocas e
// Pagamentos). Nenhum preço, percentual, prazo ou dado novo foi criado
// para esta página: percentuais de comissão seguem "a definir" e os
// prazos citados são os do Código de Defesa do Consumidor, como nas
// páginas oficiais.
const TOPICS: Topic[] = [
  {
    id: "loja",
    label: "Loja",
    Icon: Store,
    intro: "Comprar, pagar e receber na loja da RCI.",
    items: [
      {
        q: "Como compro na loja da RCI?",
        a: "Monte o carrinho e feche de um dos dois jeitos: em Comprar agora, a cobrança é gerada na hora, por Pix ou cartão; em Pedir orçamento, a equipe confirma produtos, valores e entrega ou retirada com você antes de qualquer pagamento.",
        link: { label: "Ir para a loja", target: "loja" },
      },
      {
        q: "Preciso de cadastro para comprar?",
        a: "Não. Na compra direta você informa nome e e-mail; no pedido de orçamento, nome e telefone. O cadastro é gratuito e serve para o resto: ele libera os cursos e apostilas na Minha conta e o seu lugar na rede, se alguém te indicou.",
        link: { label: "Fazer meu cadastro", target: "cadastro" },
      },
      {
        q: "Quais são as formas de pagamento da loja?",
        a: "Pix e cartão — a RCI não trabalha com boleto. No Pix da compra direta, o QR Code e o copia e cola aparecem na tela, e a cobrança também chega no seu e-mail e fica na Minha conta. No cartão, a cobrança é enviada por e-mail para você concluir o pagamento com a RCI.",
        link: { label: "Ler a página de Pagamentos e entregas", target: "pagamentos" },
      },
      {
        q: "Um produto está como “sob encomenda”. O que isso quer dizer?",
        a: "Quer dizer que ele não está em estoque no momento. Você pode pedir mesmo assim: a RCI confirma o prazo com você no atendimento antes de concluir a compra.",
      },
      {
        q: "Como funciona a entrega ou a retirada?",
        a: "A entrega ou a retirada é combinada com você no atendimento: no pedido de orçamento, você já indica a sua preferência; na compra direta, a RCI combina logo depois da compra. Nenhum frete é cobrado sem a sua confirmação.",
      },
      {
        q: "Posso comprar na loja de um consultor?",
        a: "Pode. Na página Consultores, cada consultor com kit ativo e loja publicada tem a própria loja, com os produtos da RCI do tipo que ele escolheu (óculos, suplementos, diversos ou completa). Comprar na loja dele usa o mesmo carrinho da loja principal.",
        link: { label: "Ver as lojas dos consultores", target: "consultores" },
      },
    ],
  },
  {
    id: "cadastro",
    label: "Cadastro",
    Icon: UserPlus,
    intro: "Criar sua conta, entrar na rede e recuperar a senha.",
    items: [
      {
        q: "O cadastro é pago?",
        a: "Não. O cadastro é gratuito, como Consumidor Inteligente, como Afiliado ou como Consultor. O afiliado não compra kit nem mantém loja; o consultor só paga se decidir comprar um kit para ter a própria loja.",
        link: { label: "Fazer meu cadastro", target: "cadastro" },
      },
      {
        q: "Quais dados o cadastro pede e como ele funciona?",
        a: "São 3 etapas: perfil e indicação, endereço, e revisão e contrato. O cadastro pede nome, e-mail, telefone, CPF, data de nascimento e endereço. Se alguém te indicou, informe o código na etapa 1: o site confere na hora e mostra quem indicou; sem código, você entra direto na rede da RCI. Se fechar a tela no meio, o rascunho fica salvo no aparelho.",
        link: { label: "Ir para o cadastro", target: "cadastro" },
      },
      {
        q: "Alguém me indicou. Como entro na rede dessa pessoa?",
        a: "Abra o link de indicação que a pessoa te mandou ou informe o código dela no cadastro. Você entra logo abaixo de quem te indicou, com a numeração sequencial da rede dele (Meu Afiliado 1, 2, 3…, Meu Consultor 1, 2, 3…). Quem se cadastra sem indicação entra direto na rede da RCI.",
      },
      {
        q: "Esqueci a senha da Minha conta. O que eu faço?",
        a: "Na tela de entrada da Minha conta, use a recuperação de senha: o site envia um código para o seu e-mail, a partir do e-mail oficial da RCI, e com ele você cria uma senha nova. Se o envio falhar, a tela mostra o que aconteceu e libera um pedido novo na hora.",
        link: { label: "Entrar na Minha conta", target: "conta" },
      },
      {
        q: "Quem vê os dados do meu cadastro?",
        a: "A equipe da RCI no Escritório (os donos) vê os dados necessários para atender você, e quem te indicou vê seu nome e sua posição na rede dele. A RCI não vende seus dados e não os usa para publicidade de terceiros. Os detalhes estão na Política de Privacidade.",
        link: { label: "Ler a Política de Privacidade", target: "privacidade" },
      },
    ],
  },
  {
    id: "kits",
    label: "Kits",
    Icon: Package,
    intro: "O kit do consultor e a loja própria dele.",
    items: [
      {
        q: "O que é o kit de consultor?",
        a: "É o kit que o consultor compra para ter a própria loja dentro da RCI. A loja pode ser de óculos, de suplementos, de diversos ou completa, e mostra os produtos da RCI daquele tipo. Quem cuida do nome e da apresentação da loja é o próprio consultor, na Minha conta dele.",
        link: { label: "Ver como funciona ser consultor", target: "seja-consultor" },
      },
      {
        q: "Quanto custa o kit de consultor?",
        a: "Os kits são cadastrados pelos donos no Escritório e aparecem, cada um com o seu preço, na página Consultores. O valor que vale é o do kit publicado, escolhido por você no cadastro — enquanto nenhum kit estiver publicado, nenhum preço é anunciado.",
        link: { label: "Ver os kits publicados", target: "consultores" },
      },
      {
        q: "Como pago o kit?",
        a: "Por Pix ou cartão, como nas outras compras do site. A RCI não trabalha com boleto bancário. A equipe confirma a compra do kit com você antes de ativar.",
      },
      {
        q: "Escolhi o kit no cadastro. Quando a minha loja abre?",
        a: "O kit entra como pendente. A equipe confirma a compra com você e ativa o kit; com o kit ativo, o cadastro aprovado e a loja publicada, ela aparece na página de Consultores. Até lá, você participa da rede como afiliado.",
      },
      {
        q: "Posso participar da rede sem comprar kit nenhum?",
        a: "Pode. Sem kit ativo, você participa como afiliado: indica pessoas com o seu código, acompanha sua rede e suas comissões em Minha conta e ganha sobre as suas indicações diretas e vendas. A loja própria é só do consultor com kit ativo.",
      },
    ],
  },
  {
    id: "comissoes",
    label: "Comissões",
    Icon: Wallet,
    intro: "Como as comissões nascem e onde acompanhar as suas.",
    items: [
      {
        q: "Quais são os percentuais das comissões?",
        a: "Eles são definidos pelos donos e ficam guardados no Escritório, em Rede e comissões. Enquanto um percentual estiver em 0%, ele significa “ainda não definido”: as vendas são registradas, mas nenhuma comissão é gerada por aquela regra. Nenhum percentual é prometido aqui porque ainda não foi definido.",
      },
      {
        q: "Quando uma comissão é gerada?",
        a: "Só quando há venda real de kit ou de produto feita pela rede e registrada no Escritório, pelas regras da árvore. Sem venda registrada, não há comissão.",
      },
      {
        q: "Quem ganha comissão sobre o quê?",
        a: "Afiliados e consultores ganham sobre as próprias indicações diretas e as vendas deles. Os donos não ganham sobre as próprias indicações: eles ganham sobre os resultados da árvore inteira deles e sobre os produtos vendidos na loja.",
        link: { label: "Entender as regras na página Rede", target: "rede" },
      },
      {
        q: "Onde acompanho as minhas comissões?",
        a: "Em Minha conta, na sua área: lá aparecem as suas comissões, as suas indicações diretas com o número de cada uma e o tamanho da sua rede.",
        link: { label: "Abrir a Minha conta", target: "conta" },
      },
      {
        q: "Participar da rede é uma garantia de renda?",
        a: "Não. Participar da rede não é emprego nem promessa de ganho: as comissões dependem das vendas efetivamente realizadas pela sua rede e registradas no Escritório.",
      },
    ],
  },
  {
    id: "cursos",
    label: "Cursos",
    Icon: GraduationCap,
    intro: "Cursos e apostilas gratuitos, conteúdo protegido e diploma.",
    items: [
      {
        q: "Os cursos da RCI são pagos?",
        a: "Não. Todos os cursos da RCI são gratuitos: você não paga nada para estudar, do começo ao fim.",
        link: { label: "Ver os cursos na loja", target: "loja" },
      },
      {
        q: "Então o que é pago num curso?",
        a: "Só a emissão do diploma, e só para quem conclui o curso e pede o diploma. O valor é a taxa de emissão cadastrada pela RCI para aquele curso, mostrada na vitrine e na Minha conta. Se o diploma não for emitido, a taxa é devolvida.",
      },
      {
        q: "Por que o conteúdo do curso não aparece na loja?",
        a: "Para proteger o material: na vitrine pública aparecem só o título, a categoria e uma linha de apresentação, com o selo de conteúdo protegido. Os módulos, os links das aulas e os arquivos aparecem só dentro da Minha conta de quem fez o cadastro.",
      },
      {
        q: "Como acesso um curso ou uma apostila depois do cadastro?",
        a: "Entre na Minha conta com seu e-mail e senha: os cursos e apostilas publicados ficam liberados lá, com o conteúdo completo. Apostilas com arquivo guardado no site têm o botão “Abrir a apostila (PDF)”, que abre o material no leitor de PDF do seu aparelho.",
        link: { label: "Abrir a Minha conta", target: "conta" },
      },
      {
        q: "Preciso pagar o diploma para terminar o curso?",
        a: "Não. O curso é gratuito até o fim; a taxa é só da emissão do diploma, cobrada de quem conclui o curso e pede o diploma.",
      },
    ],
  },
  {
    id: "cobrancas",
    label: "Cobranças",
    Icon: Receipt,
    intro: "Pix, cartão, parcelas e onde ver as suas cobranças.",
    items: [
      {
        q: "Recebi uma cobrança da RCI. Como pago?",
        a: "Se for Pix, pague pelo QR Code ou pelo código copia e cola: eles estão no e-mail da cobrança e na sua Minha conta. Se for cartão, a cobrança chega por e-mail para você concluir o pagamento com a RCI.",
      },
      {
        q: "A RCI envia boleto?",
        a: "Não. As cobranças da RCI são só por Pix ou cartão — a RCI não emite boleto bancário em nenhum lugar do site.",
      },
      {
        q: "Como confiro se uma cobrança Pix é da RCI mesmo?",
        a: "Antes de confirmar no aplicativo do seu banco, confira o nome do recebedor — tem que ser a RCI — e se o valor é exatamente o da cobrança. Se algo estiver diferente, não pague e fale com a RCI.",
      },
      {
        q: "A minha compra pode ser parcelada?",
        a: "Pode, quando a RCI gerar a cobrança em parcelas mensais: cada parcela tem o seu próprio vencimento, o seu QR Code e o seu e-mail, e você acompanha cada uma separadamente na Minha conta.",
      },
      {
        q: "Onde vejo todas as minhas cobranças?",
        a: "Em Minha conta, na seção Minhas cobranças: lá estão as suas cobranças em aberto, as vencidas em destaque e as já pagas, com os totais de cada situação.",
        link: { label: "Ver minhas cobranças", target: "conta" },
      },
      {
        q: "Recebi uma cobrança que não reconheço. O que faço?",
        a: "Não pague. Fale com a RCI pelo e-mail oficial ou pelo WhatsApp, no bloco de atendimento no fim desta página: a equipe confere a cobrança com você.",
      },
    ],
  },
  {
    id: "rede",
    label: "Rede",
    Icon: Network,
    intro: "Papéis, indicação, numeração, árvore e negócios (B2B).",
    items: [
      {
        q: "Quais são os papéis da rede?",
        a: "Três: Dono, Consultor e Afiliado. Os donos administram a RCI no Escritório; o consultor vende com a própria loja, com o kit ativo; o afiliado indica e vende sem kit e sem loja. Não existe outro papel na rede.",
        link: { label: "Ver a página Rede completa", target: "rede" },
      },
      {
        q: "Como recebo o meu código de indicação?",
        a: "Ao se cadastrar, você ganha um código próprio e exclusivo. Ele aparece na sua área em Minha conta, junto com o botão de compartilhar no WhatsApp, suas indicações, sua árvore e suas comissões. Quem se cadastrar informando o seu código entra logo abaixo de você.",
        link: { label: "Abrir a Minha conta", target: "conta" },
      },
      {
        q: "Como funciona a numeração na árvore (Meu Afiliado 1, Meu Consultor 1)?",
        a: "Cada pessoa é o topo da própria árvore. Quem você indica fica logo abaixo de você, com numeração sequencial separada por tipo: Meu Afiliado 1, 2, 3…, Meu Consultor 1, 2, 3…. Quem essas pessoas indicam forma os próximos galhos da árvore.",
        link: { label: "Ver a árvore na página Rede", target: "rede" },
      },
      {
        q: "Quem pode ter quem abaixo de si na árvore?",
        a: "Donos podem ter afiliados e consultores diretos abaixo deles. Afiliados podem ter outros afiliados abaixo deles. Consultores podem ter afiliados e outros consultores abaixo deles.",
      },
      {
        q: "Posso indicar empresas e negócios, e não só pessoas (B2B)?",
        a: "Pode. A rede também cadastra outros negócios — maquininhas de pagamento, plataformas digitais, seguros e telecomunicações. O afiliado apenas indica o contato comercial e ganha comissão se o negócio fechar contrato; o consultor faz a prospecção ativa, apresenta o serviço, ajuda o estabelecimento a configurar e pode cadastrar outros consultores. Indique no formulário “Indicar um negócio agora”, na seção Negócios (B2B) da página Rede: a indicação cai no Escritório e você acompanha a situação em Minha conta, em “Minhas indicações de negócios”.",
        link: { label: "Ler a seção Negócios (B2B)", target: "rede" },
      },
    ],
  },
  {
    id: "trocas",
    label: "Trocas",
    Icon: ArrowLeftRight,
    intro: "Arrependimento, defeito, devolução e reembolso.",
    items: [
      {
        q: "Posso desistir de uma compra feita pelo site?",
        a: "Pode, em até 7 dias corridos, contados da confirmação da compra ou do recebimento do produto, sem precisar justificar (art. 49 do Código de Defesa do Consumidor). O valor pago é devolvido integralmente, pelo mesmo meio de pagamento usado na compra, e os custos da devolução são da RCI.",
      },
      {
        q: "E se o produto chegar com defeito?",
        a: "Você pode reclamar em até 30 dias (produtos não duráveis) ou 90 dias (produtos duráveis), contados do recebimento, conforme os arts. 18 e 26 do CDC. A RCI providencia o reparo em até 30 dias; se o problema não for resolvido nesse prazo, você escolhe: troca do produto, devolução do valor pago ou abatimento proporcional do preço.",
      },
      {
        q: "O produto chegou diferente do pedido, faltando item ou avariado. E agora?",
        a: "Fale com a RCI assim que receber: a equipe troca ou completa o pedido sem custo para você.",
      },
      {
        q: "Como peço uma troca ou uma devolução?",
        a: "Chame a RCI pelo e-mail oficial ou pelo WhatsApp, informando seu nome, o pedido e o motivo. A equipe confirma os dados e combina a devolução ou a troca com você. As regras completas estão na página de Trocas, devoluções e reembolsos.",
        link: { label: "Ler as regras completas de trocas", target: "trocas" },
      },
      {
        q: "Comprei um kit de consultor e desisti. Posso devolver?",
        a: "Pode, pelo mesmo direito de arrependimento de 7 dias das compras pelo site, enquanto o kit não tiver sido utilizado.",
      },
    ],
  },
];

const TOTAL = TOPICS.reduce((sum, t) => sum + t.items.length, 0);

// Busca sem depender de acento nem de maiúsculas: "comissao" acha
// "comissão", "pix" acha "Pix". A normalização é a ÚNICA do site,
// `normalizeSearchText` de lib.ts, aplicada DOS DOIS LADOS da
// comparação:
//   1. no termo que a pessoa digita — ver `words` no componente, que
//      passa a busca por `normalizeSearchText` antes de separar as
//      palavras;
//   2. nas perguntas, nas respostas e nos nomes dos temas — ver
//      `matches`, que monta o texto pesquisável com
//      `normalizeSearchText` antes de comparar.
// Todas as palavras digitadas precisam aparecer na pergunta, na
// resposta ou no nome do tema — valendo também os sinônimos abaixo,
// para a palavra que a pessoa usa achar a palavra que a resposta usa
// ("certificado" acha a resposta do "diploma", "email" acha "e-mail",
// "parcelamento" acha "parcelas").

const SYNONYMS: Record<string, string[]> = {
  email: ["e-mail"],
  certificado: ["diploma"],
  diploma: ["certificado"],
  parcelamento: ["parcelas"],
  devolucao: ["troca", "devolver"],
  troca: ["devolucao", "devolver"],
  desistir: ["arrependimento"],
  arrependimento: ["desistir"],
  frete: ["entrega"],
  entrega: ["retirada"],
  comprar: ["compra"],
  compra: ["comprar"],
  pagamento: ["pagar"],
  pagar: ["pagamento"],
};

function matches(item: Qa, topicLabel: string, words: string[]): boolean {
  if (words.length === 0) return true;
  // Lado do conteúdo: pergunta, resposta e nome do tema passam pela
  // MESMA normalização do termo digitado (sem acentos, sem maiúsculas)
  // antes da comparação — é o que faz "comissao" encontrar "comissão".
  const haystack = normalizeSearchText(`${item.q} ${item.a} ${topicLabel}`);
  return words.every((w) => {
    if (haystack.includes(w)) return true;
    return (SYNONYMS[w] ?? []).some((s) => haystack.includes(s));
  });
}

export function Ajuda({
  company,
  initialQuery,
  focusForm,
  onBack,
  onNavigate,
}: {
  company: CompanyInfo;
  // Palavra digitada no cartão de atendimento da Loja: a busca da Central
  // já abre preenchida com ela.
  initialQuery?: string;
  // Vindo do botão de formulário do cartão da Loja: a página já abre
  // rolada até o formulário de contato.
  focusForm?: boolean;
  onBack: () => void;
  onNavigate: (target: AjudaTarget) => void;
}) {
  const [query, setQuery] = useState(initialQuery ?? "");
  const [topicId, setTopicId] = useState<string>("todos");

  useEffect(() => {
    if (!focusForm) return;
    const el = document.getElementById("ajuda-contato");
    if (el) {
      el.scrollIntoView({ block: "start" });
    }
  }, [focusForm]);

  // Lado do termo digitado: a busca da pessoa passa pela MESMA
  // normalização aplicada às perguntas, respostas e temas (sem
  // acentos, sem maiúsculas) antes de virar palavras de busca.
  const words = useMemo(
    () => normalizeSearchText(query).split(/\s+/).filter(Boolean),
    [query],
  );
  const searching = words.length > 0;

  const visibleTopics = useMemo(
    () =>
      TOPICS.filter((t) => topicId === "todos" || t.id === topicId)
        .map((t) => ({
          ...t,
          visible: t.items.filter((item) => matches(item, t.label, words)),
        }))
        .filter((t) => t.visible.length > 0),
    [topicId, words],
  );
  const visibleCount = visibleTopics.reduce((sum, t) => sum + t.visible.length, 0);
  const filtering = searching || topicId !== "todos";

  function clearAll() {
    setQuery("");
    setTopicId("todos");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Voltar para a loja
      </button>

      <p className="mt-6 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold)]">
        <LifeBuoy size={16} aria-hidden="true" /> Central de Ajuda
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-[var(--text)] sm:text-4xl">
        Como podemos ajudar?
      </h1>
      <p className={leadCls}>
        Procure pela sua dúvida ou escolha um tema. As respostas explicam o
        funcionamento real do site: compras, cadastro, kits, comissões,
        cursos, cobranças, rede e trocas.
      </p>

      {/* Menu da página: fixo sob o cabeçalho e na MESMA ordem em que as
          seções aparecem na página — a pessoa acha qualquer parte em um toque. */}
      <div className="sticky top-[60px] z-30 -mx-4 mt-4 bg-[var(--bg)]/95 px-4 py-2 backdrop-blur">
        <nav aria-label="Nesta página" className="flex flex-wrap gap-1.5">
          {[
            { href: "#ajuda-inicio", label: "Busca e temas" },
            { href: "#ajuda-contato", label: "Fale com a RCI" },
            { href: "#ajuda-acompanhamento", label: "Acompanhe seu atendimento" },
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

      {/* Busca por palavra */}
      <div id="ajuda-inicio" className="scroll-mt-40">
        <div className="relative mt-5 max-w-2xl">
          <Search
            size={20}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dim)]"
          />
          <label htmlFor="ajuda-busca" className="sr-only">
            Buscar na Central de Ajuda
          </label>
          <input
            id="ajuda-busca"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busque por uma palavra: pix, kit, diploma, senha…"
            className="w-full border border-[var(--border)] bg-[var(--surface)] py-3 pl-11 pr-11 text-[var(--text)] shadow-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar a busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-[var(--dim)]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-[var(--dim)]">
          A busca não liga para acentos: “comissao” acha “comissão”, e
          “certificado” acha a resposta do diploma.
        </p>
      </div>

      {/* Temas */}
      <nav aria-label="Temas da Central de Ajuda" className="no-scrollbar -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4">
        <button
          type="button"
          onClick={() => setTopicId("todos")}
          aria-pressed={topicId === "todos"}
          className={
            topicId === "todos"
              ? "shrink-0 bg-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--accent-text)]"
              : "shrink-0 border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]"
          }
        >
          Todos os temas · {TOTAL}
        </button>
        {TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTopicId(t.id)}
            aria-pressed={topicId === t.id}
            className={
              topicId === t.id
                ? "shrink-0 bg-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--accent-text)]"
                : "shrink-0 border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]"
            }
          >
            {t.label} · {t.items.length}
          </button>
        ))}
      </nav>

      <p role="status" className="mt-4 text-sm font-semibold text-[var(--dim)]">
        {filtering
          ? `${visibleCount} ${visibleCount === 1 ? "resposta encontrada" : "respostas encontradas"}`
          : `${TOTAL} perguntas e respostas em ${TOPICS.length} temas`}
      </p>

      {/* Perguntas por tema */}
      {visibleTopics.length > 0 ? (
        visibleTopics.map((topic) => (
          <section key={topic.id} aria-labelledby={`ajuda-${topic.id}`} className="mt-8">
            <h2
              id={`ajuda-${topic.id}`}
              className="flex items-center gap-2 font-display text-2xl font-extrabold text-[var(--text)]"
            >
              <topic.Icon size={24} aria-hidden="true" className="text-[var(--gold)]" />
              {topic.label}
            </h2>
            <p className="mt-1 text-sm text-[var(--dim)]">{topic.intro}</p>
            <div className="mt-4 space-y-2">
              {topic.visible.map((item) => {
                const link = item.link;
                return (
                  <details
                    key={item.q}
                    open={searching || undefined}
                    className="border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm"
                  >
                    <summary className="cursor-pointer font-display font-bold text-[var(--text)]">
                      {item.q}
                    </summary>
                    <p className={dimTextCls}>{item.a}</p>
                    {link && (
                      <button
                        type="button"
                        onClick={() => onNavigate(link.target)}
                        className="mt-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
                      >
                        {link.label}
                      </button>
                    )}
                  </details>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <div className="mt-8 border border-[var(--border)] bg-[var(--surface)] px-5 py-6 text-center shadow-sm">
          <p className={lgTitleCls}>
            Nenhuma resposta encontrada
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[var(--dim)]">
            Tente outra palavra — por exemplo “pix”, “kit”, “curso” ou
            “troca” — ou fale com a RCI no atendimento abaixo.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-4 bg-[var(--accent)] px-5 py-2.5 font-display font-bold text-[var(--accent-text)]"
          >
            Limpar busca e temas
          </button>
        </div>
      )}

      {/* Não achou? Atendimento */}
      <section id="ajuda-contato" aria-labelledby="ajuda-atendimento" className="mt-10 scroll-mt-40 border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-sm">
        <h2 id="ajuda-atendimento" className={xlTitleCls}>
          Não achou a sua dúvida?
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
          Escreva pelo formulário abaixo: a sua mensagem cai direto na seção
          Atendimento do Escritório da RCI, com a situação <strong className="text-[var(--text)]">Novo</strong>,
          e a equipe acompanha até resolver — Novo, Em atendimento e
          Resolvido — respondendo no e-mail que você informar. Depois de
          enviar, acompanhe a situação aqui mesmo, logo abaixo do
          formulário, com o código que a RCI envia para o mesmo e-mail.
          Cobrança que você não reconhece não deve ser paga antes de
          conferir com a equipe.
        </p>
        <ContactForm />
        <div id="ajuda-acompanhamento" className="scroll-mt-40">
          <TicketTracking />
        </div>
        <p className="mt-6 border-t border-[var(--border)] pt-4 text-sm text-[var(--dim)]">
          Prefere falar direto? Use o e-mail oficial ou o WhatsApp da loja:
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={`mailto:${company.officialEmail}`}
            className="flex items-center gap-2 bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-text)]"
          >
            <Mail size={16} aria-hidden="true" /> {company.officialEmail}
          </a>
          {company.whatsapp && (
            <a
              href={whatsappLink(company.whatsapp, "Olá! Vim pela Central de Ajuda do site da RCI e preciso de atendimento.")}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
            >
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp da RCI
            </a>
          )}
        </div>
        {company.supportHours && (
          <p className="mt-4 flex items-center gap-2 text-sm text-[var(--dim)]">
            <Clock size={16} aria-hidden="true" className="shrink-0 text-[var(--gold)]" />
            <span>
              Horário de atendimento:{" "}
              <strong className="text-[var(--text)]">{company.supportHours}</strong>
            </span>
          </p>
        )}
      </section>
    </div>
  );
}
