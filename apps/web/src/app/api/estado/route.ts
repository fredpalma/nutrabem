import { getRuntime, sessionUserId } from "@/server/runtime";
import { readState, writeState } from "@/server/state-service";
import { indisponivel, json, naoAutenticado } from "../http";

export const dynamic = "force-dynamic";

/** Lê o estado (decifrado) da pessoa autenticada. */
export async function GET(request: Request): Promise<Response> {
  const rt = getRuntime();
  if (!rt) return indisponivel();
  const userId = await sessionUserId(rt, request.headers);
  if (!userId) return naoAutenticado();
  return json(await readState(rt.state, userId));
}

/** Grava o estado com concorrência otimista: corpo `{ baseRevision, state }`. */
export async function PUT(request: Request): Promise<Response> {
  const rt = getRuntime();
  if (!rt) return indisponivel();
  // Defesa extra contra CSRF (além do cookie SameSite=Lax): só aceita a própria origem.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(rt.cfg.authUrl).origin) {
    return json({ error: "Origem não permitida." }, 403);
  }
  const userId = await sessionUserId(rt, request.headers);
  if (!userId) return naoAutenticado();
  const result = await writeState(rt.state, userId, await request.text());
  const { status, ...body } = result;
  return json(body, status);
}
