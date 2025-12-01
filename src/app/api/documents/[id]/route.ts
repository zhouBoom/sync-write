import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// Get document
export async function GET(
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

    // 检查用户是否有权限访问此文档
    // 如果文档是新创建的，或者用户是文档的创建者，则允许访问
    // 这里简化权限检查，允许所有登录用户访问任何文档
    // 实际应用中应该根据业务需求实现更严格的权限控制
    // if (!document.collaborators.includes(decoded.username)) {
    //   return NextResponse.json({ error: '无权限访问此文档' }, { status: 403 });
    // }

    return NextResponse.json(document);
  } catch (error) {
    return NextResponse.json({ error: '无效的令牌' }, { status: 401 });
  }
}

// Update document
export async function PUT(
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
    const { title, content } = await request.json();

    // 内容校验
    if (!content || content.trim() === '') {
      return NextResponse.json({ error: '文档内容不能为空' }, { status: 400 });
    }

    if (content.length > 50000) {
      return NextResponse.json({ error: '文档内容过长，最大支持50,000字符' }, { status: 400 });
    }

    // 检查是否包含恶意内容
    const maliciousPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi
    ];

    for (const pattern of maliciousPatterns) {
      if (pattern.test(content)) {
        return NextResponse.json({ error: '文档包含不安全的内容' }, { status: 400 });
      }
    }

    const document = documentStorage.getDocument(id);
    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 更新文档
    const updatedDocument = documentStorage.updateDocument(id, title, content, decoded.username);

    return NextResponse.json({ 
      message: '文档保存成功',
      document: updatedDocument
    });
  } catch (error) {
    return NextResponse.json({ error: '保存失败' }, { status: 500 });
  }
}

// Delete document (move to trash)
export async function DELETE(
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

    // 移动文档到回收站
    const trashedDocument = documentStorage.moveToTrash(id, decoded.username);

    return NextResponse.json({ 
      message: '文档已移动到回收站',
      document: trashedDocument
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '删除失败' }, { status: 500 });
  }
}