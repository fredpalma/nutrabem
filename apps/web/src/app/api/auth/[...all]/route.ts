import { getRuntime } from "@/server/runtime";
import { indisponivel } from "../../http";

export const dynamic = "force-dynamic";

async function handle(request: Request): Promise<Response> {
  const rt = getRuntime();
  return rt ? rt.auth.handler(request) : indisponivel();
}

export { handle as GET, handle as POST };
