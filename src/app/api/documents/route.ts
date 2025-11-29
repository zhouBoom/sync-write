import { NextRequest, NextResponse } from 'next/server';
import { documentStorage } from '@/lib/document-storage';

// GET /api/documents - 获取所有文档列表
export async function GET(request: NextRequest) {
  try {
    // 获取所有文档
    const documents = documentStorage.getAllDocuments();
    
    // 格式化响应数据
    const formattedDocuments = Object.values(documents).map(doc => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      createdAt: doc.createdAt || doc.lastModified,
      lastModified: doc.lastModified,
      collaborators: doc.collaborators || [],
      createdBy: doc.collaborators?.[0] || '未知用户',
      wordCount: doc.content ? doc.content.replace(/\s/g, '').length : 0,
    }));

    return NextResponse.json({
      success: true,
      documents: formattedDocuments,
      total: formattedDocuments.length,
    });
  } catch (error) {
    console.error('获取文档列表失败:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: '获取文档列表失败' 
      },
      { status: 500 }
    );
  }
}

// POST /api/documents - 创建新文档
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content = '' } = body;

    if (!title || !title.trim()) {
      return NextResponse.json(
        { 
          success: false, 
          error: '文档标题不能为空' 
        },
        { status: 400 }
      );
    }

    // 创建新文档
    const newDocument = documentStorage.createDocument(title.trim(), content);

    return NextResponse.json({
      success: true,
      document: newDocument,
      message: '文档创建成功',
    });
  } catch (error) {
    console.error('创建文档失败:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: '创建文档失败' 
      },
      { status: 500 }
    );
  }
}