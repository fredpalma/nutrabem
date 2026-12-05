import { randomBytes } from "node:crypto";
import { actorHash, open, seal } from "./crypto";

const key = randomBytes(32);

describe("criptografia do estado", () => {
  it("cifra e decifra ida e volta", () => {
    const s = seal(key, "u1", '{"a":1}');
    expect(Buffer.from(s.ciphertext).toString("utf8")).not.toContain('"a"');
    expect(open(key, "u1", s)).toBe('{"a":1}');
  });

  it("usa IV novo a cada gravação", () => {
    expect(Buffer.from(seal(key, "u1", "x").iv)).not.toEqual(Buffer.from(seal(key, "u1", "x").iv));
  });

  it("não decifra para outro usuário (AAD)", () => {
    const s = seal(key, "u1", "segredo");
    expect(() => open(key, "u2", s)).toThrow();
  });

  it("detecta adulteração", () => {
    const s = seal(key, "u1", "segredo");
    const tampered = new Uint8Array(s.ciphertext);
    tampered[0] = (tampered[0] ?? 0) ^ 1;
    expect(() => open(key, "u1", { ...s, ciphertext: tampered })).toThrow();
  });

  it("não decifra com outra chave", () => {
    const s = seal(key, "u1", "segredo");
    expect(() => open(randomBytes(32), "u1", s)).toThrow();
  });

  it("recusa versão de chave desconhecida", () => {
    const s = seal(key, "u1", "segredo");
    expect(() => open(key, "u1", { ...s, keyVersion: 2 })).toThrow(/Versão/);
  });

  it("gera pseudônimo estável e distinto por usuário", () => {
    expect(actorHash("s", "u1")).toBe(actorHash("s", "u1"));
    expect(actorHash("s", "u1")).not.toBe(actorHash("s", "u2"));
    expect(actorHash("s", "u1")).not.toContain("u1");
  });
});
