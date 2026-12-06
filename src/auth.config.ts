import type { NextAuthConfig } from "next-auth";

// Configuração "leve" (sem Prisma), usada também no middleware (Edge).
export const PUBLIC_PATHS = ["/", "/login", "/cadastro"];

export const authConfig = {
  pages: { signIn: "/login" },
  // Confia no cabeçalho Host (necessário fora da Vercel, ex.: npm start, Docker, VPS)
  trustHost: true,
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isPublic = PUBLIC_PATHS.includes(nextUrl.pathname) || nextUrl.pathname.startsWith("/api/");
      if (isPublic) return true;
      return !!auth?.user; // false => redireciona para /login
    },
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
