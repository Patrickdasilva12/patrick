import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { signUpSchema, type SignUpInput } from "@/lib/validators";

export class EmailInUseError extends Error {
  constructor() {
    super("Já existe uma conta com este e-mail");
  }
}

export async function registerUser(input: SignUpInput) {
  const data = signUpSchema.parse(input);
  const existing = await db.user.findUnique({ where: { email: data.email } });
  if (existing) throw new EmailInUseError();

  return db.user.create({
    data: { name: data.name, email: data.email, passwordHash: await hashPassword(data.password) },
    select: { id: true, email: true, name: true },
  });
}

/** Usado pelo provider Credentials. Retorna null se e-mail/senha não baterem. */
export async function authenticate(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user?.passwordHash) return null; // conta só com Google ou inexistente
  const ok = await verifyPassword(password, user.passwordHash);
  return ok ? { id: user.id, email: user.email, name: user.name, image: user.image } : null;
}
