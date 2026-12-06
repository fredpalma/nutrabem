import { patientSummary, prescribe } from "@/server/care-service";
import { json, readJson, withUser } from "../../../http";

export const dynamic = "force-dynamic";

export function GET(request: Request, ctx: { params: Promise<{ linkId: string }> }) {
  return withUser(
    request,
    async ({ rt, user }) => {
      const dias = Number(new URL(request.url).searchParams.get("dias") ?? 14);
      const days = Number.isInteger(dias) && dias >= 1 && dias <= 90 ? dias : 14;
      const summary = await patientSummary(rt.care, user.id, (await ctx.params).linkId, days);
      if (!summary) return json({ error: "Vínculo não encontrado ou revogado." }, 404);
      await rt.audit("CARE_VIEW", user.id);
      return json(summary);
    },
    ["PROFISSIONAL"],
  );
}

/** Envia prescrição (meta e/ou combos); o paciente decide se aplica. */
export function POST(request: Request, ctx: { params: Promise<{ linkId: string }> }) {
  return withUser(
    request,
    async ({ rt, user }) => {
      const r = await prescribe(
        rt.care,
        user.id,
        (await ctx.params).linkId,
        await readJson(request),
      );
      if (!r.ok) return json({ error: r.error }, 400);
      await rt.audit("CARE_PRESCRIBE", user.id);
      return json({ id: r.id }, 201);
    },
    ["PROFISSIONAL"],
  );
}
