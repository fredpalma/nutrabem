import { revokeCareLink } from "@/server/care-service";
import { json, withUser } from "../../http";

export const dynamic = "force-dynamic";

export function DELETE(request: Request, ctx: { params: Promise<{ linkId: string }> }) {
  return withUser(request, async ({ rt, user }) => {
    const ok = await revokeCareLink(rt.db, user.id, (await ctx.params).linkId);
    if (ok) await rt.audit("CARE_REVOKE", user.id);
    return ok ? json({ ok: true }) : json({ error: "Vínculo não encontrado." }, 404);
  });
}
