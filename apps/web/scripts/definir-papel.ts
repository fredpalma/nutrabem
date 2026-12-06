/**
 * Define o papel de uma conta existente (administração). Papéis:
 * USUARIO, PROFISSIONAL (acompanha pacientes), PESQUISADOR (cria estudos), ADMIN.
 *
 * Uso: tsx scripts/definir-papel.ts <email> <PAPEL>
 * No Docker: docker compose --profile manutencao run --rm definir-papel <email> <PAPEL>
 */
import { createPrismaClient } from "@nutrabem/db";

const ROLES = ["USUARIO", "PROFISSIONAL", "PESQUISADOR", "ADMIN"] as const;
type Role = (typeof ROLES)[number];

async function main(): Promise<number> {
  const [email, role] = process.argv.slice(2);
  if (!email || !role || !ROLES.includes(role as Role)) {
    process.stderr.write(`Uso: definir-papel <email> <${ROLES.join("|")}>\n`);
    return 2;
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL.");
  const db = createPrismaClient(url);
  try {
    const { count } = await db.user.updateMany({
      where: { email: email.trim().toLowerCase() },
      data: { role: role as Role },
    });
    if (count === 0) {
      process.stderr.write("Conta não encontrada. A pessoa precisa criar a conta antes.\n");
      return 1;
    }
    await db.session.deleteMany({ where: { user: { email: email.trim().toLowerCase() } } });
    process.stdout.write(`Papel atualizado para ${role}. A pessoa precisa entrar de novo.\n`);
    return 0;
  } finally {
    await db.$disconnect();
  }
}

main().then(
  (code) => process.exit(code),
  (e: unknown) => {
    process.stderr.write(`Erro: ${e instanceof Error ? e.message : "desconhecido"}\n`);
    process.exit(1);
  },
);
