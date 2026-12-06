import "server-only";
import { getRuntime, hasRole, sessionUser } from "@/server/runtime";
import type { Role, Runtime, SessionUser } from "@/server/runtime";
import { apiErrorCode } from "@/i18n/api-errors";

/** Respostas JSON sem cache (dados pessoais nunca devem ficar em caches intermediários). */
export function json(body: unknown, status = 200): Response {
  // Erros ganham um código estável para o navegador traduzir (veja i18n/api-errors.ts).
  if (body && typeof body === "object" && "error" in body && !("code" in body)) {
    const code = apiErrorCode((body as { error: unknown }).error);
    if (code) body = { ...body, code };
  }
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export const indisponivel = () => json({ error: "Sincronização desativada neste servidor." }, 404);
export const naoAutenticado = () => json({ error: "Entre na sua conta." }, 401);

type Handler = (ctx: { rt: Runtime; user: SessionUser }) => Promise<Response>;

/**
 * Envolve uma rota autenticada: sincronização ligada, sessão válida, papel exigido e,
 * para métodos que alteram dados, origem igual à do app (defesa extra contra CSRF).
 */
export async function withUser(
  request: Request,
  handler: Handler,
  roles: Role[] = [],
): Promise<Response> {
  const rt = getRuntime();
  if (!rt) return indisponivel();
  if (request.method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(rt.cfg.authUrl).origin) {
      return json({ error: "Origem não permitida." }, 403);
    }
  }
  const user = await sessionUser(rt, request.headers);
  if (!user) return naoAutenticado();
  if (roles.length > 0 && !hasRole(user, ...roles)) {
    return json({ error: "Acesso restrito." }, 403);
  }
  return handler({ rt, user });
}

export async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 200_000) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
