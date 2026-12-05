import { decidePrescription } from "@/server/care-service";
import { json, readJson, withUser } from "../../http";

export const dynamic = "force-dynamic";

/** Registra a decisão do paciente: `{ accepted: boolean }`. */
export function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return withUser(request, async ({ rt, user }) => {
    const body = (await readJson(request)) as { accepted?: unknown } | null;
    if (typeof body?.accepted !== "boolean") return json({ error: "Dados inválidos." }, 400);
    const ok = await decidePrescription(rt.db, user.id, (await ctx.params).id, body.accepted);
    return ok ? json({ ok: true }) : json({ error: "Prescrição não encontrada." }, 404);
  });
}
