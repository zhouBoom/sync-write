import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// Get deleted documents
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const deletedDocs = documentStorage.getDeletedDocuments();
    return NextResponse.json({ 
      documents: deletedDocs,
      count: Object.keys(deletedDocs).length
    });
  } catch (error) {
    return NextResponse.json({ error: '获取回收站文档失败' }, { status: 500 });
  }
}

// Restore document
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { documentId } = await request.json();

    if (!documentId) {
      return NextResponse.json({ error: '缺少文档ID' }, { status: 400 });
    }

    const document = documentStorage.getDocument(documentId);
    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 恢复文档
    const restoredDocument = documentStorage.restoreDocument(documentId, decoded.username);

    return NextResponse.json({ 
      message: '文档已恢复',
      document: restoredDocument
    });
  } catch (error) {
    return NextResponse.json({ error: '恢复文档失败' }, { status: 500 });
  }
}