'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import PermissionRequestModal from '@/components/PermissionRequestModal';

interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
}

interface User {
  id: string;
  username: string;
}

export default function DocumentsPage() {
  const router = useRouter();
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  // Fetch user info
  const fetchUserInfo = useCallback(async (token: string) => {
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
  }, [router, setUser]);

  // Check login status
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (!savedToken) {
      router.push('/auth/login');
      return;
    }
    setToken(savedToken);
    fetchUserInfo(savedToken);
  }, [router, fetchUserInfo]);

  // Fetch documents
  useEffect(() => {
    if (!token || !user) return;

    const fetchDocuments = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/documents/debug', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          // Convert object to array
          const docsArray = Object.values(data.documents);
          // 过滤出活动文档（未删除的）
          const activeDocs = docsArray.filter(doc => doc.status === 'active');
          // Sort by last modified
          activeDocs.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
          setDocuments(activeDocs);
        } else {
          const errorData = await response.json();
          setError(errorData.error || '获取文档列表失败');
        }
      } catch (error) {
        console.error('获取文档列表失败:', error);
        setError('网络错误，无法获取文档列表');
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, [token, user]);

  // Handle edit document
  const handleEditDocument = (doc: Document) => {
    // 检查用户是否是协作者
    if (doc.collaborators.includes(user?.username || '')) {
      router.push(`/doc/${doc.id}`);
    } else {
      // 不是协作者，弹出权限申请弹窗
      setSelectedDocument(doc);
      setIsModalOpen(true);
    }
  };

  // Handle view document
  const handleViewDocument = (id: string) => {
    router.push(`/doc/${id}?view=1`);
  };

  // Handle delete document (move to trash)
  const handleDeleteDocument = async (id: string) => {
    // 使用更可靠的方式确认删除操作
    const userConfirmed = window.confirm('确定要删除此文档吗？删除后可以在回收站中恢复。');
    
    if (!userConfirmed) {
      return;
    }

    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'moveToTrash'
        }),
      });

      if (response.ok) {
        // 重新加载文档列表
        window.location.reload();
      } else {
        const errorData = await response.json();
        alert(`删除失败: ${errorData.error}`);
      }
    } catch (error) {
      console.error('删除文档失败:', error);
      alert('删除失败，请检查网络连接');
    }
  };

  // Handle permission request submission
  const handlePermissionRequestSubmit = async (reason: string) => {
    if (!selectedDocument || !user) return;

    try {
      const response = await fetch('/api/permission-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          documentId: selectedDocument.id,
          reason,
        }),
      });

      if (response.ok) {
        alert('权限申请已提交，请等待文档所有者批准');
      } else {
        const errorData = await response.json();
        alert(errorData.error || '申请提交失败');
      }
    } catch (error) {
      console.error('提交权限申请失败:', error);
      alert('网络错误，申请提交失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载文档列表中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">加载文档列表失败</h2>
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
    <>
      <PermissionRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handlePermissionRequestSubmit}
        documentTitle={selectedDocument?.title || ''}
        ownerUsername={selectedDocument?.collaborators[0] || ''}
      />
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900 mr-4">SyncWrite</h1>
              <span className="text-gray-500">|</span>
              <span className="ml-4 text-gray-700">我的文档</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600 text-sm">
                欢迎, {user.username}
              </span>
              <button
                onClick={() => router.push('/doc/create')}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
              >
                创建新文档
              </button>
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
            <h3 className="text-lg leading-6 font-medium text-gray-900">文档列表</h3>
            <p className="mt-1 text-sm text-gray-500">
              您可以查看和编辑所有您创建的文档
            </p>
          </div>
          <div className="border-t border-gray-200">
            {documents.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-6xl mb-4">📄</div>
                <h3 className="text-lg font-medium text-gray-900">暂无文档</h3>
                <p className="mt-2 text-gray-600">
                  点击上方的“创建新文档”按钮开始写作
                </p>
              </div>
            ) : (
              <div className="flow-root">
                <ul role="list" className="divide-y divide-gray-200">
                  {documents.map((doc) => (
                    <li key={doc.id} className="py-4 sm:py-5 sm:px-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="ml-4">
                            <h4 className="text-sm font-medium text-gray-900 hover:text-blue-600 cursor-pointer" onClick={() => handleEditDocument(doc)}>
                              {doc.title}
                            </h4>
                            <div className="mt-1 flex items-center text-xs text-gray-500">
                              <span>最后修改于: {new Date(doc.lastModified).toLocaleString('zh-CN')}</span>
                              <span className="mx-2">·</span>
                              <span>协作者: {doc.collaborators.join(', ')}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => handleEditDocument(doc)}
                            className="px-3 py-1 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                          >
                            编辑
                          </button>
                          <button
                            onClick={() => handleViewDocument(doc.id)}
                            className="px-3 py-1 text-sm font-medium text-gray-900 border border-gray-300 rounded-md hover:bg-gray-50"
                          >
                            查看
                          </button>
                          <button
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              handleDeleteDocument(doc.id);
                            }}
                            className="px-3 py-1 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                          >
                            删除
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
    </>
  );
}
