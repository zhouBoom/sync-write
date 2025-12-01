'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
  owner: string;
  deletedAt?: string; // 新增删除时间字段
}

interface User {
  id: string;
  username: string;
}

export default function RecyclePage() {
  const router = useRouter();
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [deletedDocuments, setDeletedDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  // 检查登录状态
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (!savedToken) {
      router.push('/auth/login');
      return;
    }
    setToken(savedToken);
    fetchUserInfo(savedToken);
  }, [router]);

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

  // 获取已删除的文档
  useEffect(() => {
    if (!token || !user) return;

    const fetchDeletedDocuments = async () => {
      try {
        setLoading(true);
        // 注意：这里需要根据实际的API端点进行调整
        // 目前的文档存储模块还没有实现删除和回收站功能
        // 这里只是一个示例，需要根据实际情况进行修改
        const response = await fetch('/api/documents/recycle', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          // 按删除时间排序，最近删除的在前
          data.documents.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());
          setDeletedDocuments(data.documents);
        } else {
          const errorData = await response.json();
          setError(errorData.error || '获取回收站文档失败');
        }
      } catch (error) {
        console.error('获取回收站文档失败:', error);
        setError('网络错误，无法获取回收站文档');
      } finally {
        setLoading(false);
      }
    };

    fetchDeletedDocuments();
  }, [token, user]);

  // 恢复文档
  const handleRestoreDocument = async (id: string) => {
    if (!token) return;

    try {
      const response = await fetch(`/api/documents/recycle/${id}/restore`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        // 恢复成功后，刷新回收站列表
        setDeletedDocuments(deletedDocuments.filter(doc => doc.id !== id));
        alert('文档恢复成功');
      } else {
        const errorData = await response.json();
        alert(errorData.error || '恢复文档失败');
      }
    } catch (error) {
      console.error('恢复文档失败:', error);
      alert('恢复文档失败，请检查网络连接');
    }
  };

  // 永久删除文档
  const handlePermanentDelete = async (id: string) => {
    if (!confirm('确定要永久删除此文档吗？此操作不可恢复。')) {
      return;
    }

    if (!token) return;

    try {
      const response = await fetch(`/api/documents/recycle/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        // 永久删除成功后，刷新回收站列表
        setDeletedDocuments(deletedDocuments.filter(doc => doc.id !== id));
        alert('文档已永久删除');
      } else {
        const errorData = await response.json();
        alert(errorData.error || '永久删除文档失败');
      }
    } catch (error) {
      console.error('永久删除文档失败:', error);
      alert('永久删除文档失败，请检查网络连接');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载回收站文档中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">加载回收站失败</h2>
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
              <h1 className="text-2xl font-bold text-gray-900 mr-4">SyncWrite</h1>
              <span className="text-gray-500">|</span>
              <span className="ml-4 text-gray-700">回收站</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600 text-sm">
                欢迎, {user.username}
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

      {/* 主要内容区域 */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">回收站文档</h3>
            <p className="mt-1 text-sm text-gray-500">
              已删除的文档将在此处保留30天，之后会自动永久删除
            </p>
          </div>
          <div className="border-t border-gray-200">
            {deletedDocuments.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-6xl mb-4">🗑️</div>
                <h3 className="text-lg font-medium text-gray-900">回收站是空的</h3>
                <p className="mt-2 text-gray-600">
                  没有已删除的文档
                </p>
              </div>
            ) : (
              <div className="flow-root">
                <ul role="list" className="divide-y divide-gray-200">
                  {deletedDocuments.map((doc) => (
                    <li key={doc.id} className="py-4 sm:py-5 sm:px-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="flex-shrink-0">
                            <div className="w-12 h-12 bg-gray-100 rounded-md flex items-center justify-center">
                              <span className="text-gray-600 text-xl">📄</span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <h4 className="text-lg font-medium text-gray-900">
                              {doc.title}
                            </h4>
                            <p className="text-sm text-gray-500">
                              最后修改: {new Date(doc.lastModified).toLocaleString()}
                            </p>
                            <p className="text-sm text-gray-500">
                              删除时间: {new Date(doc.deletedAt || '').toLocaleString()}
                            </p>
                            <p className="text-sm text-gray-500">
                              所有者: {doc.owner}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => handleRestoreDocument(doc.id)}
                            className="text-green-600 hover:text-green-700 px-3 py-2 rounded-md text-sm font-medium"
                          >
                            恢复
                          </button>
                          <button
                            onClick={() => handlePermanentDelete(doc.id)}
                            className="text-red-600 hover:text-red-700 px-3 py-2 rounded-md text-sm font-medium"
                          >
                            永久删除
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}