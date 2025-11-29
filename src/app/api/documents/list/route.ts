import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';

export async function GET(request: Request) {
  try {
    // 获取用户会话
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // 获取当前用户的所有文档
    const documents = await prisma.document.findMany({
      where: {
        OR: [
          { createdById: session.user.id },
          { collaborator: {
            some: {
              id: session.user.id
            }
          } }
        ]
      },
      orderBy: {
        lastModified: 'desc'
      },
      include: {
        createdBy: {
          select: {
            username: true
          }
        },
        collaborator: {
          select: {
            id: true,
            username: true
          }
        }
      }
    });

    // 转换协作者信息
    const formattedDocuments = documents.map((doc: any) => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      lastModified: doc.lastModified,
      createdAt: doc.createdAt,
      collaborators: doc.collaborator.map((collab: { id: string; username: string }) => collab.username)
    }));

    return NextResponse.json(formattedDocuments);
  } catch (error) {
    console.error('获取文档列表失败:', error);
    return NextResponse.json({ error: '获取文档列表失败' }, { status: 500 });
  }
}
