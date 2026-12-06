import { apiErrorCode } from "@/i18n/api-errors";
import { resolveLocale, messagesFor } from "@/i18n";

/** Chamadas JSON às rotas autenticadas do próprio app (cookies de sessão, sem cache). */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

/** Textos no idioma da página (o <html lang> é definido pelo layout de cada idioma). */
function messages() {
  return messagesFor(
    resolveLocale(typeof document === "undefined" ? null : document.documentElement.lang),
  );
}

export async function api<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init?.method ?? "GET",
      credentials: "same-origin",
      cache: "no-store",
      ...(init?.body !== undefined
        ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(init.body) }
        : {}),
    });
  } catch {
    return { ok: false, error: messages().common.noConnection, status: 0 };
  }
  const data = (await res.json().catch(() => null)) as
    (T & { error?: string; code?: string }) | null;
  if (!res.ok) {
    const t = messages();
    const code = apiErrorCode(data?.error);
    const error = code ? t.apiErrors[code] : (data?.error ?? t.common.genericError);
    return { ok: false, error, status: res.status };
  }
  return { ok: true, data: data as T };
}
