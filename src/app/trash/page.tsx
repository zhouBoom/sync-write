'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
  deletedAt?: string;
}

interface User {
  id: string;
  username: string;
}

export default function TrashPage() {
  const router = useRouter();
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [deletedDocuments, setDeletedDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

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

  // Toggle sidebar collapse
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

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

  // Fetch deleted documents
  useEffect(() => {
    if (!token || !user) return;

    const fetchDeletedDocuments = async () => {
      try {
        setLoading(true);
        // 注意：这里使用的是模拟接口，实际项目中需要创建对应的API端点
        const response = await fetch('/api/documents/trash', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          // Convert object to array
          const docsArray = Object.values(data.documents || []);
          // Sort by deleted time (newest first)
          docsArray.sort((a: Document, b: Document) => 
            new Date(b.deletedAt || 0).getTime() - new Date(a.deletedAt || 0).getTime()
          );
          setDeletedDocuments(docsArray);
        } else {
          // 如果接口不存在或返回错误，使用模拟数据
          // 实际项目中应该创建对应的API端点
          setDeletedDocuments([]);
        }
      } catch (error) {
        console.error('获取回收站文档失败:', error);
        setDeletedDocuments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDeletedDocuments();
  }, [token, user]);

  // Handle restore document
  const handleRestoreDocument = async (id: string) => {
    if (!token) return;

    try {
      // 注意：这里使用的是模拟接口，实际项目中需要创建对应的API端点
      const response = await fetch(`/api/documents/${id}/restore`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert('文档已恢复');
        // 刷新文档列表
        setDeletedDocuments(prev => prev.filter(doc => doc.id !== id));
      } else {
        alert('恢复失败，请重试');
      }
    } catch (error) {
      console.error('恢复文档失败:', error);
      alert('恢复失败，请检查网络连接');
    }
  };

  // Handle permanent delete
  const handlePermanentDelete = async (id: string) => {
    if (!confirm('确定要永久删除此文档吗？此操作不可撤销。')) return;

    if (!token) return;

    try {
      // 注意：这里使用的是模拟接口，实际项目中需要创建对应的API端点
      const response = await fetch(`/api/documents/${id}/delete-permanent`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        alert('文档已永久删除');
        // 刷新文档列表
        setDeletedDocuments(prev => prev.filter(doc => doc.id !== id));
      } else {
        alert('删除失败，请重试');
      }
    } catch (error) {
      console.error('永久删除文档失败:', error);
      alert('删除失败，请检查网络连接');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">加载中...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* 左侧菜单 */}
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        onToggleCollapse={toggleSidebar} 
      />

      {/* 主要内容区域 */}
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* 顶部导航栏 */}
        <nav className="bg-white shadow-sm border-b h-16 flex items-center px-4">
          <h1 className="text-2xl font-bold text-gray-900">回收站</h1>
        </nav>

        {/* 内容区 */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-6">
          <div className="bg-white rounded-lg shadow-sm">
            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
              <h3 className="text-lg leading-6 font-medium text-gray-900">已删除的文档</h3>
              <p className="mt-1 text-sm text-gray-500">
                您可以恢复或永久删除这些文档
              </p>
            </div>
            <div>
              {deletedDocuments.length === 0 ? (
                <div className="text-center py-16">
                  <div className="text-6xl mb-4">🗑️</div>
                  <h3 className="text-lg font-medium text-gray-900">回收站为空</h3>
                  <p className="mt-2 text-gray-600">
                    您删除的文档将会显示在这里
                  </p>
                </div>
              ) : (
                <div className="flow-root">
                    <ul role="list" className="divide-y divide-gray-200">
                      {deletedDocuments.map((doc) => (
                        <li key={doc.id} className="py-4 sm:py-5 sm:px-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="ml-4">
                              <h4 className="text-sm font-medium text-gray-900">
                                {doc.title}
                              </h4>
                              <div className="mt-1 flex items-center text-xs text-gray-500">
                                <span>删除时间: {doc.deletedAt ? new Date(doc.deletedAt).toLocaleString('zh-CN') : '未知'}</span>
                                <span className="mx-2">·</span>
                                <span>最后修改: {new Date(doc.lastModified).toLocaleString('zh-CN')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <button
                              onClick={() => handleRestoreDocument(doc.id)}
                              className="px-3 py-1 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                            >
                              恢复
                            </button>
                            <button
                              onClick={() => handlePermanentDelete(doc.id)}
                              className="px-3 py-1 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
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
    </div>
  );
}