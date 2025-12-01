'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PermissionRequestModal from '@/components/PermissionRequestModal';

interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
  owner: string;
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
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [showPermissionModal, setShowPermissionModal] = useState(false);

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
          // Convert object to array and cast to Document[]
          const docsArray = Object.values(data.documents) as Document[];
          // Sort by last modified
          docsArray.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
          setDocuments(docsArray);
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
  const handleEditDocument = (id: string) => {
    router.push(`/doc/${id}`);
  };

  // Handle view document
  const handleViewDocument = (id: string) => {
    router.push(`/doc/${id}?view=1`);
  };

  // Handle document click
  const handleDocumentClick = (doc: Document) => {
    setSelectedDocument(doc);
    setShowPermissionModal(true);
  };

  // Handle submit permission request
  const handleSubmitPermissionRequest = async () => {
    if (!selectedDocument || !token) return;

    try {
      const response = await fetch('/api/documents/request-permission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          documentId: selectedDocument.id,
        }),
      });

      if (response.ok) {
        setShowPermissionModal(false);
        alert('权限申请已提交');
      } else {
        const errorData = await response.json();
        alert(errorData.error || '权限申请失败');
      }
    } catch (error) {
      console.error('权限申请失败:', error);
      alert('网络错误，无法提交权限申请');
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
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8">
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
              <>
                <div className="flow-root">
                  <ul role="list" className="divide-y divide-gray-200">
                    {documents.map((doc) => {
                      return (
                        <li key={doc.id} className="py-4 sm:py-5 sm:px-6 hover:bg-gray-50 cursor-pointer">
                          <div className="flex items-center justify-between" onClick={() => handleDocumentClick(doc)}>
                            <div className="flex items-center">
                              <div className="flex-shrink-0">
                                <div className="w-12 h-12 bg-blue-100 rounded-md flex items-center justify-center">
                                  <span className="text-blue-600 text-xl">📄</span>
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
                                所有者: {doc.owner}
                              </p>
                                <p className="text-sm text-gray-500">
                                  协作者: {doc.collaborators.join(', ')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation(); // 阻止事件冒泡
                                  handleViewDocument(doc.id);
                                }}
                                className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                              >
                                查看
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation(); // 阻止事件冒泡
                                  handleDocumentClick(doc);
                                }}
                                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                              >
                                编辑
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {selectedDocument && showPermissionModal && (
                  <PermissionRequestModal
                    isOpen={showPermissionModal}
                    onClose={() => setShowPermissionModal(false)}
                    documentId={selectedDocument.id}
                    documentTitle={selectedDocument.title}
                    onSubmit={handleSubmitPermissionRequest}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
