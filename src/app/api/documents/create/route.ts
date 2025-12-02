import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// Create document
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { id, title, content } = await request.json();

    if (!id || !title) {
      return NextResponse.json({ error: '缺少必要的参数' }, { status: 400 });
    }

    // 创建新文档
    const document = documentStorage.createDocument(id, title, content || '<p>开始写作...</p>', decoded.username);

    console.log('文档创建成功:', document);
    console.log('所有文档:', documentStorage.getAllDocuments());

    return NextResponse.json({ 
      message: '文档创建成功',
      document
    });
  } catch (error) {
    console.error('创建文档时出错:', error);
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message || '创建失败' }, { status: 500 });
    }
    return NextResponse.json({ error: '创建失败' }, { status: 500 });
  }
}