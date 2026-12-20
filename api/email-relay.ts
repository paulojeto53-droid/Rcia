// Removido: e-mails saem direto via HTTP API (Brevo/Resend) em
// server-adapter/runtime.ts. Não há fila nem processo externo.
export default function handler(_req: any, res: any) {
  res.status(410).json({ ok: false, error: "email-relay removido", message: "E-mails agora são enviados diretamente via HTTP API (Brevo/Resend)." });
}
