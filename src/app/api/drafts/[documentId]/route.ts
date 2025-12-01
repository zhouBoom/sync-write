import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// Get draft for a document
export async function GET(
  request: Request,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { documentId } = await params;

    // 获取草稿
    const draft = documentStorage.getDraft(documentId, decoded.username);

    if (!draft) {
      return NextResponse.json({ error: '草稿不存在' }, { status: 404 });
    }

    return NextResponse.json(draft);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '获取草稿失败' }, { status: 500 });
  }
}

// Save draft for a document
export async function POST(
  request: Request,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { documentId } = await params;
    const { content } = await request.json();

    // 内容校验
    if (!content || content.trim() === '') {
      return NextResponse.json({ error: '草稿内容不能为空' }, { status: 400 });
    }

    if (content.length > 50000) {
      return NextResponse.json({ error: '草稿内容过长，最大支持50,000字符' }, { status: 400 });
    }

    // 检查是否包含恶意内容
    const maliciousPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi
    ];

    for (const pattern of maliciousPatterns) {
      if (pattern.test(content)) {
        return NextResponse.json({ error: '草稿包含不安全的内容' }, { status: 400 });
      }
    }

    // 保存草稿
    const draft = documentStorage.saveDraft(documentId, content, decoded.username);

    return NextResponse.json({ 
      message: '草稿保存成功',
      draft 
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '保存草稿失败' }, { status: 500 });
  }
}

// Delete draft for a document
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { documentId } = await params;

    // 删除草稿
    documentStorage.deleteDraft(documentId, decoded.username);

    return NextResponse.json({ 
      message: '草稿已删除' 
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '删除草稿失败' }, { status: 500 });
  }
}