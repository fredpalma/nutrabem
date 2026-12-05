export const dynamic = "force-dynamic";

/** Verificação de saúde do contêiner (não toca no banco nem em dados pessoais). */
export function GET(): Response {
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
