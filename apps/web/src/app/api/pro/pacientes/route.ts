import { createCareInvite, myPatients } from "@/server/care-service";
import { json, withUser } from "../../http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withUser(
    request,
    async ({ rt, user }) => json({ patients: await myPatients(rt.db, user.id) }),
    ["PROFISSIONAL"],
  );
}

/** Gera um código de vínculo (uso único, 7 dias) para entregar ao paciente. */
export function POST(request: Request) {
  return withUser(
    request,
    async ({ rt, user }) => json(await createCareInvite(rt.db, user.id, new Date()), 201),
    ["PROFISSIONAL"],
  );
}
