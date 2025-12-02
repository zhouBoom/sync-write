import { NextResponse } from 'next/server';
import { permissionRequestStorage } from '@/lib/permission-requests';
import { documentStorage } from '@/lib/document-storage';
import jwt from 'jsonwebtoken';

// 辅助函数：验证JWT并获取用户信息
async function getUserFromToken(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return null;
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return null;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { id: string; username: string };
    return decoded;
  } catch (error) {
    console.error('验证token失败:', error);
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { documentId, reason } = await request.json();
    if (!documentId || !reason) {
      return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
    }

    // 检查文档是否存在
    const document = documentStorage.getDocument(documentId);
    if (!document) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    // 检查用户是否已经是协作者
    if (document.collaborators.includes(user.username)) {
      return NextResponse.json({ error: '您已经是该文档的协作者' }, { status: 400 });
    }

    // 创建权限申请
    const requestRecord = permissionRequestStorage.createPermissionRequest(
      documentId,
      user.id,
      user.username,
      document.collaborators[0], // 假设第一个协作者是所有者
      reason
    );

    return NextResponse.json({ success: true, request: requestRecord }, { status: 201 });
  } catch (error) {
    console.error('创建权限申请失败:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const user = await getUserFromToken(request);

    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get('documentId');

    if (documentId) {
      // 获取特定文档的权限申请
      const requests = permissionRequestStorage.getPermissionRequestsByDocumentId(documentId);
      return NextResponse.json({ requests }, { status: 200 });
    } else if (user) {
      // 获取当前用户收到的权限申请
      const requests = permissionRequestStorage.getPermissionRequestsByOwnerUsername(user.username);
      return NextResponse.json({ requests }, { status: 200 });
    } else {
      // 如果没有用户信息，返回空列表
      return NextResponse.json({ requests: [] }, { status: 200 });
    }
  } catch (error) {
    console.error('获取权限申请失败:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { id, status } = await request.json();
    if (!id || !status || !['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: '缺少必要参数或参数无效' }, { status: 400 });
    }

    // 更新权限申请状态
    const updatedRequest = permissionRequestStorage.updatePermissionRequestStatus(id, status as 'approved' | 'rejected');
    if (!updatedRequest) {
      return NextResponse.json({ error: '权限申请不存在' }, { status: 404 });
    }

    // 检查用户是否有权限处理该申请
    if (updatedRequest.ownerUsername !== user.username) {
      return NextResponse.json({ error: '您无权处理此申请' }, { status: 403 });
    }

    // 如果同意申请，将用户添加到文档协作者中
    if (status === 'approved') {
      const document = documentStorage.getDocument(updatedRequest.documentId);
      if (document && !document.collaborators.includes(updatedRequest.requesterUsername)) {
        document.collaborators.push(updatedRequest.requesterUsername);
        documentStorage.updateDocument(updatedRequest.documentId, document.title, document.content, user.username);
      }
    }

    return NextResponse.json({ success: true, request: updatedRequest }, { status: 200 });
  } catch (error) {
    console.error('更新权限申请状态失败:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
