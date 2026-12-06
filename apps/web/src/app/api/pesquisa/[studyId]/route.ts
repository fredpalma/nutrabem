import { leaveStudy } from "@/server/research-service";
import { json, withUser } from "../../http";

export const dynamic = "force-dynamic";

/** Retirar consentimento e sair do estudo. */
export function DELETE(request: Request, ctx: { params: Promise<{ studyId: string }> }) {
  return withUser(request, async ({ rt, user }) => {
    await leaveStudy(rt.db, user.id, (await ctx.params).studyId);
    await rt.audit("STUDY_LEAVE", user.id);
    return json({ ok: true });
  });
}
