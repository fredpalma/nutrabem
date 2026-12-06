import { readFileSync } from "node:fs";
import { join } from "node:path";
import { serviceWorkerSource } from "@/infrastructure/service-worker";

export const dynamic = "force-dynamic";

function buildId(): string {
  try {
    return readFileSync(join(process.cwd(), ".next", "BUILD_ID"), "utf8").trim();
  } catch {
    return "dev";
  }
}

/** Service worker do PWA, versionado pelo build para limpar caches antigos a cada implantação. */
export function GET(): Response {
  return new Response(serviceWorkerSource(buildId()), {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
