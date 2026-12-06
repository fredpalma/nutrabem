import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { extractedSchema } from "@/application/assistant";
import type { Extracted } from "@/application/assistant";

/**
 * Extração de itens de texto livre com Claude. A IA nunca recebe identidade, perfil ou
 * histórico: só o texto que a pessoa escreveu no assistente. Não calcula nada.
 */
export const ASSISTANT_TERM_VERSION = "2026-12-05";

export type Extractor = (text: string) => Promise<Extracted | "recusado">;

const SYSTEM = `Você extrai itens de uma descrição de refeição. O texto pode estar em português,
inglês ou espanhol. Para cada alimento ou bebida citado, devolva: a descrição curta do alimento
em português do Brasil, como aparece em tabelas brasileiras de composição (ex.: "rice" ou
"arroz blanco" viram "arroz"; "beans" ou "frijoles" viram "feijão"), sem a quantidade; a
quantidade e a unidade se a pessoa informou; e a refeição se ela citou.
Não estime calorias, nutrientes, porções nem gramas que a pessoa não escreveu.
Não invente itens. Se o texto não descrever alimentos, devolva a lista vazia.`;

export function createClaudeExtractor(apiKey: string, model: string): Extractor {
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 30_000 });
  return async (text) => {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(extractedSchema) },
      system: SYSTEM,
      messages: [{ role: "user", content: text }],
    });
    if (response.stop_reason === "refusal") return "recusado";
    return response.parsed_output ?? { items: [] };
  };
}

/** Limite simples por pessoa (memória do processo): 10 pedidos por minuto. */
export function createRateLimiter(max = 10, windowMs = 60_000) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
