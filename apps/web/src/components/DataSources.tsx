"use client";

import { DATA_SOURCES } from "@/data/fontes";
import { useI18n } from "@/i18n/I18nProvider";

/** Fontes de dados com referência completa, versão, licença e checksum (auditoria). */
export function DataSources({ compact = false }: { readonly compact?: boolean }) {
  const { t } = useI18n();
  const m = t.sources;
  return (
    <section aria-labelledby="fontes-dados" className="space-y-2 text-xs text-stone-600">
      <h2 id="fontes-dados" className="text-sm font-semibold text-stone-800">
        {m.title}
      </h2>
      <ul className="space-y-2">
        {DATA_SOURCES.map((s) => (
          <li key={s.id}>
            <p>
              <strong>{s.label}</strong> — {m.byId[s.id]?.role ?? s.role} {s.citation}
            </p>
            {!compact && (
              <>
                <p>
                  {m.version}: {s.version}. {m.byId[s.id]?.license ?? s.license}{" "}
                  <a href={s.url} className="underline" rel="noreferrer" target="_blank">
                    {m.origin}
                  </a>
                </p>
                <ul className="ml-4 list-disc">
                  {s.files.map((f) => (
                    <li key={f.name}>
                      {f.name} — {m.fileNotes[f.name] ?? f.note} SHA-256:{" "}
                      <code className="break-all">{f.sha256}</code>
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
