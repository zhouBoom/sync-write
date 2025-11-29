import { NextResponse } from 'next/server';

// Mock document storage
const documents: { [key: string]: { id: string; title: string; content: string; updatedAt: string } } = {
  'demo': {
    id: 'demo',
    title: '示例文档',
    content: '<h1>欢迎使用 SyncWrite</h1><p>这是一个示例文档，您可以在此处开始编辑。</p>',
    updatedAt: new Date().toISOString()
  },
  'sample-document': {
    id: 'sample-document',
    title: '未命名文档',
    content: '',
    updatedAt: new Date().toISOString()
  }
};

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  if (documents[id]) {
    return NextResponse.json(documents[id]);
  } else {
    // If document doesn't exist, create a new one
    const newDocument = {
      id,
      title: '未命名文档',
      content: '',
      updatedAt: new Date().toISOString()
    };
    documents[id] = newDocument;
    return NextResponse.json(newDocument);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { title, content } = await request.json();
  
  // Validate content
  if (!content || content.length < 10) {
    return NextResponse.json({ error: '文档内容不能为空且至少需要10个字符' }, { status: 400 });
  }
  
  if (documents[id]) {
    documents[id] = {
      ...documents[id],
      title,
      content,
      updatedAt: new Date().toISOString()
    };
    return NextResponse.json(documents[id]);
  } else {
    return NextResponse.json({ error: '文档不存在' }, { status: 404 });
  }
}