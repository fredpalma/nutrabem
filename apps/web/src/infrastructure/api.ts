/** Chamadas JSON às rotas autenticadas do próprio app (cookies de sessão, sem cache). */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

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
    return { ok: false, error: "Sem conexão com o servidor.", status: 0 };
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) {
    return { ok: false, error: data?.error ?? "Não foi possível concluir.", status: res.status };
  }
  return { ok: true, data: data as T };
}
