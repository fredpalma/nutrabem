import { joinStudy, myStudies } from "@/server/research-service";
import { json, readJson, withUser } from "../http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withUser(request, async ({ rt, user }) =>
    json({ studies: await myStudies(rt.db, user.id) }),
  );
}

/** Entrar no estudo: `{ code, termVersion }` (versão do termo que a pessoa leu e aceitou). */
export function POST(request: Request) {
  return withUser(request, async ({ rt, user }) => {
    const body = (await readJson(request)) as { code?: unknown; termVersion?: unknown } | null;
    if (typeof body?.code !== "string" || typeof body.termVersion !== "string") {
      return json({ error: "Dados inválidos." }, 400);
    }
    const r = await joinStudy(rt.db, user.id, body.code, body.termVersion);
    if (!r.ok) return json({ error: r.error }, 400);
    await rt.audit("STUDY_JOIN", user.id);
    return json({ participantCode: r.code });
  });
}
