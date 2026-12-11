// Função serverless da Vercel (rota /api/actions): recebe
// { action, args } do cliente e executa a MESMA ação definida em
// server/src/actions.ts, com o ctx da camada de adaptação.
import { Actions } from "../server/src/actions";
import { withActionContext } from "../server-adapter/runtime";

export const config = { runtime: "nodejs", maxDuration: 60 };

type ActionDef = {
  request: { parse: (value: unknown) => unknown };
  response?: { parse: (value: unknown) => unknown };
  handler: (ctx: unknown, args: unknown) => Promise<unknown>;
};

async function recordAction(
  name: string,
  args: Record<string, unknown>,
  ctx: unknown,
): Promise<void> {
  const def = (Actions as Record<string, ActionDef>)[name];
  if (!def) return;
  await def.handler(ctx, def.request.parse(args));
}

export default async function handler(req: any, res: any) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método não permitido." });
    return;
  }
  try {
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body)
        : Buffer.isBuffer(req.body)
          ? JSON.parse(req.body.toString("utf8"))
          : (req.body ?? {});
    const name = String(body.action ?? "");
    const def = (Actions as Record<string, ActionDef>)[name];
    if (!def) {
      res.status(404).json({ error: "Ação não encontrada: " + name });
      return;
    }
    const parsed = def.request.parse(body.args ?? {});
    const result = await withActionContext(recordAction, (ctx) =>
      def.handler(ctx, parsed),
    );
    res.status(200).json(def.response ? def.response.parse(result) : result);
  } catch (err) {
    const issues = (err as { issues?: { message?: string }[] })?.issues;
    const message =
      issues?.[0]?.message ||
      (err instanceof Error
        ? err.message
        : "Erro inesperado ao executar a ação.");
    res.status(400).json({ error: message });
  }
}
