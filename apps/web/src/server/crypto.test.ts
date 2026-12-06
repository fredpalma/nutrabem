import { randomBytes } from "node:crypto";
import { actorHash, open, reseal, seal, shortCode } from "./crypto";
import { createKeyring, parseKeyring } from "./keyring";

const k1 = randomBytes(32);
const k2 = randomBytes(32);
const ring1 = createKeyring(1, new Map([[1, k1]]));
const ring2 = createKeyring(
  2,
  new Map([
    [1, k1],
    [2, k2],
  ]),
);

describe("criptografia do estado", () => {
  it("cifra e decifra ida e volta", () => {
    const s = seal(ring1, "u1", '{"a":1}');
    expect(Buffer.from(s.ciphertext).toString("utf8")).not.toContain('"a"');
    expect(open(ring1, "u1", s)).toBe('{"a":1}');
  });

  it("usa IV novo a cada gravação", () => {
    expect(Buffer.from(seal(ring1, "u1", "x").iv)).not.toEqual(
      Buffer.from(seal(ring1, "u1", "x").iv),
    );
  });

  it("não decifra para outro usuário (AAD)", () => {
    expect(() => open(ring1, "u2", seal(ring1, "u1", "segredo"))).toThrow();
  });

  it("detecta adulteração", () => {
    const s = seal(ring1, "u1", "segredo");
    const tampered = new Uint8Array(s.ciphertext);
    tampered[0] = (tampered[0] ?? 0) ^ 1;
    expect(() => open(ring1, "u1", { ...s, ciphertext: tampered })).toThrow();
  });

  it("não decifra com outra chave na mesma versão", () => {
    const other = createKeyring(1, new Map([[1, randomBytes(32)]]));
    expect(() => open(other, "u1", seal(ring1, "u1", "segredo"))).toThrow();
  });

  it("recusa versão de chave desconhecida", () => {
    const s = seal(ring2, "u1", "segredo");
    expect(() => open(ring1, "u1", s)).toThrow(/Versão de chave desconhecida: 2/);
  });

  it("gera pseudônimo estável e distinto por usuário", () => {
    expect(actorHash("s", "u1")).toBe(actorHash("s", "u1"));
    expect(actorHash("s", "u1")).not.toBe(actorHash("s", "u2"));
    expect(actorHash("s", "u1")).not.toContain("u1");
  });
});

describe("rotação de chave", () => {
  it("lê registros antigos e grava novos com a chave atual", () => {
    const old = seal(ring1, "u1", "dados");
    expect(old.keyVersion).toBe(1);
    expect(open(ring2, "u1", old)).toBe("dados");
    expect(seal(ring2, "u1", "dados").keyVersion).toBe(2);
  });

  it("recifra registro antigo; ignora o que já está na chave atual", () => {
    const rotated = reseal(ring2, "u1", seal(ring1, "u1", "dados"));
    expect(rotated?.keyVersion).toBe(2);
    expect(rotated && open(createKeyring(2, new Map([[2, k2]])), "u1", rotated)).toBe("dados");
    expect(reseal(ring2, "u1", seal(ring2, "u1", "dados"))).toBeNull();
  });
});

describe("parseKeyring", () => {
  const b64 = (b: Buffer) => b.toString("base64");

  it("usa versão 1 por padrão", () => {
    const r = parseKeyring({ FIELD_ENCRYPTION_KEY: b64(k1) });
    expect(r.currentVersion).toBe(1);
    expect(r.versions).toEqual([1]);
  });

  it("lê chave atual e anteriores", () => {
    const r = parseKeyring({
      FIELD_ENCRYPTION_KEY: b64(k2),
      FIELD_ENCRYPTION_KEY_VERSION: "2",
      FIELD_ENCRYPTION_KEYS_PREVIOUS: ` 1:${b64(k1)} `,
    });
    expect(r.versions).toEqual([1, 2]);
    expect(r.get(1)?.equals(k1)).toBe(true);
    expect(r.current.equals(k2)).toBe(true);
  });

  it.each([
    [{ FIELD_ENCRYPTION_KEY: "curta" }, /32 bytes/],
    [{ FIELD_ENCRYPTION_KEY: b64(k1), FIELD_ENCRYPTION_KEY_VERSION: "0" }, /inválida/],
    [{ FIELD_ENCRYPTION_KEY: b64(k1), FIELD_ENCRYPTION_KEYS_PREVIOUS: b64(k2) }, /formato/],
    [{ FIELD_ENCRYPTION_KEY: b64(k1), FIELD_ENCRYPTION_KEYS_PREVIOUS: "2:abc" }, /chave 2/],
    [{ FIELD_ENCRYPTION_KEY: b64(k1), FIELD_ENCRYPTION_KEYS_PREVIOUS: `1:${b64(k2)}` }, /repetida/],
  ])("rejeita configuração inválida %#", (env, err) => {
    expect(() => parseKeyring(env)).toThrow(err);
  });
});

describe("finalidade no AAD", () => {
  it("prescrição não decifra como estado", () => {
    const s = seal(ring1, "u1", "x", "prescricao");
    expect(open(ring1, "u1", s, "prescricao")).toBe("x");
    expect(() => open(ring1, "u1", s)).toThrow();
  });
});

describe("shortCode", () => {
  it("gera códigos sem caracteres ambíguos", () => {
    const c = shortCode(200);
    expect(c).toHaveLength(200);
    expect(c).not.toMatch(/[01OIL]/);
  });
});
