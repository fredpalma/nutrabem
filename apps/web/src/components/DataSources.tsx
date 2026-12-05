import { DATA_SOURCES } from "@/data/fontes";

/** Fontes de dados com referência completa, versão, licença e checksum (auditoria). */
export function DataSources({ compact = false }: { readonly compact?: boolean }) {
  return (
    <section aria-labelledby="fontes-dados" className="space-y-2 text-xs text-stone-600">
      <h2 id="fontes-dados" className="text-sm font-semibold text-stone-800">
        Fontes de dados
      </h2>
      <ul className="space-y-2">
        {DATA_SOURCES.map((s) => (
          <li key={s.id}>
            <p>
              <strong>{s.label}</strong> — {s.role} {s.citation}
            </p>
            {!compact && (
              <>
                <p>
                  Versão: {s.version}. {s.license}{" "}
                  <a href={s.url} className="underline" rel="noreferrer" target="_blank">
                    Origem
                  </a>
                </p>
                <ul className="ml-4 list-disc">
                  {s.files.map((f) => (
                    <li key={f.name}>
                      {f.name} — {f.note} SHA-256: <code className="break-all">{f.sha256}</code>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
