// Função serverless da Vercel (rota /api/email-relay): fila de envio
// pelo Gmail oficial. Sem canal direto configurado, os e-mails do site
// entram numa fila no banco; um processo do Muse busca a fila aqui,
// envia da caixa oficial pelo Gmail conectado e confirma o resultado,
// que é registrado na mesma linha que as telas acompanham. A rota só
// responde com o segredo EMAIL_RELAY_SECRET no cabeçalho
// x-relay-secret — sem ele, 404, como se a rota não existisse.
import { timingSafeEqual } from "node:crypto";
import { Actions } from "../server/src/actions";
import {
  listQueuedEmails,
  takeQueuedEmail,
  withActionContext,
} from "../server-adapter/runtime";

export const config = { runtime: "nodejs", maxDuration: 60 };

type ActionDef = {
  request: { parse: (value: unknown) => unknown };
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

function secretOk(req: any): boolean {
  const expected = process.env.EMAIL_RELAY_SECRET ?? "";
  const given = String(req.headers?.["x-relay-secret"] ?? "");
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req: any, res: any) {
  res.setHeader("cache-control", "no-store");
  if (!secretOk(req)) {
    res.status(404).json({ error: "Não encontrado." });
    return;
  }
  try {
    if (req.method === "GET") {
      const items = await withActionContext(recordAction, (ctx) =>
        listQueuedEmails(ctx),
      );
      res.status(200).json({ count: items.length, items: items.slice(0, 20) });
      return;
    }
    if (req.method === "POST") {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : Buffer.isBuffer(req.body)
            ? JSON.parse(req.body.toString("utf8"))
            : (req.body ?? {});
      const id = String(body.id ?? "");
      const sent = body.sent === true;
      const note = String(body.note ?? "").slice(0, 500);
      const done = await withActionContext(recordAction, async (ctx) => {
        const item = await takeQueuedEmail(ctx, id);
        if (!item) return false;
        await recordAction(
          item.email.recordAction,
          { ...item.email.recordArgs, sent, note },
          ctx,
        );
        return true;
      });
      res.status(200).json({ ok: done });
      return;
    }
    res.status(405).json({ error: "Método não permitido." });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Erro na fila de e-mail.",
    });
  }
}
