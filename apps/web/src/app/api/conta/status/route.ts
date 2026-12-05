import { getRuntime } from "@/server/runtime";
import { json } from "../../http";

export const dynamic = "force-dynamic";

/** Informa ao cliente se há sincronização e quem está conectado (só id e e-mail). */
export async function GET(request: Request): Promise<Response> {
  const rt = getRuntime();
  if (!rt) return json({ syncEnabled: false, passwordResetEnabled: false, user: null });
  const session = await rt.auth.api.getSession({ headers: request.headers });
  return json({
    syncEnabled: true,
    passwordResetEnabled: rt.passwordResetEnabled,
    user: session ? { id: session.user.id, email: session.user.email } : null,
  });
}
