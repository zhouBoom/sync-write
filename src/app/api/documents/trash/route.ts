import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// Get trashed documents
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

    const trashedDocuments = documentStorage.getTrashedDocuments();

    return NextResponse.json({ 
      documents: trashedDocuments,
      count: Object.keys(trashedDocuments).length
    });
  } catch (error) {
    return NextResponse.json({ error: '无效的令牌' }, { status: 401 });
  }
}