import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { documentStorage } from '@/lib/document-storage';

// 提交权限申请
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { documentId, reason } = await request.json();

    if (!documentId || !reason) {
      return NextResponse.json({ error: '缺少必要的参数' }, { status: 400 });
    }

    // 检查文档是否存在
    const document = documentStorage.getDocument(documentId);
    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 检查用户是否已经是协作者
    if (document.collaborators.includes(decoded.username)) {
      return NextResponse.json({ error: '您已经是该文档的协作者' }, { status: 400 });
    }

    // 提交权限申请
    const requestResult = documentStorage.requestPermission(documentId, decoded.username, reason);

    return NextResponse.json({ 
      message: '权限申请提交成功',
      request: requestResult
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return NextResponse.json({ error: '无效的令牌' }, { status: 401 });
    }
    return NextResponse.json({ error: '提交权限申请失败' }, { status: 500 });
  }
}

// 获取文档的权限申请列表
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const url = new URL(request.url);
    const documentId = url.searchParams.get('documentId');

    if (!documentId) {
      return NextResponse.json({ error: '缺少文档ID参数' }, { status: 400 });
    }

    // 检查文档是否存在
    const document = documentStorage.getDocument(documentId);
    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 检查用户是否有权限查看权限申请（只有文档所有者可以查看）
    if (document.owner !== decoded.username) {
      return NextResponse.json({ error: '无权限查看此文档的权限申请' }, { status: 403 });
    }

    // 获取权限申请列表
    const requests = documentStorage.getPermissionRequests(documentId);

    return NextResponse.json({ 
      requests,
      count: requests.length
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return NextResponse.json({ error: '无效的令牌' }, { status: 401 });
    }
    return NextResponse.json({ error: '获取权限申请列表失败' }, { status: 500 });
  }
}

// 处理权限申请（批准或拒绝）
export async function PUT(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };

    const { requestId, status } = await request.json();

    if (!requestId || !status || !['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: '缺少必要的参数或参数值无效' }, { status: 400 });
    }

    // 处理权限申请
    const requestResult = documentStorage.handlePermissionRequest(requestId, status as 'approved' | 'rejected');

    if (!requestResult) {
      return NextResponse.json({ error: '权限申请不存在' }, { status: 404 });
    }

    // 检查用户是否有权限处理此权限申请（只有文档所有者可以处理）
    const document = documentStorage.getDocument(requestResult.documentId);
    if (!document || document.owner !== decoded.username) {
      return NextResponse.json({ error: '无权限处理此权限申请' }, { status: 403 });
    }

    return NextResponse.json({ 
      message: `权限申请已${status === 'approved' ? '批准' : '拒绝'}`,
      request: requestResult
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return NextResponse.json({ error: '无效的令牌' }, { status: 401 });
    }
    return NextResponse.json({ error: '处理权限申请失败' }, { status: 500 });
  }
}