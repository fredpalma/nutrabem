import { pendingPrescriptions } from "@/server/care-service";
import { json, withUser } from "../http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withUser(request, async ({ rt, user }) =>
    json({ prescriptions: await pendingPrescriptions(rt.care, user.id) }),
  );
}
