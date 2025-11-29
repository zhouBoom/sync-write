import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Mock document storage
const documents: Record<string, { id: string; title: string; content: string; userId: string }> = {
  'demo': {
    id: 'demo',
    title: '示例文档',
    content: '<p>欢迎使用 SyncWrite 协作编辑器！</p><p>这是一个示例文档，您可以与他人实时协作编辑。</p>',
    userId: '1'
  }
};

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'No authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    // Get document
    const { id } = await params;
    const document = documents[id];
    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Check if user has access (in a real app, you should check permissions)
    // For demo purposes, we'll allow any authenticated user to access the demo document
    if (id === 'demo' || document.userId === decoded.id) {
      return NextResponse.json(document);
    } else {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'No authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'No token provided' }, { status: 401 });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    // Get document
    const { id } = await params;
    const document = documents[id];
    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Check if user has access (in a real app, you should check permissions)
    if (id === 'demo' || document.userId === decoded.id) {
      const { title, content } = await request.json();

      // Update document
      documents[id] = {
        ...document,
        title,
        content
      };

      return NextResponse.json({ message: 'Document saved successfully' });
    } else {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}
