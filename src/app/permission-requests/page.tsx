'use client';

import { useState, useEffect } from 'react';
import { PermissionRequest } from '@/lib/permission-requests';

// 状态显示文本映射
const statusTextMap = {
  pending: '待处理',
  approved: '已同意',
  rejected: '已拒绝',
};

// 状态显示样式映射
const statusStyleMap = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function PermissionRequestsPage() {
  const [requests, setRequests] = useState<PermissionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string; username: string } | null>(null);

  // 加载用户信息
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserInfo(token);
    }
  }, []);

  // 获取用户信息
  const fetchUserInfo = async (token: string) => {
    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      }
    } catch (error) {
      console.error('获取用户信息失败:', error);
    }
  };

  // 加载权限申请数据
  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const token = localStorage.getItem('token');
        console.log('localStorage中的token:', token);

        const response = await fetch('/api/permission-requests', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.log('API返回的错误:', errorData);
          throw new Error(errorData.error || '获取权限申请失败');
        }

        const data = await response.json();
        setRequests(data.requests);
      } catch (err) {
        setError(err instanceof Error ? err.message : '获取权限申请失败');
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, []);

  // 处理权限申请状态更新
  const handleUpdateRequestStatus = async (requestId: string, status: 'approved' | 'rejected') => {
    try {
      setUpdatingRequestId(requestId);

      const response = await fetch('/api/permission-requests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ id: requestId, status }),
      });

      if (!response.ok) {
        throw new Error('更新权限申请状态失败');
      }

      const data = await response.json();

      // 更新本地状态
      setRequests(requests.map(request => 
        request.id === requestId ? data.request : request
      ));
    } catch (err) {
      alert(err instanceof Error ? err.message : '更新权限申请状态失败');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  // 格式化日期
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* 顶部导航栏 */}
        <nav className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <h1 className="text-2xl font-bold text-gray-900 mr-4">SyncWrite</h1>
                <span className="text-gray-500">|</span>
                <span className="ml-4 text-gray-700">权限审批</span>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-gray-600 text-sm">
                  欢迎, {user?.username || ''}
                </span>
                <button
                  onClick={() => router.push('/')}
                  className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                >
                  返回首页
                </button>
              </div>
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* 顶部导航栏 */}
        <nav className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <h1 className="text-2xl font-bold text-gray-900 mr-4">SyncWrite</h1>
                <span className="text-gray-500">|</span>
                <span className="ml-4 text-gray-700">权限审批</span>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-gray-600 text-sm">
                  欢迎, {user?.username || ''}
                </span>
                <button
                  onClick={() => router.push('/')}
                  className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                >
                  返回首页
                </button>
              </div>
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-700">{error}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900 mr-4">SyncWrite</h1>
              <span className="text-gray-500">|</span>
              <span className="ml-4 text-gray-700">权限审批</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600 text-sm">
                欢迎, {user?.username || ''}
              </span>
              <button
                onClick={() => router.push('/')}
                className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
              >
                返回首页
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">权限审批</h1>
          <p className="mt-2 text-gray-600">管理文档权限申请</p>
        </div>

        {/* 权限申请列表 */}
        {requests.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <p className="text-gray-500">暂无权限申请</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div key={request.id} className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">{request.requesterUsername}</h3>
                    <p className="mt-1 text-gray-600">申请访问文档：{request.documentId}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusStyleMap[request.status]}`}>
                    {statusTextMap[request.status]}
                  </span>
                </div>

                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-1">申请理由</h4>
                  <p className="text-gray-600">{request.reason}</p>
                </div>

                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500">申请时间：{formatDate(request.createdAt)}</p>

                  {/* 操作按钮 */}
                  {request.status === 'pending' && (
                    <div className="flex space-x-3">
                      <button
                        onClick={() => handleUpdateRequestStatus(request.id, 'approved')}
                        disabled={updatingRequestId === request.id}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {updatingRequestId === request.id ? '处理中...' : '同意'}
                      </button>
                      <button
                        onClick={() => handleUpdateRequestStatus(request.id, 'rejected')}
                        disabled={updatingRequestId === request.id}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {updatingRequestId === request.id ? '处理中...' : '拒绝'}
                      </button>
                    </div>
                  )}

                  {/* 已处理的申请显示更新时间 */}
                  {request.status !== 'pending' && request.updatedAt && (
                    <p className="text-sm text-gray-500">处理时间：{formatDate(request.updatedAt)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
