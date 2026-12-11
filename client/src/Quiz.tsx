import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, Plus, RotateCcw, Sparkles } from "lucide-react";
import { api, type ApiResponse } from "./api";
import { brl, iconTitleCls } from "./lib";

/**
 * Quiz recomendador da Loja: 5 perguntas rápidas sobre o objetivo da
 * pessoa. As respostas viram pesos por categoria e filtros (faixa de
 * preço pretendida e estoque) aplicados SOMENTE sobre os produtos reais
 * já publicados na loja — nome, preço e estoque são os da vitrine, sem
 * nada inventado. Quando um filtro não encontra nada, o quiz avisa e
 * mostra as opções mais próximas do objetivo, em vez de esconder tudo.
 */

export type QuizProduct = ApiResponse<
  typeof api,
  "listPublicProducts"
>["products"][number];

const GLASSES = ["Grau", "Sol", "Infantil", "Descanso"];

function QuizPhoto({
  productId,
  name,
}: {
  productId: number;
  name: string;
}) {
  const photo = useQuery({
    queryKey: ["product-photo", productId],
    queryFn: () => api.getProductPhoto({ productId }),
  });
  if (!photo.data?.url) return null;
  return (
    <img
      src={photo.data.url}
      alt={name}
      className="aspect-[4/3] w-full object-cover"
      loading="lazy"
    />
  );
}

type Option = { id: string; label: string; hint?: string };
type Question = {
  id: "objetivo" | "paraQuem" | "tipo" | "orcamento" | "urgencia";
  title: string;
  options: Option[];
};

const QUESTIONS: Question[] = [
  {
    id: "objetivo",
    title: "Qual é o seu principal objetivo?",
    options: [
      { id: "visao", label: "Cuidar da visão", hint: "Óculos de grau, sol, descanso ou infantil" },
      { id: "natural", label: "Saúde e bem-estar", hint: "Suplementos e produtos naturais" },
      { id: "variedade", label: "Um pouco de tudo", hint: "Itens diversos para o dia a dia" },
      { id: "presente", label: "Comprar um presente", hint: "Uma lembrança para alguém" },
    ],
  },
  {
    id: "paraQuem",
    title: "Para quem é a compra?",
    options: [
      { id: "mim", label: "Para mim" },
      { id: "crianca", label: "Para uma criança", hint: "Prioriza os óculos infantis" },
      { id: "familia", label: "Para a família" },
      { id: "presente", label: "Para presentear alguém" },
    ],
  },
  {
    id: "tipo",
    title: "O que você quer ver primeiro?",
    options: [
      { id: "grau", label: "Óculos de grau" },
      { id: "sol", label: "Óculos de sol" },
      { id: "descanso", label: "Óculos de descanso" },
      { id: "suplemento", label: "Suplementos naturais" },
      { id: "diversos", label: "Itens diversos" },
      { id: "qualquer", label: "Tanto faz, mostre de tudo" },
    ],
  },
  {
    id: "orcamento",
    title: "Até quanto pretende investir?",
    options: [
      { id: "ate100", label: "Até R$ 100" },
      { id: "100a300", label: "De R$ 100 a R$ 300" },
      { id: "acima300", label: "Acima de R$ 300" },
      { id: "qualquer", label: "Sem faixa definida" },
    ],
  },
  {
    id: "urgencia",
    title: "Precisa para agora?",
    options: [
      { id: "estoque", label: "Sim — só o que já está em estoque" },
      { id: "encomenda", label: "Pode ser sob encomenda também" },
    ],
  },
];

type Answers = Partial<Record<Question["id"], string>>;

function scoreProduct(p: QuizProduct, a: Answers): number {
  let s = 0;
  const isGlasses = GLASSES.includes(p.category);
  if (a.objetivo === "visao" && isGlasses) s += 3;
  if (a.objetivo === "natural" && p.category === "Natural") s += 3;
  if (a.objetivo === "variedade") s += p.category === "Diversos" ? 2 : 1;
  if (a.objetivo === "presente") {
    if (p.category === "Sol") s += 2;
    if (p.category === "Diversos") s += 2;
  }
  if (a.paraQuem === "crianca" && p.category === "Infantil") s += 5;
  if (a.paraQuem === "familia") s += 1;
  if (a.paraQuem === "presente") {
    if (p.category === "Diversos") s += 1;
    if (p.category === "Sol") s += 1;
  }
  if (a.tipo === "grau" && p.category === "Grau") s += 4;
  if (a.tipo === "sol" && p.category === "Sol") s += 4;
  if (a.tipo === "descanso" && p.category === "Descanso") s += 4;
  if (a.tipo === "suplemento" && p.category === "Natural") s += 4;
  if (a.tipo === "diversos" && p.category === "Diversos") s += 4;
  if (a.tipo === "qualquer") s += 1;
  if (p.stock > 0) s += 1;
  return s;
}

function inBudget(p: QuizProduct, orcamento: string | undefined): boolean {
  if (orcamento === "ate100") return p.priceCents <= 10000;
  if (orcamento === "100a300") return p.priceCents > 10000 && p.priceCents <= 30000;
  if (orcamento === "acima300") return p.priceCents > 30000;
  return true;
}

export function QuizRecomendador({
  products,
  onAdd,
  onOpenDetail,
}: {
  products: QuizProduct[];
  onAdd: (product: QuizProduct) => void;
  onOpenDetail: (product: QuizProduct) => void;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const done = step >= QUESTIONS.length;

  const result = useMemo(() => {
    if (!done) return null;
    let pool = [...products];
    const notes: string[] = [];
    if (answers.urgencia === "estoque") {
      const inStock = pool.filter((p) => p.stock > 0);
      if (inStock.length > 0) {
        pool = inStock;
      } else {
        notes.push(
          "Você pediu só produtos em estoque, mas hoje está tudo sob encomenda — mostramos as opções do seu objetivo mesmo assim.",
        );
      }
    }
    if (answers.orcamento && answers.orcamento !== "qualquer") {
      const band = pool.filter((p) => inBudget(p, answers.orcamento));
      if (band.length > 0) {
        pool = band;
      } else {
        notes.push(
          "Não há produtos publicados na faixa de preço que você escolheu, então mostramos as opções mais próximas do seu objetivo, com os preços reais da loja.",
        );
      }
    }
    const ranked = pool
      .map((p) => ({ p, s: scoreProduct(p, answers) }))
      .sort(
        (x, y) =>
          y.s - x.s ||
          y.p.stock - x.p.stock ||
          x.p.name.localeCompare(y.p.name, "pt-BR"),
      );
    return { items: ranked.slice(0, 6).map((r) => r.p), notes };
  }, [done, products, answers]);

  function choose(questionId: Question["id"], optionId: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    setStep((s) => s + 1);
  }

  function restart() {
    setAnswers({});
    setStep(0);
  }

  if (products.length === 0) {
    return (
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
        O quiz recomenda somente produtos reais publicados na loja. Assim que
        o primeiro produto for publicado no Escritório, ele passa a
        recomendar a partir das suas respostas.
      </p>
    );
  }

  const question = QUESTIONS[step];

  return (
    <div className="mt-5 border border-[var(--border)] bg-[var(--surface)] px-5 py-5">
      {!done && question && (
        <div>
          <p className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wide text-[var(--gold)]">
            <span>
              Pergunta {step + 1} de {QUESTIONS.length}
            </span>
            <span aria-hidden="true">
              {"●".repeat(step + 1)}
              {"○".repeat(QUESTIONS.length - step - 1)}
            </span>
          </p>
          <h3 className="mt-2 font-display text-xl font-extrabold text-[var(--text)]">
            {question.title}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label={question.title}>
            {question.options.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => choose(question.id, o.id)}
                aria-pressed={answers[question.id] === o.id}
                className="border-2 border-[var(--border)] px-4 py-3 text-left hover:border-[var(--accent)]"
              >
                <span className="block font-display font-bold text-[var(--text)]">{o.label}</span>
                {o.hint && <span className="mt-0.5 block text-sm text-[var(--dim)]">{o.hint}</span>}
              </button>
            ))}
          </div>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="mt-4 flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-[var(--text)]"
            >
              <ArrowLeft size={15} aria-hidden="true" /> Voltar à pergunta anterior
            </button>
          )}
        </div>
      )}

      {done && result && (
        <div>
          <h3 className={iconTitleCls}>
            <Sparkles size={20} aria-hidden="true" className="text-[var(--gold)]" />
            Produtos da loja que combinam com você
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">
            Escolhidos das suas respostas entre os produtos reais publicados
            na loja, com os preços e o estoque da vitrine.
          </p>
          {result.notes.map((n) => (
            <p key={n} className="mt-2 border border-[var(--border)] bg-[var(--gold-soft)] px-3 py-2 text-sm text-[var(--text)]">
              {n}
            </p>
          ))}
          {result.items.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--dim)]">
              Nenhum produto publicado combina com as respostas agora. Veja o
              catálogo completo logo abaixo — ele mostra tudo o que a loja tem.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {result.items.map((p) => (
                <article key={p.id} className="flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
                  {p.hasPhoto && <QuizPhoto productId={p.id} name={p.name} />}
                  <div className="flex flex-1 flex-col px-3 py-3">
                    <p>
                      <span className="inline-block bg-[var(--gold-soft)] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--gold)]">
                        {p.category === "Natural" ? "Suplemento natural" : p.category}
                      </span>
                    </p>
                    <h4 className="mt-1.5 font-display text-base font-bold leading-snug text-[var(--text)]">
                      {p.name}
                    </h4>
                    <p className="mt-auto pt-2 font-display text-lg font-extrabold text-[var(--text)]">
                      {brl.format(p.priceCents / 100)}
                      {p.points > 0 && (
                        <span className="ml-2 align-middle text-sm font-extrabold text-[var(--gold)]">
                          • {p.points.toLocaleString("pt-BR")} {p.points === 1 ? "ponto" : "pontos"}
                        </span>
                      )}
                    </p>
                    <p className="text-xs font-semibold text-[var(--dim)]">
                      {p.stock > 0 ? `${p.stock} em estoque` : "Esgotado"}
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onAdd(p)}
                        disabled={p.stock <= 0}
                        aria-label={p.stock <= 0 ? `${p.name} está esgotado` : `Adicionar ${p.name} ao carrinho`}
                        className="flex flex-1 items-center justify-center gap-1.5 bg-[var(--accent)] px-3 py-2.5 font-display text-sm font-bold text-[var(--on-accent)] disabled:bg-[var(--surface-alt)] disabled:text-[var(--dim)]"
                      >
                        {p.stock <= 0 ? "Esgotado" : <><Plus size={16} aria-hidden="true" /> Adicionar</>}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(p)}
                        aria-label={`Ver detalhes de ${p.name}`}
                        className="flex items-center justify-center gap-1.5 border border-[var(--border)] px-3 py-2.5 font-display text-sm font-bold text-[var(--text)]"
                      >
                        <Eye size={16} aria-hidden="true" /> Detalhes
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={restart}
              className="flex items-center gap-1.5 border border-[var(--border)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
            >
              <RotateCcw size={15} aria-hidden="true" /> Refazer o quiz
            </button>
            <a
              href="#catalogo"
              className="flex items-center px-4 py-2.5 font-display text-sm font-bold text-[var(--accent)] underline"
            >
              Ver o catálogo completo
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
