import { describe, expect, it } from "vitest";
import { purchaseMessage, whatsappLink, whatsappNumber } from "./purchase";

describe("lista de compras", () => {
  it("normaliza telefone para o WhatsApp", () => {
    expect(whatsappNumber("(11) 99999-0000")).toBe("5511999990000");
    expect(whatsappNumber("+55 11 99999-0000")).toBe("5511999990000");
    expect(whatsappNumber("123")).toBeNull();
  });
  it("monta a mensagem sem itens zerados", () => {
    const msg = purchaseMessage("Mercadinho", [{ name: "Leite", unit: "un", qty: 24 }, { name: "Queijo", unit: "kg", qty: 1.5 }, { name: "Pão", unit: "un", qty: 0 }]);
    expect(msg).toContain("• Leite: 24 un");
    expect(msg).toContain("• Queijo: 1,5 kg");
    expect(msg).not.toContain("Pão");
    expect(whatsappLink(null, "oi")).toBe("https://wa.me/?text=oi");
  });
});
