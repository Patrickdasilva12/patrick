// Funções puras da lista de compras (sem banco)
import { formatQty } from "@/lib/format";

export type PurchaseItem = {
  productId: string;
  name: string;
  unit: string;
  stock: number;
  minStock: number;
  suggested: number;
  unitCost: number | null;
};

/** Telefone no formato do wa.me: só dígitos, com 55 (Brasil) quando faltar. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  return digits.length <= 11 ? `55${digits}` : digits;
}

export function purchaseMessage(orgName: string, items: { name: string; unit: string; qty: number }[]) {
  const lines = items.filter((i) => i.qty > 0).map((i) => `• ${i.name}: ${formatQty(i.qty, i.unit)}`);
  return [`Olá! Pedido de ${orgName}:`, "", ...lines, "", "Obrigado!"].join("\n");
}

export function whatsappLink(phone: string | null | undefined, text: string) {
  const n = whatsappNumber(phone);
  return `https://wa.me/${n ?? ""}?text=${encodeURIComponent(text)}`;
}
