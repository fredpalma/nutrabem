import { toSuggestions } from "@/application/assistant";
import { TACO_FOODS } from "@/data/taco";
import { json, readJson, withUser } from "../http";

export const dynamic = "force-dynamic";

async function hasConsent(
  db: { consent: { count(args: object): Promise<number> } },
  userId: string,
): Promise<boolean> {
  return (
    (await db.consent.count({ where: { userId, purpose: "ASSISTENTE_IA", revokedAt: null } })) > 0
  );
}

export function GET(request: Request) {
  return withUser(request, async ({ rt, user }) =>
    json({ enabled: rt.assistant !== null, consented: await hasConsent(rt.db, user.id) }),
  );
}

/** `{ text }` → sugestões para revisão. Nada é gravado; o texto não é registrado em log. */
export function POST(request: Request) {
  return withUser(request, async ({ rt, user }) => {
    if (!rt.assistant) return json({ error: "Assistente desativado neste servidor." }, 404);
    if (!(await hasConsent(rt.db, user.id))) {
      return json({ error: "Ative o assistente e aceite o termo antes de usar." }, 403);
    }
    if (!rt.assistant.allow(user.id)) {
      return json({ error: "Muitos pedidos seguidos. Aguarde um minuto." }, 429);
    }
    const body = (await readJson(request)) as { text?: unknown } | null;
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (text.length < 3 || text.length > 1000) {
      return json({ error: "Escreva de 3 a 1.000 caracteres." }, 400);
    }
    try {
      const out = await rt.assistant.extract(text);
      if (out === "recusado") {
        return json(
          { error: "O assistente não pôde processar este texto. Registre manualmente." },
          422,
        );
      }
      return json({ suggestions: toSuggestions(out, TACO_FOODS) });
    } catch {
      return json({ error: "Assistente indisponível agora. Registre manualmente." }, 503);
    }
  });
}
