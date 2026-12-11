// Substituto local do "@hatch/space-sdk" (lado do servidor) para o
// projeto portátil: mantém as assinaturas que server/src/actions.ts usa
// (defineAction, z, ActionsModule, Ctx) sem a plataforma Muse.
import { z } from "zod";

export { z };

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface Ctx {
  slug: string;
  invocationId: string;
  spaceDir: string;
  db: <T = unknown>() => any;
  blobs: {
    put(key: string, data: unknown, options?: { contentType?: string }): Promise<void>;
    getUrl(key: string, options?: unknown): Promise<string>;
    delete(key: string): Promise<void>;
    head(key: string): Promise<{ size: number; contentType?: string } | null>;
    list(prefix?: string): Promise<unknown[]>;
  };
  agent: {
    spawnTask(prompt: string, options?: unknown): Promise<any>;
    status(taskId: string): Promise<any>;
  };
  inference: any;
  tool: any;
  emit(data: unknown): void;
  invalidateQueries(): void;
  executePrivileged(contract: unknown, args: unknown): Promise<any>;
}

export type ActionDefinition<Req = any, Res = any> = {
  description?: string;
  request: z.ZodType<Req>;
  response: z.ZodType<Res>;
  privileged?: unknown;
  handler: (ctx: Ctx, args: Req) => Promise<Res> | Res;
};

export function defineAction<Req, Res>(
  def: ActionDefinition<Req, Res>,
): ActionDefinition<Req, Res> {
  return def;
}

export type ActionsModule = Record<string, ActionDefinition<any, any>>;

export function definePrivilegedContracts(specs: any) {
  return specs;
}

export function definePrivilegedHandlers(_contracts: any, handlers: any) {
  return handlers;
}
