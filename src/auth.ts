import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

// Auth.js v5 — reads AUTH_SECRET, AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from .env
export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [Google],
  pages: {
    signIn: "/login",
  },
});
