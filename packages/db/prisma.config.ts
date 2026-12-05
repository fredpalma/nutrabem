import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Valor de fallback apenas para `prisma validate` no CI; nunca use em produção.
    url: process.env.DATABASE_URL ?? "postgresql://user:pass@localhost:5432/nutrabem",
  },
});
