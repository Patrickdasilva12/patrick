import type { MovementType } from "@prisma/client";

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  IN: "Entrada",
  OUT: "Saída",
  ADJUST: "Ajuste",
  LOSS: "Perda",
  TRANSFER: "Transferência",
};
