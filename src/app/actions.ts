'use server';

import { auth } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export interface SubmitResultResponse {
  success: boolean;
  error?: string;
  data?: any;
}

export async function submitNewResult(
  score: number,
  latencyMs: number
): Promise<SubmitResultResponse> {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return {
        success: false,
        error: 'Unauthorized - Please log in to submit results',
      };
    }

    // 验证输入数据
    if (typeof score !== 'number' || score < 0 || score > 100) {
      return {
        success: false,
        error: 'Invalid score - must be a number between 0 and 100',
      };
    }

    if (typeof latencyMs !== 'number' || latencyMs < 0) {
      return {
        success: false,
        error: 'Invalid latency - must be a non-negative number',
      };
    }

    // 创建评测结果
    const result = await prisma.evalResult.create({
      data: {
        score,
        latencyMs,
        userId: session.user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Error submitting result:', error);
    return {
      success: false,
      error: 'Internal server error - please try again later',
    };
  }
}
