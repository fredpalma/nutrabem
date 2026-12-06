import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EMPTY_STATE } from "@/application/diary";
import { ConflictBanner } from "./ConflictBanner";

type Conflict = { server: typeof EMPTY_STATE; revision: number } | null;
const store = {
  account: { conflict: null as Conflict },
  state: EMPTY_STATE,
  resolveConflict: vi.fn(),
};
vi.mock("@/application/store", () => ({ useAppStore: () => store }));

describe("ConflictBanner", () => {
  it("recebe o foco ao aparecer e o devolve depois da escolha", () => {
    const { rerender } = render(
      <>
        <button type="button">antes</button>
        <ConflictBanner />
      </>,
    );
    const before = screen.getByRole("button", { name: "antes" });
    before.focus();

    store.account.conflict = { server: EMPTY_STATE, revision: 2 };
    rerender(
      <>
        <button type="button">antes</button>
        <ConflictBanner />
      </>,
    );
    // Sem foco, NVDA/Orca não anunciam um alertdialog que surge na página.
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveFocus();
    expect(dialog).toHaveAccessibleName(/./);
    expect(dialog).toHaveAccessibleDescription(/./);

    store.account.conflict = null;
    rerender(
      <>
        <button type="button">antes</button>
        <ConflictBanner />
      </>,
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(before).toHaveFocus();
  });
});
