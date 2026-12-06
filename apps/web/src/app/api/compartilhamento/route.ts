import { acceptCareInvite, myProfessionals } from "@/server/care-service";
import { json, readJson, withUser } from "../http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withUser(request, async ({ rt, user }) =>
    json({ professionals: await myProfessionals(rt.db, user.id) }),
  );
}

/** Paciente aceita o código do profissional: `{ code }`. */
export function POST(request: Request) {
  return withUser(request, async ({ rt, user }) => {
    const body = (await readJson(request)) as { code?: unknown } | null;
    if (typeof body?.code !== "string") return json({ error: "Informe o código." }, 400);
    const r = await acceptCareInvite(rt.db, user.id, body.code, new Date());
    if (!r.ok) return json({ error: r.error }, 400);
    await rt.audit("CARE_LINK", user.id);
    return json({ ok: true });
  });
}
