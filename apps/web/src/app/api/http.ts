import "server-only";

/** Respostas JSON sem cache (dados pessoais nunca devem ficar em caches intermediários). */
export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export const indisponivel = () => json({ error: "Sincronização desativada neste servidor." }, 404);
export const naoAutenticado = () => json({ error: "Entre na sua conta." }, 401);
