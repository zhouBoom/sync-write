import { prisma } from './prisma';
import { compare, hash } from 'bcryptjs';
import type { User } from '@prisma/client';

export async function authenticate(
  email: string,
  password: string
): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.password) return null;

  const isValid = await compare(password, user.password);
  if (!isValid) return null;

  return user;
}

export async function createUser(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const hashedPassword = await hash(password, 12);

  return prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
    },
  });
}
