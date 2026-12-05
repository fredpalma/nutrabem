import { getRuntime, sessionUser } from "@/server/runtime";
import { json } from "../../http";

export const dynamic = "force-dynamic";

/** Informa ao cliente se há sincronização e quem está conectado (só id e e-mail). */
export async function GET(request: Request): Promise<Response> {
  const rt = getRuntime();
  if (!rt) return json({ syncEnabled: false, passwordResetEnabled: false, user: null });
  const user = await sessionUser(rt, request.headers);
  return json({
    syncEnabled: true,
    passwordResetEnabled: rt.passwordResetEnabled,
    user: user ? { id: user.id, email: user.email, role: user.role } : null,
  });
}
