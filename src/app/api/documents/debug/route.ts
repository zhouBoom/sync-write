import { NextResponse } from 'next/server';
import { documentStorage } from '@/lib/document-storage';

export async function GET() {
  try {
    const allDocs = documentStorage.getAllDocuments();
    return NextResponse.json({ 
      documents: allDocs,
      count: Object.keys(allDocs).length
    });
  } catch (error) {
    return NextResponse.json({ 
      error: '调试API错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}