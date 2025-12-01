import { NextRequest, NextResponse } from 'next/server';

// 权限申请记录接口
interface PermissionRequest {
  id: string;
  documentId: string;
  requesterId: string;
  requesterName: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt?: string;
}

// 模拟权限申请存储
let permissionRequests: PermissionRequest[] = [];

// 生成唯一ID
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
};

// GET: 获取权限申请列表
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // 从token中提取用户信息（简化版，实际应该验证token）
    // 这里假设token中包含用户ID
    const userId = token.split('.')[0]; // 简化处理
    
    // 获取查询参数
    const documentId = request.nextUrl.searchParams.get('documentId');
    const status = request.nextUrl.searchParams.get('status') as 'pending' | 'approved' | 'rejected';
    
    // 过滤申请
    let filteredRequests = permissionRequests;
    
    if (documentId) {
      filteredRequests = filteredRequests.filter(req => req.documentId === documentId);
    }
    
    if (status) {
      filteredRequests = filteredRequests.filter(req => req.status === status);
    }
    
    return NextResponse.json({ requests: filteredRequests });
  } catch (error) {
    console.error('获取权限申请失败:', error);
    return NextResponse.json({ error: '获取权限申请失败' }, { status: 500 });
  }
}

// POST: 创建权限申请
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // 从token中提取用户信息（简化版，实际应该验证token）
    // 这里先获取用户信息
    const userResponse = await fetch('http://localhost:3004/api/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    
    if (!userResponse.ok) {
      return NextResponse.json({ error: '用户信息获取失败' }, { status: 401 });
    }
    
    const userData = await userResponse.json();
    const { userId, username } = userData;

    const { documentId, reason } = await request.json();
    
    // 验证必要字段
    if (!documentId || !reason) {
      return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
    }

    // 检查是否已经有待处理的申请
    const existingPendingRequest = permissionRequests.find(
      req => req.documentId === documentId && 
             req.requesterId === userId && 
             req.status === 'pending'
    );
    
    if (existingPendingRequest) {
      return NextResponse.json({ error: '您已经提交了申请，请等待处理' }, { status: 400 });
    }

    // 创建新的权限申请
    const newRequest: PermissionRequest = {
      id: generateId(),
      documentId,
      requesterId: userId,
      requesterName: username,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // 保存申请
    permissionRequests.push(newRequest);

    // 实际项目中，这里可以添加通知文档所有者的逻辑
    
    return NextResponse.json({ 
      message: '权限申请已提交', 
      request: newRequest 
    }, { status: 201 });
  } catch (error) {
    console.error('提交权限申请失败:', error);
    return NextResponse.json({ error: '提交权限申请失败' }, { status: 500 });
  }
}

// PUT: 更新权限申请状态（如审批或拒绝）
export async function PUT(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const { requestId, status } = await request.json();
    
    // 验证必要字段
    if (!requestId || !status || !['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: '无效的请求参数' }, { status: 400 });
    }

    // 查找申请
    const requestIndex = permissionRequests.findIndex(req => req.id === requestId);
    
    if (requestIndex === -1) {
      return NextResponse.json({ error: '权限申请不存在' }, { status: 404 });
    }

    // 更新申请状态
    permissionRequests[requestIndex] = {
      ...permissionRequests[requestIndex],
      status: status as 'approved' | 'rejected',
      updatedAt: new Date().toISOString(),
    };

    // 实际项目中，如果权限被批准，这里应该添加用户到文档协作者的逻辑
    
    return NextResponse.json({ 
      message: '权限申请已更新', 
      request: permissionRequests[requestIndex] 
    });
  } catch (error) {
    console.error('更新权限申请失败:', error);
    return NextResponse.json({ error: '更新权限申请失败' }, { status: 500 });
  }
}