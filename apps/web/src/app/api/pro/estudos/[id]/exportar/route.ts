import { exportStudy } from "@/server/research-service";
import { json, withUser } from "../../../../http";

export const dynamic = "force-dynamic";

/** CSV pseudonimizado: ?arquivo=participantes | dias. */
export function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return withUser(
    request,
    async ({ rt, user }) => {
      const { id } = await ctx.params;
      const study = await rt.db.study.findUnique({ where: { id }, select: { ownerId: true } });
      if (!study || (study.ownerId !== user.id && user.role !== "ADMIN")) {
        return json({ error: "Estudo não encontrado." }, 404);
      }
      const arquivo = new URL(request.url).searchParams.get("arquivo");
      if (arquivo !== "participantes" && arquivo !== "dias") {
        return json({ error: "Use ?arquivo=participantes ou ?arquivo=dias." }, 400);
      }
      const out = await exportStudy(rt.research, id);
      await rt.audit("STUDY_EXPORT", user.id);
      return new Response(arquivo === "dias" ? out.daysCsv : out.participantsCsv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="estudo-${id}-${arquivo}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    },
    ["PESQUISADOR"],
  );
}
