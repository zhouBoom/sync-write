'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckIcon, XMarkIcon, ClockIcon } from '@heroicons/react/24/outline';

interface PermissionRequest {
  id: string;
  documentId: string;
  requesterId: string;
  requesterUsername: string;
  ownerUsername: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt?: string;
}

interface User {
  id: string;
  username: string;
}

export default function PermissionApprovalPage() {
  const router = useRouter();
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [requests, setRequests] = useState<PermissionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  // Check login status
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (!savedToken) {
      router.push('/auth/login');
      return;
    }
    setToken(savedToken);
    fetchUserInfo(savedToken);
  }, [router]);

  // Fetch user info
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
      } else {
        localStorage.removeItem('token');
        router.push('/auth/login');
      }
    } catch (error) {
      console.error('获取用户信息失败:', error);
      localStorage.removeItem('token');
      router.push('/auth/login');
    }
  };

  // Fetch permission requests
  useEffect(() => {
    if (!token || !user) return;

    const fetchRequests = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/permission-requests', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          // Sort by pending first, then by time
          const sortedRequests = data.requests.sort((a: PermissionRequest, b: PermissionRequest) => {
            if (a.status === 'pending' && b.status !== 'pending') return -1;
            if (a.status !== 'pending' && b.status === 'pending') return 1;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });
          setRequests(sortedRequests);
        } else {
          const errorData = await response.json();
          setError(errorData.error || '获取权限申请失败');
        }
      } catch (error) {
        console.error('获取权限申请失败:', error);
        setError('网络错误，无法获取权限申请');
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, [token, user]);

  // Handle approve request
  const handleApprove = async (requestId: string) => {
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      const response = await fetch('/api/permission-requests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: requestId,
          status: 'approved',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setRequests(prev => prev.map(req => req.id === requestId ? data.request : req));
        alert('已同意该权限申请');
      } else {
        const errorData = await response.json();
        alert(errorData.error || '操作失败');
      }
    } catch (error) {
      console.error('同意权限申请失败:', error);
      alert('网络错误，操作失败');
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  // Handle reject request
  const handleReject = async (requestId: string) => {
    if (!confirm('确定要拒绝该权限申请吗？')) return;
    
    setActionLoading(prev => ({ ...prev, [requestId]: true }));
    try {
      const response = await fetch('/api/permission-requests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: requestId,
          status: 'rejected',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setRequests(prev => prev.map(req => req.id === requestId ? data.request : req));
        alert('已拒绝该权限申请');
      } else {
        const errorData = await response.json();
        alert(errorData.error || '操作失败');
      }
    } catch (error) {
      console.error('拒绝权限申请失败:', error);
      alert('网络错误，操作失败');
    } finally {
      setActionLoading(prev => ({ ...prev, [requestId]: false }));
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <ClockIcon className="w-3.5 h-3.5 mr-1" />
            待处理
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckIcon className="w-3.5 h-3.5 mr-1" />
            已同意
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XMarkIcon className="w-3.5 h-3.5 mr-1" />
            已拒绝
          </span>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载权限申请中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">加载权限申请失败</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="flex space-x-4">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              重试
            </button>
            <button
              onClick={() => router.push('/')}
              className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mr-4">权限审批</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm sm:text-base text-gray-700">欢迎, {user.username}</span>
            </div>
          </div>
        </div>
      </nav>

      {/* 主内容区 */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {requests.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-6 sm:p-12 text-center">
            <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">暂无权限申请</h3>
            <p className="text-sm sm:text-base text-gray-500">目前还没有收到任何文档权限申请</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b">
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">收到的权限申请 ({requests.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">申请人</th>
                    <th scope="col" className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">文档</th>
                    <th scope="col" className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">申请理由</th>
                    <th scope="col" className="hidden md:table-cell px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">申请时间</th>
                    <th scope="col" className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                    <th scope="col" className="px-4 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {requests.map((request) => (
                    <tr key={request.id} className={request.status === 'pending' ? 'bg-blue-50/30' : ''}>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                        <div className="text-sm sm:text-base font-medium text-gray-900">{request.requesterUsername}</div>
                        <div className="text-xs text-gray-500 hidden sm:block">ID: {request.requesterId}</div>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                        <div className="text-sm sm:text-base text-gray-900">文档 #{request.documentId}</div>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="text-sm sm:text-base text-gray-900 max-w-xs sm:max-w-md line-clamp-2">{request.reason}</div>
                      </td>
                      <td className="hidden md:table-cell px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(request.createdAt)}
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                        {getStatusBadge(request.status)}
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-right text-sm font-medium">
                        {request.status === 'pending' ? (
                          <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-2">
                            <button
                              onClick={() => handleApprove(request.id)}
                              disabled={actionLoading[request.id]}
                              className="text-green-600 hover:text-green-900 bg-green-50 px-3 py-2 rounded-md hover:bg-green-100 transition-colors disabled:opacity-50 text-center"
                            >
                              {actionLoading[request.id] ? '处理中...' : '同意'}
                            </button>
                            <button
                              onClick={() => handleReject(request.id)}
                              disabled={actionLoading[request.id]}
                              className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-2 rounded-md hover:bg-red-100 transition-colors disabled:opacity-50 text-center"
                            >
                              {actionLoading[request.id] ? '处理中...' : '拒绝'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-500">已处理</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}