'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from './auth/auth';
import { PrismaClient } from './../generated/prisma/client';

const prisma = new PrismaClient();

export async function submitNewResult(score: number, latencyMs: number) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return { success: false, error: 'Unauthorized', status: 401 };
  }

  try {
    const evalResult = await prisma.evalResult.create({
      data: {
        score,
        latencyMs,
        userId: session.user.id,
      },
    });

    return { success: true, data: evalResult, status: 201 };
  } catch (error) {
    console.error('Error submitting eval result:', error);
    return { success: false, error: 'Internal Server Error', status: 500 };
  }
}
