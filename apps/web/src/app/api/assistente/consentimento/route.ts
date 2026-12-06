import { json, readJson, withUser } from "../../http";
import { ASSISTANT_TERM_VERSION } from "@/server/assistant-service";

export const dynamic = "force-dynamic";

/** Liga (`{ granted: true }`) ou desliga o assistente para a pessoa, registrando o consentimento. */
export function POST(request: Request) {
  return withUser(request, async ({ rt, user }) => {
    const body = (await readJson(request)) as { granted?: unknown } | null;
    if (typeof body?.granted !== "boolean") return json({ error: "Dados inválidos." }, 400);
    if (body.granted) {
      const active = await rt.db.consent.count({
        where: { userId: user.id, purpose: "ASSISTENTE_IA", revokedAt: null },
      });
      if (active === 0) {
        await rt.db.consent.create({
          data: { userId: user.id, purpose: "ASSISTENTE_IA", termVersion: ASSISTANT_TERM_VERSION },
        });
      }
    } else {
      await rt.db.consent.updateMany({
        where: { userId: user.id, purpose: "ASSISTENTE_IA", revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return json({ consented: body.granted });
  });
}
