import { createStudy, listOwnStudies, studyInputSchema } from "@/server/research-service";
import { json, readJson, withUser } from "../../http";
import { API_ERRORS } from "@/i18n/api-errors";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withUser(
    request,
    async ({ rt, user }) =>
      json({ studies: await listOwnStudies(rt.db, user.id, user.role === "ADMIN") }),
    ["PESQUISADOR"],
  );
}

export function POST(request: Request) {
  return withUser(
    request,
    async ({ rt, user }) => {
      const parsed = studyInputSchema.safeParse(await readJson(request));
      if (!parsed.success) {
        return json({ error: API_ERRORS.invalidStudy }, 400);
      }
      const study = await createStudy(rt.db, user.id, parsed.data);
      await rt.audit("STUDY_CREATE", user.id);
      return json({ id: study.id, inviteCode: study.inviteCode }, 201);
    },
    ["PESQUISADOR"],
  );
}
