import { studyByInvite } from "@/server/research-service";
import { json, withUser } from "../../../http";

export const dynamic = "force-dynamic";

/** Mostra o estudo e o termo (TCLE) a quem recebeu o código. */
export function GET(request: Request, ctx: { params: Promise<{ code: string }> }) {
  return withUser(request, async ({ rt }) => {
    const study = await studyByInvite(rt.db, (await ctx.params).code);
    return study ? json({ study }) : json({ error: "Código inválido ou estudo encerrado." }, 404);
  });
}
