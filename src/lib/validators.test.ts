import { describe, expect, it } from "vitest";
import { organizationSchema, signInSchema, signUpSchema } from "./validators";
import { slugify } from "./slug";
import { hashPassword, verifyPassword } from "./password";

describe("signUpSchema", () => {
  const ok = { name: "Ana", email: "  ANA@Loja.com ", password: "segredo123", confirmPassword: "segredo123" };

  it("normaliza o e-mail", () => {
    expect(signUpSchema.parse(ok).email).toBe("ana@loja.com");
  });
  it("exige senhas iguais", () => {
    const r = signUpSchema.safeParse({ ...ok, confirmPassword: "outra123" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirmPassword"]);
  });
  it("exige senha com 8+ caracteres e e-mail válido", () => {
    expect(signUpSchema.safeParse({ ...ok, password: "123", confirmPassword: "123" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "nao-e-email", password: "x" }).success).toBe(false);
  });
  it("exige nome da empresa", () => {
    expect(organizationSchema.safeParse({ name: " " }).success).toBe(false);
  });
});

describe("slugify", () => {
  it("remove acentos e símbolos", () => {
    expect(slugify("Padaria São João & Cia")).toBe("padaria-sao-joao-cia");
    expect(slugify("!!!")).toBe("empresa");
  });
});

describe("password", () => {
  it("gera hash e confere", async () => {
    const h = await hashPassword("segredo123");
    expect(h).not.toContain("segredo123");
    expect(await verifyPassword("segredo123", h)).toBe(true);
    expect(await verifyPassword("errada", h)).toBe(false);
  });
});
