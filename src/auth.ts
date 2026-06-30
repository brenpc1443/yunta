import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/features/auth/schema";

// Auth.js v5 — lee AUTH_SECRET, AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET del .env.
// Sin adapter => sesión JWT, requisito del proveedor Credentials (correo+contraseña).
export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google,
    Credentials({
      credentials: { email: {}, password: {} },
      // Verifica el correo+contraseña contra la tabla User (hash con bcrypt).
      authorize: async (credentials) => {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;

        // Nunca exponer el passwordHash en la sesión.
        return { id: user.id, email: user.email, name: user.name ?? null };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    // Garantiza que el correo viaje en el token y la sesión (getCurrentBusiness lo usa).
    jwt({ token, user }) {
      if (user) {
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    session({ session, token }) {
      if (token.email) session.user.email = token.email;
      if (session.user) session.user.name = token.name ?? session.user.name;
      return session;
    },
  },
});
