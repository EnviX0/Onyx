import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import { z } from "zod";
import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const credentialsSchema = z.object({ email: z.string().email(), password: z.string().min(12) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/sign-in" },
  providers: [Credentials({
    credentials: { email: { type: "email" }, password: { type: "password" } },
    authorize: async (raw) => {
      const result = credentialsSchema.safeParse(raw);
      if (!result.success) return null;
      const user = await prisma.user.findUnique({ where: { email: result.data.email.toLowerCase() } });
      if (!user?.passwordHash || !(await compare(result.data.password, user.passwordHash))) return null;
      return { id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId };
    },
  })],
  callbacks: {
    jwt({ token, user }) {
      if (user) { token.role = user.role; token.organizationId = user.organizationId; }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!;
        session.user.role = token.role as UserRole;
        session.user.organizationId = typeof token.organizationId === "string" ? token.organizationId : null;
      }
      return session;
    },
  },
});
