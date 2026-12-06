import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { expectNoAxeViolations } from "./axe";

/**
 * Telas com login (Pro, compartilhamento, conta) com um banco de teste descartável.
 * Rode com E2E_DATABASE_URL apontando para um PostgreSQL já migrado.
 */
const databaseUrl = process.env.E2E_DATABASE_URL;
test.skip(!databaseUrl, "Defina E2E_DATABASE_URL para testar as telas com login.");
test.describe.configure({ mode: "serial" });

const run = Date.now().toString(36);
const PASSWORD = "senha-de-teste-e2e";
const patientEmail = `paciente-${run}@teste.invalid`;
const proEmail = `pro-${run}@teste.invalid`;

async function signUp(page: Page, email: string) {
  await page.goto("/entrar");
  await page.getByRole("tab", { name: "Criar conta" }).click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel(/^Senha/).fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/diario$/);
}

async function signIn(page: Page, email: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel(/^Senha/).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).last().click();
  await expect(page).toHaveURL(/\/diario$/);
}

function setRole(email: string, role: string) {
  execFileSync("pnpm", ["exec", "tsx", "scripts/definir-papel.ts", email, role], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });
}

async function newPage(browser: Browser) {
  const context = await browser.newContext({ locale: "pt-BR" });
  return context.newPage();
}

test("telas Pro, compartilhamento e conta sem violações WCAG AA", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "Fluxo com contas roda uma vez (desktop).");
  test.setTimeout(180_000);

  const patient = await newPage(browser);
  await signUp(patient, patientEmail);

  const pro = await newPage(browser);
  await signUp(pro, proEmail);
  // ADMIN vê as duas áreas (pacientes e estudos). Trocar o papel encerra as sessões.
  setRole(proEmail, "ADMIN");
  await signIn(pro, proEmail);

  await pro.goto("/pro");
  await expect(pro.getByRole("heading", { name: "Pacientes" })).toBeVisible();
  await expectNoAxeViolations(pro, "/pro (vazio)");

  await pro.getByRole("button", { name: "Gerar código de vínculo" }).click();
  const code = (await pro.locator("strong.font-mono").textContent())?.trim() ?? "";
  expect(code).toMatch(/^[A-Z0-9]{6,}$/);

  await patient.goto("/privacidade");
  await patient.getByLabel("Código do profissional").fill(code);
  await patient.getByRole("button", { name: "Compartilhar" }).click();
  await expect(patient.getByText(/o profissional agora vê seus registros/)).toBeVisible();
  await expectNoAxeViolations(patient, "/privacidade (com conta e compartilhamento)");
  await patient.goto("/en/privacidade");
  await expect(patient.getByRole("heading", { name: "Your account" })).toBeVisible();
  await expectNoAxeViolations(patient, "/en/privacidade (com conta)");

  await pro.goto("/pro");
  await pro.getByRole("link", { name: "Ver registros e prescrever" }).click();
  await expect(pro.getByRole("heading", { name: "Enviar prescrição" })).toBeVisible();
  await expectNoAxeViolations(pro, "/pro/paciente");

  await pro.getByLabel("Meta de energia (kcal/dia), opcional").fill("2000");
  await pro.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(pro.getByText("Prescrição enviada.", { exact: false })).toBeVisible();

  await patient.goto("/diario");
  await expect(
    patient.getByRole("heading", { name: /enviou uma sugestão para você/ }),
  ).toBeVisible();
  await expectNoAxeViolations(patient, "/diario com prescrição pendente");

  await pro.goto("/pro");
  await pro.getByText("Criar estudo", { exact: true }).first().click();
  await pro.getByLabel("Título").fill("Estudo e2e de acessibilidade");
  await pro.getByRole("button", { name: "Criar estudo" }).click();
  await expect(pro.getByText(/Estudo criado/)).toBeVisible();
  await expectNoAxeViolations(pro, "/pro com estudo");

  for (const url of ["/en/pro", "/es/pro"]) {
    await pro.goto(url);
    await pro.locator("main").first().waitFor();
    await expect(pro.getByRole("table")).toBeVisible();
    await expectNoAxeViolations(pro, url);
  }
});

test("pessoa sem papel Pro vê aviso, não dados", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "Fluxo com contas roda uma vez (desktop).");
  const page = await newPage(browser);
  await signIn(page, patientEmail);
  await page.goto("/pro");
  await expect(page.getByText(/Área para profissionais e pesquisadores/)).toBeVisible();
  await expectNoAxeViolations(page, "/pro sem papel");
  expect((await page.request.get("/api/pro/pacientes")).status()).toBe(403);
});
