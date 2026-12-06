import { describe, expect, it } from "vitest";
import { addDays, daysUntil, expiryLevel, formatDateBR, todayInTz } from "./dates";

const today = new Date("2026-12-06T00:00:00.000Z");

describe("dates", () => {
  it("todayInTz usa o fuso de São Paulo (01:00 UTC ainda é o dia anterior)", () => {
    expect(todayInTz("America/Sao_Paulo", new Date("2026-12-07T01:00:00Z")).toISOString()).toBe("2026-12-06T00:00:00.000Z");
  });

  it("daysUntil conta dias inteiros", () => {
    expect(daysUntil(addDays(today, 7), today)).toBe(7);
    expect(daysUntil(today, today)).toBe(0);
    expect(daysUntil(addDays(today, -1), today)).toBe(-1);
  });

  it("expiryLevel classifica as faixas de cor", () => {
    expect(expiryLevel(null, today)).toBe("none");
    expect(expiryLevel(addDays(today, -1), today)).toBe("expired");
    expect(expiryLevel(addDays(today, 0), today)).toBe("critical");
    expect(expiryLevel(addDays(today, 7), today)).toBe("critical");
    expect(expiryLevel(addDays(today, 8), today)).toBe("warning");
    expect(expiryLevel(addDays(today, 30), today)).toBe("attention");
    expect(expiryLevel(addDays(today, 31), today)).toBe("ok");
  });

  it("formatDateBR não desloca o dia", () => {
    expect(formatDateBR(new Date("2026-12-31T00:00:00Z"))).toBe("31/12/2026");
  });
});

describe("startOfMonthInTz", () => {
  it("1º do mês à meia-noite em São Paulo = 03:00 UTC", async () => {
    const { startOfMonthInTz } = await import("./dates");
    expect(startOfMonthInTz("America/Sao_Paulo", new Date("2026-12-15T12:00:00Z")).toISOString()).toBe("2026-12-01T03:00:00.000Z");
    // 01/12 às 01:00 UTC ainda é 30/11 em SP -> mês de novembro
    expect(startOfMonthInTz("America/Sao_Paulo", new Date("2026-12-01T01:00:00Z")).toISOString()).toBe("2026-11-01T03:00:00.000Z");
  });
});
