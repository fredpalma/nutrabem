import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppStoreProvider } from "@/application/store";
import { DiaryScreen } from "./DiaryScreen";
import { UndoToast } from "./UndoToast";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("data=2026-12-05"),
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/diario",
}));

function renderDiary() {
  return render(
    <AppStoreProvider>
      <DiaryScreen />
      <UndoToast />
    </AppStoreProvider>,
  );
}

describe("DiaryScreen", () => {
  it("mostra estado vazio acolhedor e adiciona alimento pela busca", async () => {
    const user = userEvent.setup();
    renderDiary();
    expect(await screen.findByText(/Registre a primeira refeição/)).toBeInTheDocument();

    const almoco = screen.getByRole("region", { name: "Almoço" });
    await user.type(within(almoco).getByLabelText(/Adicionar alimento em Almoço/), "feijao");
    await user.click(within(almoco).getByRole("button", { name: "+ Feijão, carioca, cozido" }));

    expect(within(almoco).getByText("Feijão, carioca, cozido")).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Pontuação do IQD-R" })).toBeInTheDocument();
    const announced = screen
      .getAllByRole("status")
      .find((el) => el.textContent?.includes("Feijão, carioca, cozido adicionado."));
    expect(announced).toBeDefined();
  });

  it("remove item e permite desfazer", async () => {
    const user = userEvent.setup();
    renderDiary();
    const ceia = await screen.findByRole("region", { name: "Ceia" });
    await user.type(within(ceia).getByLabelText(/Adicionar alimento em Ceia/), "banana");
    await user.click(within(ceia).getByRole("button", { name: "+ Banana, prata, crua" }));
    await user.click(within(ceia).getByRole("button", { name: "Remover Banana, prata, crua" }));
    expect(within(ceia).queryByText("Banana, prata, crua")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(within(ceia).getByText("Banana, prata, crua")).toBeInTheDocument();
  });

  it("insere um combo após revisão", async () => {
    const user = userEvent.setup();
    renderDiary();
    const cafe = await screen.findByRole("region", { name: "Café da manhã" });
    await user.click(within(cafe).getByRole("button", { name: /Café da manhã habitual/ }));
    await user.click(within(cafe).getByRole("button", { name: "Adicionar em Café da manhã" }));
    expect(within(cafe).getByText("Pão, trigo, francês")).toBeInTheDocument();
    expect(within(cafe).getByText("Banana, prata, crua")).toBeInTheDocument();
  });
});
