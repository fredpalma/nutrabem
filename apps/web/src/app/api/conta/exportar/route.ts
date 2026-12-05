import { getRuntime } from "@/server/runtime";
import { readState } from "@/server/state-service";
import { indisponivel, json, naoAutenticado } from "../../http";

export const dynamic = "force-dynamic";

/** Portabilidade (LGPD art. 18, V): conta, consentimentos e todos os dados guardados. */
export async function GET(request: Request): Promise<Response> {
  const rt = getRuntime();
  if (!rt) return indisponivel();
  const session = await rt.auth.api.getSession({ headers: request.headers });
  if (!session) return naoAutenticado();
  const userId = session.user.id;
  const [consents, snapshot] = await Promise.all([
    rt.db.consent.findMany({
      where: { userId },
      select: { purpose: true, termVersion: true, grantedAt: true, revokedAt: true },
    }),
    readState(rt.state, userId),
  ]);
  await rt.audit("EXPORT_DATA", userId);
  return json({
    format: "nutrabem-export@2",
    exportedAt: new Date().toISOString(),
    account: { email: session.user.email, createdAt: session.user.createdAt },
    consents,
    revision: snapshot.revision,
    data: snapshot.state,
  });
}
