import { z } from "zod";
import { parseDecimalInput } from "./format";

export const emailSchema = z
  .string({ error: "Informe o e-mail" })
  .trim()
  .toLowerCase()
  .pipe(z.email("E-mail inválido"));

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "Informe seu nome").max(80),
    email: emailSchema,
    password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres").max(72),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "As senhas não conferem",
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Informe a senha"),
});

export const organizationSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da empresa").max(80),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;

/** Estado retornado pelas Server Actions de formulário. */
export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

// ─────────────────────────── Produtos ───────────────────────────

const emptyToUndef = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

/** Número decimal vindo de formulário (aceita vírgula). */
export const decimalField = (msg = "Número inválido") =>
  z.preprocess(parseDecimalInput, z.number({ error: msg }).finite(msg));

export const UNITS = ["un", "kg", "g", "L", "ml", "cx", "pct", "fd", "dz", "m"] as const;

export const productSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do produto").max(120),
  barcode: z.preprocess(emptyToUndef, z.string().trim().max(64).regex(/^[0-9A-Za-z-]+$/, "Código inválido").optional()),
  category: z.preprocess(emptyToUndef, z.string().trim().max(60).optional()),
  unit: z.enum(UNITS, { error: "Unidade inválida" }).default("un"),
  minStock: decimalField().pipe(z.number().min(0, "Não pode ser negativo")).default(0),
  autoMinStock: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
  leadTimeDays: z.preprocess(emptyToUndef, z.coerce.number({ error: "Número inválido" }).int("Use dias inteiros").min(0).max(365).default(7)),
  supplierId: z.preprocess(emptyToUndef, z.string().optional()),
  newSupplierName: z.preprocess(emptyToUndef, z.string().trim().min(2).max(80).optional()),
});

export type ProductInput = z.infer<typeof productSchema>;

// ─────────────────────────── Movimentações ───────────────────────────

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .transform((v) => new Date(`${v}T00:00:00.000Z`))
  .refine((d) => !Number.isNaN(d.getTime()), "Data inválida");

const positiveQty = decimalField("Informe a quantidade").pipe(z.number().positive("A quantidade deve ser maior que zero").max(1e9));

export const entrySchema = z.object({
  productId: z.string({ error: "Escolha o produto" }).min(1, "Escolha o produto"),
  quantity: positiveQty,
  expiresAt: z.preprocess(emptyToUndef, dateOnly.optional()),
  unitCost: z.preprocess(emptyToUndef, decimalField("Custo inválido").pipe(z.number().min(0, "Custo inválido")).optional()),
  locationId: z.preprocess(emptyToUndef, z.string().optional()),
  code: z.preprocess(emptyToUndef, z.string().trim().max(60).optional()),
  reason: z.preprocess(emptyToUndef, z.string().trim().max(200).optional()),
});

export const EXIT_KINDS = ["OUT", "LOSS"] as const;

export const exitSchema = z.object({
  productId: z.string({ error: "Escolha o produto" }).min(1, "Escolha o produto"),
  quantity: positiveQty,
  kind: z.enum(EXIT_KINDS).default("OUT"),
  reason: z.preprocess(emptyToUndef, z.string().trim().max(200).optional()),
});

export type EntryInput = z.input<typeof entrySchema>;
export type ExitInput = z.input<typeof exitSchema>;
