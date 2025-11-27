import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { PrismaClient } from './../../generated/prisma/client';

const prisma = new PrismaClient();

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        // 硬编码的演示账号
        if (credentials?.email === 'demo@example.com' && credentials?.password === 'password') {
          // 检查用户是否存在，如果不存在则创建
          let user = await prisma.user.findUnique({
            where: { email: credentials.email },
          });

          if (!user) {
            user = await prisma.user.create({
              data: {
                email: credentials.email,
                name: 'Demo User',
              },
            });
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        }
        // 如果验证失败，返回null
        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // 当用户登录时，将userId注入到token中
      if (user) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      // 将userId注入到session中
      if (session.user) {
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/login',
  },
};
