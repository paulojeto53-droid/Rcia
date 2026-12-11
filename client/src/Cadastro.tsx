import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Copy,
  LoaderCircle,
  ShoppingBag,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import { api } from "./api";
import type { Actions } from "../../server/src/actions";
import { brl, digitsOnly, formatCepInput, formatCpfInput, formatPhoneInput, isValidCpf, isValidEmail, loadAppState, saveAppState, STORE_TYPE_LABELS, STORE_TYPES, whatsappLink, type StoreType, linkCls, outlineBtnCls, lgTitleCls, bigCardCls } from "./lib";

const DRAFT_KEY = "rci-cadastro-draft-v1";

type Profile = "consumer" | "affiliate" | "consultant";

const PROFILE_LABELS: Record<Profile, string> = {
  consumer: "Consumidor Inteligente",
  affiliate: "Afiliado",
  consultant: "Consultor",
};

const PROFILE_CARDS: {
  value: Profile;
  icon: LucideIcon;
  title: string;
  tagline: string;
  points: string[];
  note: string;
}[] = [
  {
    value: "consumer",
    icon: ShoppingBag,
    title: "Consumidor Inteligente",
    tagline: "Para comprar e estudar na RCI",
    points: [
      "Compra na loja RCI e acompanha pedidos e cobranças na Minha conta",
      "Cursos e apostilas gratuitos liberados para você — só a emissão do diploma é paga",
      "Recebe um código de indicação próprio para convidar quem você quiser",
    ],
    note: "O Consumidor não recebe comissões da rede. Para indicar e ganhar comissão, escolha Afiliado.",
  },
  {
    value: "affiliate",
    icon: Users,
    title: "Afiliado",
    tagline: "Para indicar e ganhar comissão, sem loja",
    points: [
      "Indica pessoas e negócios (B2B) com o seu link e o seu código de indicação",
      "Ganha comissão sobre as suas indicações diretas e sobre as vendas geradas por elas, registrada na sua área em Minha conta",
      "Não precisa comprar kit nem manter loja",
    ],
    note: "Os percentuais das comissões são definidos pelos donos da RCI e ficam guardados no Escritório — nenhum percentual é prometido nesta tela.",
  },
  {
    value: "consultant",
    icon: Store,
    title: "Consultor",
    tagline: "Para vender com a sua loja própria",
    points: [
      "Compra um kit da RCI e, com o kit ativo, ganha a sua própria loja aqui no site — de óculos, de suplementos, de diversos ou completa",
      "Vende os produtos da loja dele, indica pessoas e negócios e monta a própria rede",
      "Ganha as mesmas comissões de indicação direta e de vendas do afiliado",
    ],
    note: "O kit entra como pendente no cadastro: a equipe da RCI confirma a compra com você antes de a sua loja entrar no ar.",
  },
];

type CadastroDraft = {
  profile: string;
  storeType: string;
  storeName: string;
  kitId: number | null;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthDate: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  uf: string;
  referralCode: string;
};

const FIELDS = actionFields<typeof Actions>();

const UFS = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB",
  "PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

const inputCls =
  "mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-[var(--text)]";
const labelCls = "block text-sm font-semibold text-[var(--text)]";

const STEPS = [
  { n: 1, label: "Perfil e indicação" },
  { n: 2, label: "Endereço" },
  { n: 3, label: "Revisão e contrato" },
] as const;

function readUrlReferralCode(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (
      params.get("ref") ?? params.get("indicador") ?? params.get("codigo") ?? ""
    ).toUpperCase();
  } catch {
    return "";
  }
}

export function Cadastro({
  whatsapp,
  onBack,
  onGoAccount,
}: {
  whatsapp: string;
  onBack: () => void;
  onGoAccount: () => void;
}) {
  const [phase, setPhase] = useState<1 | 2 | 3 | 4>(1);
  const [profile, setProfile] = useState<Profile>("consumer");
  const [storeType, setStoreType] = useState<StoreType>("glasses");
  const [storeName, setStoreName] = useState("");
  const [kitId, setKitId] = useState<number | null>(null);
  const kitsQuery = useQuery({
    queryKey: ["public-kits"],
    queryFn: () => api.listPublicKits({}),
  });
  const kits = kitsQuery.data?.kits ?? [];
  const chosenKit = kits.find((k) => k.id === kitId) ?? null;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // A senha da Minha conta é criada aqui, na etapa 1, e NUNCA entra no
  // rascunho salvo no aparelho — ela só vai para o servidor no envio.
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [uf, setUf] = useState("");
  const [showContract, setShowContract] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [referralCode, setReferralCode] = useState<string>(readUrlReferralCode);
  const [myLabel, setMyLabel] = useState("");
  const [ownCode, setOwnCode] = useState("");
  const [regId, setRegId] = useState(0);
  const [emailQueued, setEmailQueued] = useState(false);
  const [refSnapshot, setRefSnapshot] = useState<{ name: string; roleLabel: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Validação do código de indicação EM TEMPO REAL: o código digitado é
  // conferido com uma pequena pausa (para não consultar a cada tecla) e a
  // tela mostra o estado verdadeiro — conferindo, válido (com o nome e o
  // papel de quem indicou), não encontrado ou erro de conferência. Sem
  // código, a pessoa entra direto na rede da RCI.
  const codeTrim = referralCode.trim().toUpperCase();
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
  const codeCheckFailed =
    codeActive && !codeChecking && referrerQuery.isError;

  // E-mail de confirmação: a tela de sucesso acompanha a entrega real —
  // enviando, enviado ou falhou — sem afirmar "enviado" antes da hora.
  const emailStatusQuery = useQuery({
    queryKey: ["registration-email-status", regId],
    queryFn: () => api.getRegistrationEmailStatus({ registrationId: regId }),
    enabled: phase === 4 && regId > 0 && emailQueued,
    refetchInterval: (query) => {
      const d = query.state.data;
      return !d || d.delivery === "pending" ? 8000 : false;
    },
  });
  const emailDelivery = !emailQueued
    ? "failed"
    : (emailStatusQuery.data?.delivery ?? "pending");

  const [error, setError] = useState("");
  const [cepNote, setCepNote] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftNote, setDraftNote] = useState("");

  // Rascunho: o que a pessoa já digitou fica guardado neste aparelho, para
  // ela não perder o cadastro se fechar a página no meio.
  useEffect(() => {
    const d = loadAppState<CadastroDraft | null>(DRAFT_KEY, null);
    if (d) {
      if (d.profile === "consultant" || d.profile === "consumer" || d.profile === "affiliate") setProfile(d.profile);
      if ((STORE_TYPES as readonly string[]).includes(d.storeType)) setStoreType(d.storeType as StoreType);
      setStoreName(d.storeName ?? "");
      // O kit escolhido também faz parte do rascunho: sem ele, o consultor
      // que voltava depois perdia a escolha e se cadastrava sem kit sem
      // perceber. (Se o kit tiver saído da vitrine, o envio avisa.)
      if (typeof d.kitId === "number") setKitId(d.kitId);
      setName(d.name ?? "");
      setEmail(d.email ?? "");
      setPhone(d.phone ?? "");
      setCpf(d.cpf ?? "");
      setBirthDate(d.birthDate ?? "");
      setCep(d.cep ?? "");
      setStreet(d.street ?? "");
      setNumber(d.number ?? "");
      setComplement(d.complement ?? "");
      setDistrict(d.district ?? "");
      setCity(d.city ?? "");
      setUf(d.uf ?? "");
      if (d.referralCode && !referralCode) setReferralCode(d.referralCode);
      if (d.name || d.email || d.phone) setDraftNote("Continuamos do rascunho salvo neste aparelho.");
    }
    setDraftLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draftLoaded || phase === 4) return;
    saveAppState(DRAFT_KEY, {
      profile, storeType, storeName, kitId, name, email, phone, cpf, birthDate,
      cep, street, number, complement, district, city, uf, referralCode,
    } satisfies CadastroDraft);
  }, [draftLoaded, phase, profile, storeType, storeName, kitId, name, email, phone, cpf, birthDate, cep, street, number, complement, district, city, uf, referralCode]);

  function clearDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // armazenamento indisponível
    }
    setProfile("consumer");
    setStoreType("glasses");
    setStoreName("");
    setKitId(null);
    setName("");
    setEmail("");
    setPassword("");
    setPasswordConfirm("");
    setPhone("");
    setCpf("");
    setBirthDate("");
    setCep("");
    setStreet("");
    setNumber("");
    setComplement("");
    setDistrict("");
    setCity("");
    setUf("");
    setReferralCode("");
    setAccepted(false);
    setPhase(1);
    setError("");
    setDraftNote("Rascunho apagado. O formulário começou do zero.");
  }

  const submit = useMutation({
    mutationFn: async () =>
      await api.submitRegistration({
        profile,
        name,
        email,
        phone,
        cpf,
        birthDate,
        sponsor: referrer ? referrer.name : "RCI — Rede de Consumo Inteligente",
        referralCode: referrer ? referralCode : "",
        cep,
        street,
        number,
        complement,
        district,
        city,
        state: uf,
        contractAccepted: accepted,
        storeType: profile === "consultant" ? storeType : "",
        storeName: profile === "consultant" ? storeName : "",
        kitId: profile === "consultant" ? kitId : null,
        password,
      }),
    onSuccess: (r) => {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // armazenamento indisponível
      }
      setMyLabel(r.networkLabel);
      setOwnCode(r.ownReferralCode);
      setRegId(r.id);
      setEmailQueued(r.emailQueued);
      setAccountCreated(r.accountCreated);
      setPhase(4);
    },
    onError: (e) =>
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível concluir o cadastro. Tente de novo.",
      ),
  });

  async function copyOwnCode() {
    try {
      await navigator.clipboard.writeText(ownCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Área de transferência indisponível: o código continua visível na
      // tela para a pessoa anotar.
    }
  }

  async function lookupCep(value: string) {
    const digits = digitsOnly(value);
    if (digits.length !== 8) return;
    setCepNote("Buscando endereço…");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data: unknown = await res.json();
      if (
        data &&
        typeof data === "object" &&
        !("erro" in data && (data as { erro?: unknown }).erro)
      ) {
        const d = data as Record<string, string>;
        setStreet(d["logradouro"] ?? "");
        setDistrict(d["bairro"] ?? "");
        setCity(d["localidade"] ?? "");
        setUf(d["uf"] ?? "");
        setCepNote("Endereço encontrado. Confira e complete o número.");
      } else {
        setCepNote("CEP não encontrado. Preencha o endereço manualmente.");
      }
    } catch {
      setCepNote("Não foi possível buscar o CEP. Preencha o endereço manualmente.");
    }
  }

  // Código de indicação digitado precisa existir (dono, afiliado, consultor
  // ou consumidor): sem esta trava, o cadastro seguia com o código errado e
  // a pessoa entrava fora da rede de quem a indicou, sem perceber.
  function referralCodeProblem(): string {
    const code = referralCode.trim();
    if (!code || referrer) return "";
    if (code.length < 4)
      return `O código de indicação “${code.toUpperCase()}” parece incompleto — os códigos da RCI têm o formato RCI-XXXXXX. Confira o código com quem te indicou ou apague o campo para concluir o cadastro sem indicação, direto na rede da RCI.`;
    if (codeChecking)
      return "Estamos conferindo o código de indicação… Aguarde um instante e toque de novo.";
    if (codeCheckFailed)
      return "Não foi possível conferir o código de indicação agora. Aguarde um instante e tente de novo — ou apague o código para concluir o cadastro sem indicação, direto na rede da RCI.";
    return `O código de indicação ${code.toUpperCase()} não foi encontrado — ele não é de nenhum dono, afiliado, consultor ou consumidor da RCI. Confira o código com quem te indicou ou apague o código para concluir o cadastro sem indicação, direto na rede da RCI.`;
  }

  function advanceFromStep1() {
    setError("");
    if (!name.trim()) return setError("Informe seu nome completo.");
    if (!isValidEmail(email))
      return setError("Informe um e-mail válido — é com ele que você entra na Minha conta e recebe códigos e cobranças.");
    if (password.length < 8)
      return setError("Crie uma senha com pelo menos 8 caracteres — é com ela, junto do seu e-mail, que você entra na Minha conta.");
    if (password !== passwordConfirm)
      return setError("A confirmação não bate com a senha. Digite a mesma senha nos dois campos.");
    if (digitsOnly(phone).length < 10)
      return setError("Informe seu telefone ou WhatsApp com DDD (pelo menos 10 números).");
    if (cpf.trim() && !isValidCpf(cpf))
      return setError("O CPF informado não confere. Confira os números ou deixe o campo vazio.");
    if (birthDate) {
      const [by = 0, bm = 0, bd = 0] = birthDate.split("-").map(Number);
      const birth = new Date(by, bm - 1, bd);
      const nowD = new Date();
      const today = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());
      const valid =
        by >= 1900 &&
        birth.getFullYear() === by &&
        birth.getMonth() === bm - 1 &&
        birth.getDate() === bd;
      if (!valid)
        return setError("A data de nascimento não confere. Confira o dia, o mês e o ano, ou deixe o campo vazio.");
      if (birth > today)
        return setError("A data de nascimento não pode ser no futuro. Confira o dia, o mês e o ano.");
    }
    const codeProblem = referralCodeProblem();
    if (codeProblem) return setError(codeProblem);
    setPhase(2);
    window.scrollTo({ top: 0 });
  }

  function advanceFromStep2() {
    setError("");
    if (digitsOnly(cep).length !== 8)
      return setError("Informe um CEP válido, com 8 números, para a gente buscar seu endereço.");
    if (!street.trim()) return setError("Informe a rua ou avenida do seu endereço.");
    if (!city.trim()) return setError("Informe a sua cidade.");
    if (!uf) return setError("Selecione o seu estado (UF).");
    setPhase(3);
    window.scrollTo({ top: 0 });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (phase === 1) return advanceFromStep1();
    if (phase === 2) return advanceFromStep2();
    setError("");
    if (!accepted)
      return setError("Leia o contrato e marque o aceite para concluir o cadastro.");
    const codeProblem = referralCodeProblem();
    if (codeProblem) return setError(codeProblem);
    // Guarda quem indicou neste instante: a tela de sucesso mostra o nome e
    // o papel dele junto do número da pessoa na rede dele.
    setRefSnapshot(
      referrer ? { name: referrer.name, roleLabel: referrer.roleLabel } : null,
    );
    submit.mutate();
  }

  function goBackStep() {
    setError("");
    setPhase((p) => (p === 3 ? 2 : 1));
    window.scrollTo({ top: 0 });
  }

  if (phase === 4) {
    const firstName = name.split(" ")[0] || "bem-vindo(a)";
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Stepper current={3} done />
        <div className="mt-6 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-6 py-8 shadow-sm">
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ok)] text-white">
              <Check size={28} aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold text-[var(--text)]">Cadastro recebido!</h1>
            <p className="mx-auto mt-3 max-w-md text-[var(--dim)]">
              Obrigado, {firstName}. Seu cadastro como{" "}
              <strong className="text-[var(--text)]">{PROFILE_LABELS[profile]}</strong>{" "}
              foi registrado e está aguardando a confirmação da equipe RCI no
              Escritório.
            </p>
            {myLabel && refSnapshot ? (
              <p className="mx-auto mt-2 max-w-md text-[var(--dim)]">
                Quem te indicou foi{" "}
                <strong className="text-[var(--text)]">{refSnapshot.name}</strong> (
                {refSnapshot.roleLabel} da RCI). Na rede dele, você é{" "}
                <strong className="text-[var(--text)]">{myLabel}</strong> — é
                assim que você aparece na árvore dele.
              </p>
            ) : (
              <p className="mx-auto mt-2 max-w-md text-[var(--dim)]">
                Você entrou <strong className="text-[var(--text)]">direto na rede da RCI</strong>,
                sem indicação e sem um responsável individual: o seu cadastro
                fica ligado à própria RCI.
              </p>
            )}
            {profile === "consultant" && (
              <p className="mx-auto mt-2 max-w-md text-[var(--dim)]">
                Como consultor, sua loja será de{" "}
                <strong className="text-[var(--text)]">
                  {storeType === "complete"
                    ? "loja completa"
                    : STORE_TYPE_LABELS[storeType].toLowerCase()}
                </strong>
                {chosenKit ? (
                  <>
                    , com o kit <strong className="text-[var(--text)]">{chosenKit.name}</strong>{" "}
                    pendente de confirmação
                  </>
                ) : (
                  " e o seu kit será combinado com a equipe da RCI"
                )}
                . Quando o kit for ativado, sua loja entra no ar na página de
                Consultores.
              </p>
            )}
          </div>

          {ownCode && (
            <div className="mt-6 rounded-[10px] bg-[var(--gold-soft)] px-4 py-4">
              <p className="text-sm font-bold text-[var(--text)]">
                Seu código de indicação:{" "}
                <span className="font-display text-lg font-extrabold">{ownCode}</span>
              </p>
              <p className="mt-1 text-sm text-[var(--dim)]">
                Ele já é seu, a partir de agora. Compartilhe este código com
                quem você quer convidar: quem se cadastrar com ele entra logo
                abaixo de você na árvore da RCI, com o número dele na sua rede.
                O código também aparece na sua área em Minha conta.
              </p>
              <button
                type="button"
                onClick={() => void copyOwnCode()}
                className="mt-3 inline-flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
              >
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? "Código copiado!" : "Copiar meu código"}
              </button>
            </div>
          )}

          <p
            role="status"
            className={`mt-6 border px-4 py-3 text-sm text-[var(--text)] ${emailDelivery === "sent" ? "border-[var(--ok)]" : emailDelivery === "failed" ? "border-[var(--danger)]" : "border-[var(--border)]"}`}
          >
            {emailDelivery === "sent" ? (
              <>O <strong>e-mail de confirmação</strong> do seu cadastro foi enviado para{" "}
              <strong>{email}</strong>, do e-mail oficial da RCI, com o seu
              código de indicação e os próximos passos.</>
            ) : emailDelivery === "failed" ? (
              <>O envio do <strong>e-mail de confirmação</strong> não se completou. Seu
              cadastro está registrado mesmo assim: anote o seu código de
              indicação acima e entre na Minha conta pelo passo 1 abaixo.</>
            ) : (
              <>Estamos enviando o <strong>e-mail de confirmação</strong> do seu cadastro
              para <strong>{email}</strong>, do e-mail oficial da RCI. Ele
              pode levar alguns instantes para chegar.</>
            )}
          </p>

          <div className="mt-6">
            <h3 className={lgTitleCls}>Seus próximos passos</h3>
            <ol className="mt-3 space-y-3">
              <li className="flex gap-3">
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-display text-sm font-extrabold text-[var(--accent-text)]">1</span>
                <p className="text-sm leading-relaxed text-[var(--dim)]">
                  {accountCreated ? (
                    <>
                      <strong className="text-[var(--text)]">Entre na Minha conta agora.</strong>{" "}
                      Sua senha já foi criada no cadastro: toque em “Entrar na
                      Minha conta” aqui embaixo e entre com o e-mail{" "}
                      <strong className="text-[var(--text)]">{email}</strong> e a
                      senha que você criou na etapa 1. Lá dentro abrem os cursos
                      e apostilas completos, suas cobranças e sua rede.
                    </>
                  ) : (
                    <>
                      <strong className="text-[var(--text)]">Faça o primeiro acesso à Minha conta.</strong>{" "}
                      Toque em “Entrar na Minha conta”, informe o e-mail{" "}
                      <strong className="text-[var(--text)]">{email}</strong> e use{" "}
                      <strong className="text-[var(--text)]">“Recuperar senha / primeiro acesso”</strong>:
                      o site envia um código para esse e-mail e, com ele, você
                      cria a sua senha.
                    </>
                  )}
                </p>
              </li>
              <li className="flex gap-3">
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-display text-sm font-extrabold text-[var(--accent-text)]">2</span>
                <p className="text-sm leading-relaxed text-[var(--dim)]">
                  {profile === "consultant" ? (
                    <>
                      <strong className="text-[var(--text)]">Acompanhe o seu kit e a sua loja.</strong>{" "}
                      Na Minha conta você vê a situação do seu kit e cuida da
                      sua loja. Assim que a equipe da RCI confirmar o kit, sua
                      loja entra no ar na página de Consultores e você recebe
                      as comissões das suas vendas e indicações na sua área da
                      rede.
                    </>
                  ) : profile === "affiliate" ? (
                    <>
                      <strong className="text-[var(--text)]">Comece a indicar e acompanhe sua rede.</strong>{" "}
                      Na Minha conta, a sua área da rede mostra o seu código,
                      quem se cadastrou por ele (com o número de cada um), a
                      sua árvore e as suas comissões de indicação e de vendas.
                    </>
                  ) : (
                    <>
                      <strong className="text-[var(--text)]">Compre e estude na sua conta.</strong>{" "}
                      Na Minha conta você acompanha seus pedidos e suas
                      cobranças e abre os cursos e apostilas liberados para
                      você — os cursos são gratuitos; só a emissão do diploma
                      é paga, pelo valor cadastrado pela RCI.
                    </>
                  )}
                </p>
              </li>
              <li className="flex gap-3">
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-display text-sm font-extrabold text-[var(--accent-text)]">3</span>
                <p className="text-sm leading-relaxed text-[var(--dim)]">
                  <strong className="text-[var(--text)]">Aguarde a confirmação da equipe.</strong>{" "}
                  A RCI confere os cadastros novos no Escritório. Se algum dado
                  precisar de correção, é pelo atendimento
                  {whatsapp ? " no WhatsApp aqui embaixo" : " da loja"}.
                </p>
              </li>
            </ol>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onGoAccount} className="bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-text)]">
              Entrar na Minha conta
            </button>
            <button type="button" onClick={onBack} className={outlineBtnCls}>
              Voltar à loja
            </button>
            {whatsapp && (
              <a
                href={whatsappLink(
                  whatsapp,
                  `Olá! Acabei de fazer meu cadastro no site da RCI como ${PROFILE_LABELS[profile]}. Meu nome é ${name}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className={outlineBtnCls}
              >
                Avisar no WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold)]">
        Rede de Consumo Inteligente
      </p>
      <h1 className="mt-1 font-display text-3xl font-extrabold text-[var(--text)]">
        Cadastro na RCI
      </h1>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Três etapas rápidas para entrar na rede: na etapa 1 você diz se alguém
        te indicou, escolhe o seu perfil — Consumidor, Afiliado ou Consultor —,
        preenche seus dados e cria a sua senha; na etapa 2, o endereço; na
        etapa 3, você confere tudo e aceita o contrato. Terminou, já entra na
        Minha conta com seu e-mail e sua senha.
      </p>
      <p className="mt-2 text-sm text-[var(--dim)]">
        Já é consultor, afiliado ou já tem cadastro?{" "}
        <button type="button" onClick={onGoAccount} className={linkCls}>
          Entre na Minha conta
        </button>{" "}
        para ver sua área, sua loja, seus cursos e suas cobranças.
      </p>
      <div className="mt-5">
        <Stepper current={phase} done={false} />
      </div>
      {draftNote && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[var(--dim)]" role="status">
          {draftNote}
          <button type="button" onClick={clearDraft} className={linkCls}>
            Começar do zero e apagar o rascunho
          </button>
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6" noValidate>
        {phase === 1 && (
          <div className="space-y-5">
            <div className="bg-[var(--accent-deep)] px-5 py-5 text-white">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--gold-strong)]">
                Quem te convidou
              </p>
              {codeChecking ? (
                <>
                  <p className="mt-1 font-display text-2xl font-extrabold">
                    Conferindo o código…
                  </p>
                  <p className="text-sm text-white/75">
                    Estamos vendo de quem é o código {codeTrim} para colocar
                    você na rede certa.
                  </p>
                </>
              ) : referrer ? (
                <>
                  <p className="mt-1 font-display text-2xl font-extrabold">
                    {referrer.name}{" "}
                    <span className="text-[var(--gold-strong)]">· {referrer.roleLabel} da RCI</span>
                  </p>
                  <p className="text-sm text-white/75">
                    Você entrou pelo link de indicação desta pessoa: seu cadastro
                    entra logo abaixo dela na árvore da RCI, com o seu número na
                    rede dela (por exemplo, Meu Afiliado 1, Meu Afiliado 2…).
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1 font-display text-2xl font-extrabold">
                    RCI <span className="text-[var(--gold-strong)]">· Rede de Consumo Inteligente</span>
                  </p>
                  <p className="text-sm text-white/75">
                    Sem código de indicação, você se cadastra direto na rede da
                    RCI, sem um responsável individual — o seu cadastro fica
                    ligado à própria RCI.
                  </p>
                </>
              )}
              <label className="mt-4 block text-sm font-semibold text-white">
                Código de indicação (se você recebeu um)
                <input
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  {...FIELDS.submitRegistration.referralCode}
                  placeholder="Ex.: RCI-ABC123"
                  className="mt-1 w-full border border-white/30 bg-white/10 px-3 py-2.5 text-white placeholder:text-white/40"
                  aria-label="Código de indicação"
                />
              </label>
              {!codeTrim && (
                <p className="mt-2 text-sm text-white/75" role="status">
                  Não recebeu código de ninguém? Deixe o campo vazio e conclua
                  o cadastro: você entra direto na rede da RCI, sem
                  responsável individual.
                </p>
              )}
              {codeTrim.length > 0 && codeTrim.length < 4 && (
                <p className="mt-2 text-sm text-[var(--gold-strong)]" role="status">
                  Continue digitando: os códigos de indicação da RCI têm o
                  formato RCI-XXXXXX. Assim que o código estiver completo, a
                  gente confere na hora de quem ele é.
                </p>
              )}
              {codeChecking && (
                <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--gold-strong)]" role="status">
                  <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
                  Conferindo o código {codeTrim}…
                </p>
              )}
              {referrer && !codeChecking && (
                <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-[var(--gold-strong)]" role="status">
                  <BadgeCheck size={17} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>
                    Código válido: quem te indicou é {referrer.name} ({referrer.roleLabel}{" "}
                    da RCI). Seu cadastro entra na rede dele, com o seu número.
                  </span>
                </p>
              )}
              {codeNotFound && (
                <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-[var(--gold-strong)]" role="alert">
                  <CircleAlert size={17} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>
                    O código {codeTrim} não foi encontrado — ele não é de
                    nenhum dono, afiliado, consultor ou consumidor da RCI.
                    Confira o código com quem te indicou. Se preferir, apague
                    o código: sem ele, você conclui o cadastro direto na rede
                    da RCI, sem responsável individual. Com o código errado o
                    cadastro não conclui — é o que garante que você não entre
                    fora da rede de quem te convidou.
                  </span>
                </p>
              )}
              {codeCheckFailed && (
                <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-[var(--gold-strong)]" role="alert">
                  <CircleAlert size={17} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>
                    Não foi possível conferir o código {codeTrim} agora.
                    Aguarde um instante e tente continuar de novo — ou apague
                    o código para concluir o cadastro sem indicação, direto na
                    rede da RCI.
                  </span>
                </p>
              )}
            </div>

            <fieldset className={bigCardCls}>
              <legend className="px-2 font-display text-base font-bold text-[var(--text)]">
                Seu perfil na rede — escolha um
              </legend>
              <p className="text-sm text-[var(--dim)]">
                Os três perfis fazem parte da mesma rede e o cadastro é
                gratuito nos três. A diferença é o que você quer fazer na RCI:
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3" role="radiogroup" aria-label="Seu perfil na rede">
                {PROFILE_CARDS.map((card) => {
                  const Icon = card.icon;
                  const selected = profile === card.value;
                  return (
                    <label
                      key={card.value}
                      className={`block cursor-pointer rounded-[10px] border-2 px-4 py-4 ${selected ? "border-[var(--gold-strong)] bg-[var(--gold-soft)]" : "border-[var(--border)] bg-[var(--surface)]"}`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="profile"
                          value={card.value}
                          checked={selected}
                          onChange={() => setProfile(card.value)}
                          className="h-4 w-4 shrink-0"
                        />
                        <Icon size={19} aria-hidden="true" className="text-[var(--gold)]" />
                        <span className="font-bold text-[var(--text)]">{card.title}</span>
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-[var(--text)]">
                        {card.tagline}
                      </span>
                      <span className="mt-2 block space-y-1.5">
                        {card.points.map((point) => (
                          <span key={point} className="flex items-start gap-1.5 text-sm leading-snug text-[var(--dim)]">
                            <Check size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ok)]" />
                            <span>{point}</span>
                          </span>
                        ))}
                      </span>
                      <span className="mt-2 block border-t border-[var(--border)] pt-2 text-[13px] leading-snug text-[var(--dim)]">
                        {card.note}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-[var(--dim)]" role="status">
                Você escolheu:{" "}
                <strong className="text-[var(--text)]">{PROFILE_LABELS[profile]}</strong>
                {profile === "consumer" &&
                  " — para comprar na loja e estudar, com tudo acompanhado na Minha conta."}
                {profile === "affiliate" &&
                  " — para indicar pessoas e negócios e ganhar as comissões das suas indicações e vendas, sem kit e sem loja."}
                {profile === "consultant" &&
                  " — agora, logo abaixo, escolha o tipo da sua loja e, se quiser, o kit."}
              </p>
            </fieldset>

            {profile === "consultant" && (
              <fieldset className={bigCardCls}>
                <legend className="px-2 font-display text-base font-bold text-[var(--text)]">
                  Sua loja de consultor
                </legend>
                <p className="text-sm text-[var(--dim)]">
                  O consultor compra um kit e ganha a própria loja aqui no
                  site. Escolha agora o tipo da sua loja
                  {kits.length > 0 ? " e o kit que você quer comprar" : ""} — a
                  equipe da RCI confirma a compra, ativa o seu kit e a sua
                  loja entra no ar na página de Consultores.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className={labelCls}>
                    Tipo da sua loja
                    <select
                      value={storeType}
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
                  <label className={labelCls}>
                    Nome da sua loja
                    <input
                      {...FIELDS.submitRegistration.storeName}
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Ex.: Ótica da Maria"
                      className={inputCls}
                    />
                  </label>
                  {kits.length > 0 && (
                    <label className={`${labelCls} sm:col-span-2`}>
                      Kit que você quer comprar
                      <select
                        value={kitId ?? ""}
                        onChange={(e) => {
                          const id = e.target.value ? Number(e.target.value) : null;
                          setKitId(id);
                          const kit = kits.find((k) => k.id === id);
                          if (kit) setStoreType(kit.storeType as StoreType);
                        }}
                        className={inputCls}
                        aria-label="Kit que você quer comprar"
                      >
                        <option value="">Decidir com a equipe da RCI depois</option>
                        {kits.map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.name} — loja de {STORE_TYPE_LABELS[k.storeType as StoreType] ?? k.storeType}
                            {k.priceCents > 0 ? ` — ${brl.format(k.priceCents / 100)}` : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                {chosenKit && (
                  <p className="mt-2 text-sm text-[var(--dim)]" role="status">
                    Kit escolhido: <strong className="text-[var(--text)]">{chosenKit.name}</strong>.
                    Ele entra como “kit pendente” no seu cadastro e a RCI
                    combina a compra com você.
                  </p>
                )}
              </fieldset>
            )}

            <fieldset className={bigCardCls}>
              <legend className="px-2 font-display text-base font-bold text-[var(--text)]">
                Seus dados
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={`${labelCls} sm:col-span-2`}>
                  Nome completo
                  <input {...FIELDS.submitRegistration.name} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={inputCls} />
                </label>
                <label className={labelCls}>
                  E-mail
                  <input {...FIELDS.submitRegistration.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputCls} />
                </label>
                <label className={labelCls}>
                  Telefone ou WhatsApp
                  <input {...FIELDS.submitRegistration.phone} type="tel" value={phone} onChange={(e) => setPhone(formatPhoneInput(e.target.value))} autoComplete="tel" placeholder="(00) 00000-0000" className={inputCls} />
                </label>
                <label className={labelCls}>
                  CPF
                  <input {...FIELDS.submitRegistration.cpf} value={cpf} onChange={(e) => setCpf(formatCpfInput(e.target.value))} inputMode="numeric" placeholder="000.000.000-00" className={inputCls} />
                </label>
                <label className={labelCls}>
                  Data de nascimento
                  <input {...FIELDS.submitRegistration.birthDate} type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className={inputCls} />
                </label>
                <label className={labelCls}>
                  Crie sua senha (mínimo 8 caracteres)
                  <input {...FIELDS.submitRegistration.password} type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={inputCls} />
                </label>
                <label className={labelCls}>
                  Repita a senha
                  <input type={showPassword ? "text" : "password"} value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} autoComplete="new-password" aria-label="Repita a senha" className={inputCls} />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword} className={linkCls}>
                  {showPassword ? "Ocultar senha" : "Mostrar senha"}
                </button>
                <p className="text-sm text-[var(--dim)]">
                  É com o seu e-mail e esta senha que você entra na Minha conta
                  assim que o cadastro terminar. Guarde a senha: se esquecer, a
                  recuperação é por código no seu e-mail.
                </p>
              </div>
            </fieldset>
          </div>
        )}

        {phase === 2 && (
          <fieldset className={bigCardCls}>
            <legend className="px-2 font-display text-base font-bold text-[var(--text)]">
              Seu endereço
            </legend>
            <p className="text-sm text-[var(--dim)]">
              Digite o CEP que a gente busca a rua, o bairro e a cidade para você.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className={labelCls}>
                CEP
                <input
                  {...FIELDS.submitRegistration.cep}
                  value={cep}
                  onChange={(e) => setCep(formatCepInput(e.target.value))}
                  onBlur={(e) => void lookupCep(e.target.value)}
                  autoComplete="postal-code"
                  inputMode="numeric"
                  placeholder="00000-000"
                  className={inputCls}
                />
              </label>
              <label className={`${labelCls} sm:col-span-2`}>
                Rua ou avenida
                <input {...FIELDS.submitRegistration.street} value={street} onChange={(e) => setStreet(e.target.value)} autoComplete="street-address" className={inputCls} />
              </label>
              <label className={labelCls}>
                Número
                <input {...FIELDS.submitRegistration.number} value={number} onChange={(e) => setNumber(e.target.value)} className={inputCls} />
              </label>
              <label className={labelCls}>
                Complemento
                <input {...FIELDS.submitRegistration.complement} value={complement} onChange={(e) => setComplement(e.target.value)} className={inputCls} />
              </label>
              <label className={labelCls}>
                Bairro
                <input {...FIELDS.submitRegistration.district} value={district} onChange={(e) => setDistrict(e.target.value)} className={inputCls} />
              </label>
              <label className={labelCls}>
                Cidade
                <input {...FIELDS.submitRegistration.city} value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} />
              </label>
              <label className={labelCls}>
                Estado (UF)
                <select value={uf} onChange={(e) => setUf(e.target.value)} className={inputCls} aria-label="Estado (UF)">
                  <option value="">Selecione</option>
                  {UFS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            {cepNote && <p className="mt-2 text-sm text-[var(--dim)]" role="status">{cepNote}</p>}
          </fieldset>
        )}

        {phase === 3 && (
          <div className={bigCardCls}>
            <h3 className="font-display text-base font-bold text-[var(--text)]">
              Confira tudo e aceite o contrato
            </h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Cadastro de {name || "—"} como{" "}
              <strong className="text-[var(--text)]">{PROFILE_LABELS[profile]}</strong>,
              {referrer
                ? ` na rede de ${referrer.name} (${referrer.roleLabel}), pelo código de indicação ${codeTrim}.`
                : " direto na rede da RCI, sem indicação e sem responsável individual."}{" "}
              Você também recebe um código de indicação próprio para montar a
              sua árvore.
              {profile === "affiliate" && (
                <>
                  {" "}Como Afiliado, você indica pessoas e negócios com o seu
                  código e ganha as comissões de indicação direta e de vendas
                  definidas pela RCI — sem comprar kit e sem loja própria.
                </>
              )}
              {profile === "consultant" && (
                <>
                  {" "}Como consultor, sua loja será de{" "}
                  {storeType === "complete"
                    ? "loja completa"
                    : STORE_TYPE_LABELS[storeType].toLowerCase()}
                  {storeName ? ` (“${storeName}”)` : ""}
                  {chosenKit
                    ? `, com o kit ${chosenKit.name} pendente de confirmação da compra pela equipe da RCI.`
                    : " e o kit será combinado com a equipe da RCI."}
                </>
              )}
            </p>
            <div className="mt-4 rounded-[10px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--text)]">
              <p className="font-display font-bold">Confira seus dados antes de finalizar</p>
              <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                <div><dt className="inline font-semibold">Nome: </dt><dd className="inline">{name || "—"}</dd></div>
                <div><dt className="inline font-semibold">Perfil: </dt><dd className="inline">{PROFILE_LABELS[profile]}</dd></div>
                <div><dt className="inline font-semibold">E-mail: </dt><dd className="inline">{email || "—"}</dd></div>
                <div><dt className="inline font-semibold">Telefone: </dt><dd className="inline">{phone || "—"}</dd></div>
                <div><dt className="inline font-semibold">CPF: </dt><dd className="inline">{cpf || "—"}</dd></div>
                <div>
                  <dt className="inline font-semibold">Indicação: </dt>
                  <dd className="inline">
                    {referrer
                      ? `${referrer.name} (${referrer.roleLabel}) · código ${codeTrim}`
                      : "Direto na rede RCI (sem indicação)"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="inline font-semibold">Endereço: </dt>
                  <dd className="inline">
                    {[street, number, complement, district, city && uf ? `${city}/${uf}` : city, cep].filter(Boolean).join(", ") || "—"}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-[var(--dim)]">
                Algo errado? Use o botão Voltar e corrija — depois de finalizar, a correção é pelo atendimento.
              </p>
            </div>
            <button type="button" onClick={() => setShowContract((v) => !v)} aria-expanded={showContract} className="mt-4 border border-[var(--border)] px-5 py-2.5 font-semibold text-[var(--text)]">
              {showContract ? "Fechar contrato" : "Ler contrato"}
            </button>
            {showContract && (
              <div className="mt-3 max-h-64 overflow-y-auto rounded-[10px] bg-[var(--surface-alt)] px-4 py-4 text-sm text-[var(--text)]">
                <p className="font-bold">Contrato de participação — RCI, Rede de Consumo Inteligente</p>
                <p className="mt-2">
                  Ao se cadastrar, você passa a fazer parte da Rede de Consumo
                  Inteligente no perfil escolhido (Consumidor Inteligente,
                  Afiliado ou Consultor)
                  {referrer
                    ? `, vinculado a quem te indicou, ${referrer.name}, indicado nesta página.`
                    : ", direto na rede da RCI, sem um indicador individual."}{" "}
                  O cadastro é gratuito e pode ser cancelado a qualquer
                  momento, a seu pedido.
                </p>
                <p className="mt-2">
                  O Consumidor Inteligente compra os produtos da loja RCI com as
                  condições anunciadas no site e usa os cursos e apostilas
                  liberados para ele, sem receber comissões da rede. O Afiliado
                  indica pessoas e negócios e recebe as comissões de indicação
                  direta e de vendas previstas no plano de compensação vigente
                  da RCI, sempre calculadas sobre vendas reais de produtos; o
                  Afiliado não compra kit nem mantém loja própria. O Consultor
                  pode revender os produtos e indicar novos participantes,
                  recebendo as comissões pelas mesmas regras; ao comprar um kit
                  da RCI e tê-lo ativado pela equipe, o Consultor ganha uma loja
                  própria dentro do site, no tipo escolhido (óculos,
                  suplementos, diversos ou completa), que exibe os produtos
                  publicados da RCI daquele tipo.
                </p>
                <p className="mt-2">
                  Seus dados são usados somente para processar este cadastro, seus
                  pedidos e sua participação na rede. Você pode pedir a correção ou
                  a exclusão dos seus dados a qualquer momento pelo atendimento da
                  RCI.
                </p>
              </div>
            )}
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-[10px] bg-[var(--gold-soft)] px-4 py-3 text-sm font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0"
              />
              <span>Li e aceito o contrato de participação da RCI.</span>
            </label>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-[10px] border border-[var(--danger)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--danger)]">
            {error}
          </p>
        )}

        {/* Barra de ação da etapa: no celular fica fixa logo acima da barra
            do aplicativo, sempre ao alcance do polegar; no computador,
            segue o fluxo normal do formulário. */}
        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 mt-6 flex items-center gap-2 border-t border-[var(--border)] bg-[var(--bg)]/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
          {phase > 1 && (
            <button
              type="button"
              onClick={goBackStep}
              className="flex items-center gap-1 border border-[var(--border)] bg-[var(--surface)] px-5 py-3 font-semibold text-[var(--text)]"
            >
              <ArrowLeft size={18} aria-hidden="true" /> Voltar
            </button>
          )}
          {phase < 3 ? (
            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-2 bg-[var(--accent)] px-5 py-3 font-display text-base font-bold text-[var(--accent-text)] shadow-sm"
            >
              Continuar <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submit.isPending}
              className="flex-1 bg-[var(--accent)] px-5 py-3 font-display text-base font-bold text-[var(--accent-text)] shadow-sm disabled:opacity-60"
            >
              {submit.isPending ? "Enviando…" : "Finalizar cadastro"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Stepper({ current, done }: { current: number; done: boolean }) {
  const pct = done ? 100 : Math.round((current / STEPS.length) * 100);
  const currentLabel = STEPS[current - 1]?.label ?? "";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs font-bold text-[var(--dim)]">
        <span aria-live="polite">
          {done
            ? "Cadastro concluído — as 3 etapas foram preenchidas"
            : `Etapa ${current} de 3: ${currentLabel}`}
        </span>
        <span>{pct}%</span>
      </div>
      <div
        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--border)]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progresso do cadastro"
      >
        <div
          className="h-full rounded-full bg-[var(--gold-strong)] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ol className="mt-2 grid grid-cols-3 gap-2" aria-label="Etapas do cadastro">
        {STEPS.map((s) => {
          const isDone = done || s.n < current;
          const isCurrent = !done && s.n === current;
          return (
            <li key={s.n}>
              <span
                aria-hidden="true"
                className={`block h-1.5 w-full ${isDone ? "bg-[var(--ok)]" : isCurrent ? "bg-[var(--gold-strong)]" : "bg-[var(--border)]"}`}
              />
              <span
                aria-current={isCurrent ? "step" : undefined}
                className={`mt-1.5 flex items-center gap-1.5 text-xs sm:text-sm ${isCurrent || isDone ? "font-extrabold text-[var(--text)]" : "font-semibold text-[var(--dim)]"}`}
              >
                {isDone ? <Check size={15} aria-hidden="true" /> : <span className="font-display">{s.n}.</span>}
                {s.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
