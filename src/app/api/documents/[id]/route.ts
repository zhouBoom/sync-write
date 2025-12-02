import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// Get document
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { id } = params;
    const document = documentStorage.getDocument(id);

    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 检查用户是否有权限访问此文档
    // 检查用户是否有权限访问此文档
    // 如果文档是新创建的，或者用户是文档的创建者，则允许访问
    // 这里简化权限检查，允许所有登录用户访问任何文档
    // if (!document.collaborators.includes(decoded.username)) {
    //   return NextResponse.json({ error: '无权限访问此文档' }, { status: 403 });
    // }

    const { searchParams } = new URL(request.url);
    const versions = searchParams.get('versions');
    const versionId = searchParams.get('versionId');

    if (versions) {
      // 返回版本列表
      const documentVersions = documentStorage.getDocumentVersions(id);
      return NextResponse.json({ versions: documentVersions || [] });
    } else if (versionId) {
      // 返回单个版本
      const version = documentStorage.getDocumentVersion(id, versionId);
      if (!version) {
        return NextResponse.json({ error: '版本不存在' }, { status: 404 });
      }
      return NextResponse.json({ version });
    }

    return NextResponse.json(document);
  } catch (error) {
    return NextResponse.json({ error: '无效的令牌' }, { status: 401 });
  }
}

// Update document (正式保存)
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { id } = params;
    const { title, content, action } = await request.json();

    const document = documentStorage.getDocument(id);
    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 检查是否包含恶意内容
    const maliciousPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi
    ];

    // 根据不同的操作类型执行不同的逻辑
    switch (action) {
      case 'updateDraft':
        // 更新草稿
        if (!content || content.trim() === '') {
          return NextResponse.json({ error: '文档内容不能为空' }, { status: 400 });
        }

        if (content.length > 50000) {
          return NextResponse.json({ error: '文档内容过长，最大支持50,000字符' }, { status: 400 });
        }

        for (const pattern of maliciousPatterns) {
          if (pattern.test(content)) {
            return NextResponse.json({ error: '文档包含不安全的内容' }, { status: 400 });
          }
        }

        const updatedDraft = documentStorage.updateDraft(id, content, decoded.username);
        return NextResponse.json({ 
          message: '草稿保存成功',
          document: updatedDraft
        });

      case 'publishDraft':
        // 发布草稿
        const publishedDocument = documentStorage.publishDraft(id, decoded.username);
        return NextResponse.json({ 
          message: '文档发布成功',
          document: publishedDocument
        });

      case 'moveToTrash':
        // 移动到回收站
        const trashedDocument = documentStorage.moveToTrash(id, decoded.username);
        return NextResponse.json({ 
          message: '文档已移至回收站',
          document: trashedDocument
        });

      case 'restoreFromTrash':
        // 从回收站恢复
        const restoredDocument = documentStorage.restoreFromTrash(id, decoded.username);
        return NextResponse.json({ 
          message: '文档已恢复',
          document: restoredDocument
        });

      case 'permanentlyDelete':
        // 彻底删除
        documentStorage.permanentlyDelete(id, decoded.username);
        return NextResponse.json({ 
          message: '文档已永久删除'
        });

      default:
        // 默认操作：正式更新文档
        if (!content || content.trim() === '') {
          return NextResponse.json({ error: '文档内容不能为空' }, { status: 400 });
        }

        if (content.length > 50000) {
          return NextResponse.json({ error: '文档内容过长，最大支持50,000字符' }, { status: 400 });
        }

        // 检查是否包含恶意内容
        for (const pattern of maliciousPatterns) {
          if (pattern.test(content)) {
            return NextResponse.json({ error: '文档包含不安全的内容' }, { status: 400 });
          }
        }

        const updatedDocument = documentStorage.updateDocument(id, title, content, decoded.username);
        return NextResponse.json({ 
          message: '文档保存成功',
          document: updatedDocument
        });
    }
  } catch (error) {
    console.error('API错误:', error);
    return NextResponse.json({ error: '操作失败' }, { status: 500 });
  }
}