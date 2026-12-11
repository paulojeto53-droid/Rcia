// Substituto local do "@hatch/space-sdk/client" para o projeto
// portátil: createActionClient chama POST /api/actions com
// { action, args } e spaceQueryClient é um QueryClient comum.
import { QueryClient } from "@tanstack/react-query";

export const spaceQueryClient = new QueryClient();

export function createActionClient<T extends Record<string, any>>() {
  const call = async (action: string, args: unknown) => {
    const res = await fetch("/api/actions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, args: args ?? {} }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        (data && data.error) ||
          "A ação " + action + " falhou (" + res.status + "). Tente de novo.",
      );
    }
    return data;
  };
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop !== "string") return undefined;
        return (args: unknown) => call(prop, args);
      },
    },
  ) as {
    [K in keyof T]: (
      args: Parameters<T[K]["handler"]>[1],
    ) => Promise<Awaited<ReturnType<T[K]["handler"]>>>;
  };
}

export type ApiRequest<T extends Record<string, any>, K extends keyof T> =
  Parameters<T[K]["handler"]>[1];
export type ApiResponse<T extends Record<string, any>, K extends keyof T> =
  Awaited<ReturnType<T[K]["handler"]>>;
