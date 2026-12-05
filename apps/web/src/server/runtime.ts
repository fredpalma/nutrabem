import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createPrismaClient } from "@nutrabem/db";
import type { PrismaClient } from "@nutrabem/db";
import { actorHash } from "./crypto";
import { readServerConfig } from "./env";
import type { ServerConfig } from "./env";
import { PrismaStateStore } from "./prisma-state-store";
import type { StateDeps } from "./state-service";

/** Versão do termo de uso/privacidade aceito no cadastro (registrada em Consent). */
export const TERM_VERSION = "2026-12-05";

function createAuth(cfg: ServerConfig, db: PrismaClient) {
  const audit = (action: string, userId: string) =>
    db.auditLog.create({ data: { action, actorHash: actorHash(cfg.authSecret, userId) } });

  return betterAuth({
    appName: "NutraBem",
    baseURL: cfg.authUrl,
    secret: cfg.authSecret,
    trustedOrigins: [cfg.authUrl],
    database: prismaAdapter(db, { provider: "postgresql" }),
    telemetry: { enabled: false },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    user: {
      deleteUser: {
        enabled: true,
        // A exclusão remove em cascata sessões, consentimentos e o estado cifrado.
        beforeDelete: async (user) => {
          await audit("DELETE_ACCOUNT", user.id);
        },
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
        "/delete-user": { window: 60, max: 3 },
      },
    },
    advanced: { useSecureCookies: cfg.authUrl.startsWith("https://") },
    databaseHooks: {
      user: {
        create: {
          // Minimização: não guardamos nome nem foto.
          before: async (user) => ({ data: { ...user, name: "", image: null } }),
          after: async (user) => {
            await db.consent.create({
              data: { userId: user.id, purpose: "USO_DO_APP", termVersion: TERM_VERSION },
            });
            await audit("SIGN_UP", user.id);
          },
        },
      },
      session: {
        // IP e navegador não são necessários ao serviço: nunca são gravados.
        create: {
          before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }),
        },
        update: {
          before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }),
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

interface Runtime {
  readonly cfg: ServerConfig;
  readonly db: PrismaClient;
  readonly auth: Auth;
  readonly state: StateDeps;
  audit(action: string, userId: string): Promise<unknown>;
}

const globalForRuntime = globalThis as unknown as { __nutrabemRuntime?: Runtime | null };

/** Retorna os serviços do servidor, ou `null` se a sincronização estiver desligada. */
export function getRuntime(): Runtime | null {
  if (globalForRuntime.__nutrabemRuntime !== undefined) return globalForRuntime.__nutrabemRuntime;
  const cfg = readServerConfig();
  if (!cfg) {
    globalForRuntime.__nutrabemRuntime = null;
    return null;
  }
  const db = createPrismaClient(cfg.databaseUrl);
  const runtime: Runtime = {
    cfg,
    db,
    auth: createAuth(cfg, db),
    state: { store: new PrismaStateStore(db), key: cfg.encryptionKey },
    audit: (action, userId) =>
      db.auditLog.create({ data: { action, actorHash: actorHash(cfg.authSecret, userId) } }),
  };
  globalForRuntime.__nutrabemRuntime = runtime;
  return runtime;
}

/** Id do usuário autenticado na requisição, ou `null`. */
export async function sessionUserId(rt: Runtime, headers: Headers): Promise<string | null> {
  const session = await rt.auth.api.getSession({ headers });
  return session?.user.id ?? null;
}
