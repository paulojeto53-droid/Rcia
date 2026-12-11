import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { matchesSearchWords, searchWords } from "./lib";

/* Árvore visual da rede, usada na Minha conta e no Escritório.
 * Recebe a lista plana de pessoas REAIS (vindas do servidor, dos cadastros
 * gravados) com a chave do pai de cada uma, o papel (Dono, Afiliado,
 * Consultor ou Consumidor) e o número gravado no cadastro (Meu Afiliado N,
 * Meu Consultor N, Meu Consumidor N). Nada é inventado aqui: sem pessoas,
 * mostra o estado vazio; a busca filtra só o que já está na lista. */

export type TreePerson = {
  key: string;
  parentKey: string | null;
  name: string;
  roleLabel: string;
  /** Número na rede de quem indicou (ex.: "Meu Afiliado 2"). Pode vir vazio. */
  label: string;
  status: string;
  /** Código de indicação — só o Escritório recebe; na Minha conta não vem. */
  referralCode?: string;
};

const ROLE_ORDER = ["Dono", "Consultor", "Afiliado", "Consumidor"] as const;

const ROLE_PLURAL: Record<string, string> = {
  Dono: "Donos",
  Consultor: "Consultores",
  Afiliado: "Afiliados",
  Consumidor: "Consumidores",
};

function roleBadge(roleLabel: string): string {
  switch (roleLabel) {
    case "Dono":
      return "bg-[var(--accent-deep)] text-white";
    case "Consultor":
      return "bg-[var(--accent)] text-[var(--accent-text)]";
    case "Afiliado":
      return "bg-[var(--gold-strong)] text-[#231a00]";
    default:
      return "bg-[var(--surface-alt)] text-[var(--text)]";
  }
}

function statusCls(status: string): string {
  if (status === "Aprovado" || status === "Ativo")
    return "font-bold text-[var(--ok)]";
  if (status === "Recusado") return "font-bold text-[var(--danger)]";
  return "font-bold text-[var(--gold)]";
}

/* Um nó nunca renderiza um buraco sem nome: se a linha vier sem nome
 * (dono cadastrado só pelo e-mail, antes de definir o nome de exibição),
 * ela se identifica pelo código de indicação dela, que é dado real
 * gravado — nunca um nome inventado. */
function nodeDisplayName(person: TreePerson): string {
  if (person.name.trim() !== "") return person.name;
  return person.referralCode
    ? `Código ${person.referralCode}`
    : "Nome não informado";
}

function PersonLine({
  person,
  kidsCount,
  collapsed,
  onToggle,
}: {
  person: TreePerson;
  kidsCount: number;
  collapsed: boolean;
  onToggle: (() => void) | null;
}) {
  const displayName = nodeDisplayName(person);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border border-[var(--border)] bg-[var(--surface)] px-3 py-2 shadow-sm">
      {onToggle ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={
            collapsed
              ? `Mostrar quem está abaixo de ${displayName}`
              : `Esconder quem está abaixo de ${displayName}`
          }
          className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--border)] text-[var(--text)]"
        >
          {collapsed ? (
            <ChevronRight size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </button>
      ) : (
        <span aria-hidden="true" className="w-8 shrink-0" />
      )}
      <span
        className={`px-2 py-0.5 text-xs font-extrabold ${roleBadge(person.roleLabel)}`}
      >
        {person.roleLabel}
      </span>
      <span className="font-semibold text-[var(--text)]">{displayName}</span>
      {person.label && person.roleLabel !== "Dono" && (
        <span className="text-sm font-bold text-[var(--gold)]">
          {person.label}
        </span>
      )}
      {person.referralCode && (
        <span className="text-xs text-[var(--dim)]">
          código {person.referralCode}
        </span>
      )}
      {person.status !== "Ativo" && (
        <span className={`text-xs ${statusCls(person.status)}`}>
          {person.status}
        </span>
      )}
      {kidsCount > 0 && (
        <span className="text-xs text-[var(--dim)]">
          · {kidsCount} direto(s) abaixo
        </span>
      )}
    </div>
  );
}

function TreeBranch({
  person,
  childrenOf,
  collapsedKeys,
  onToggle,
}: {
  person: TreePerson;
  childrenOf: Map<string, TreePerson[]>;
  collapsedKeys: Set<string>;
  onToggle: (key: string) => void;
}) {
  const kids = childrenOf.get(person.key) ?? [];
  const collapsed = collapsedKeys.has(person.key);
  return (
    <li>
      <PersonLine
        person={person}
        kidsCount={kids.length}
        collapsed={collapsed}
        onToggle={kids.length > 0 ? () => onToggle(person.key) : null}
      />
      {kids.length > 0 && !collapsed && (
        <ul className="ml-4 mt-1.5 space-y-1.5 border-l-2 border-[var(--border)] pl-3">
          {kids.map((k) => (
            <TreeBranch
              key={k.key}
              person={k}
              childrenOf={childrenOf}
              collapsedKeys={collapsedKeys}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

const chipCls =
  "border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--text)]";

export function NetworkTree({
  people,
  emptyText,
}: {
  people: TreePerson[];
  emptyText: string;
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(new Set());

  const { childrenOf, roots, byKey, counts } = useMemo(() => {
    const map = new Map<string, TreePerson[]>();
    const rootList: TreePerson[] = [];
    const keyMap = new Map<string, TreePerson>();
    const keys = new Set(people.map((p) => p.key));
    for (const p of people) keyMap.set(p.key, p);
    for (const p of people) {
      if (p.parentKey && keys.has(p.parentKey)) {
        const list = map.get(p.parentKey) ?? [];
        list.push(p);
        map.set(p.parentKey, list);
      } else {
        rootList.push(p);
      }
    }
    const tally = new Map<string, number>();
    for (const p of people)
      tally.set(p.roleLabel, (tally.get(p.roleLabel) ?? 0) + 1);
    return { childrenOf: map, roots: rootList, byKey: keyMap, counts: tally };
  }, [people]);

  if (people.length === 0) {
    return <p className="mt-2 text-sm text-[var(--dim)]">{emptyText}</p>;
  }

  // Busca com a normalização ÚNICA do site (lib.ts): sem acentos e sem
  // maiúsculas dos dois lados, por todas as palavras — "jose" acha
  // "José" e "consultor 2" acha "Meu Consultor 2".
  const words = searchWords(search);
  const filtering = words.length > 0 || roleFilter !== "";
  const matches = filtering
    ? people.filter((p) => {
        if (roleFilter && p.roleLabel !== roleFilter) return false;
        return matchesSearchWords(
          `${p.name} ${p.label} ${p.roleLabel} ${p.referralCode ?? ""}`,
          words,
        );
      })
    : [];

  function toggle(key: string) {
    setCollapsedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function collapseAll() {
    setCollapsedKeys(
      new Set(people.filter((p) => (childrenOf.get(p.key) ?? []).length > 0).map((p) => p.key)),
    );
  }

  return (
    <div>
      {/* Resumo real por papel: contagem das pessoas que estão na lista. */}
      <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Pessoas por papel na árvore">
        <span className="border border-[var(--border)] bg-[var(--gold-soft)] px-2.5 py-1 text-xs font-bold text-[var(--text)]">
          {people.length} pessoa(s) na árvore
        </span>
        {ROLE_ORDER.filter((r) => (counts.get(r) ?? 0) > 0).map((r) => (
          <span
            key={r}
            className="border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--dim)]"
          >
            {counts.get(r)}{" "}
            {(counts.get(r) ?? 0) > 1 ? (ROLE_PLURAL[r] ?? r) : r}
          </span>
        ))}
      </div>

      {/* Busca por nome (também acha pelo número e pelo código, sem
          precisar de acento) e filtro por papel. Com busca ou filtro, a
          árvore vira uma lista dos resultados, cada um com quem o
          indicou — ninguém some em silêncio. */}
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="block min-w-52 flex-1 text-sm font-medium text-[var(--text)]">
          Buscar na árvore
          <span className="relative mt-1 block">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dim)]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nome, número (ex.: Meu Consultor 2) ou código"
              aria-label="Buscar pessoa na árvore pelo nome"
              className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-[var(--text)]"
            />
          </span>
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por papel">
          {["", ...ROLE_ORDER].map((r) => {
            const active = roleFilter === r;
            const label = r === "" ? "Todos" : (ROLE_PLURAL[r] ?? r);
            return (
              <button
                key={r || "todos"}
                type="button"
                aria-pressed={active}
                onClick={() => setRoleFilter(r)}
                className={
                  active
                    ? "border border-[var(--accent)] bg-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--accent-text)]"
                    : chipCls
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {filtering && (
        <div className="mt-2">
          <button
            type="button"
            className={chipCls}
            aria-label="Limpar busca e filtro da árvore"
            onClick={() => {
              setSearch("");
              setRoleFilter("");
            }}
          >
            Limpar busca e filtro
          </button>
        </div>
      )}

      {filtering ? (
        matches.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--dim)]">
            Ninguém na árvore bate com essa busca. Confira o nome ou limpe a
            busca para ver a árvore inteira.
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-[var(--dim)]" role="status">
              {matches.length} pessoa(s) encontrada(s):
            </p>
            <ul className="mt-2 space-y-1.5">
              {matches.map((p) => {
                const parent = p.parentKey ? byKey.get(p.parentKey) : undefined;
                return (
                  <li key={p.key}>
                    <PersonLine
                      person={p}
                      kidsCount={(childrenOf.get(p.key) ?? []).length}
                      collapsed={false}
                      onToggle={null}
                    />
                    {parent && (
                      <p className="ml-3 mt-0.5 text-xs text-[var(--dim)]">
                        ↑ indicado por {nodeDisplayName(parent)} ({parent.roleLabel})
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCollapsedKeys(new Set())}
              className="border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text)]"
            >
              Expandir tudo
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text)]"
            >
              Recolher tudo
            </button>
          </div>
          <ul className="mt-3 space-y-1.5">
            {roots.map((n) => (
              <TreeBranch
                key={n.key}
                person={n}
                childrenOf={childrenOf}
                collapsedKeys={collapsedKeys}
                onToggle={toggle}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
