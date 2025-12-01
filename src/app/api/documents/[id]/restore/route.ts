import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// Restore document from trash
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { id } = await params;
    const document = documentStorage.getDocument(id);

    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 从回收站恢复文档
    const restoredDocument = documentStorage.restoreFromTrash(id, decoded.username);

    return NextResponse.json({ 
      message: '文档已从回收站恢复',
      document: restoredDocument
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '恢复失败' }, { status: 500 });
  }
}