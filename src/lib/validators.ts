import { z } from "zod";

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
