'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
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
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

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
          // Convert object to array
          const docsArray = Object.values(data.documents);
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

  // Toggle sidebar collapse
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  // Handle edit document - check permissions first
  const handleEditDocument = (document: Document) => {
    // 检查用户是否有权限编辑（假设协作者列表包含有权限的用户）
    const isOwnerOrCollaborator = document.collaborators.includes(user?.username || '');
    
    if (isOwnerOrCollaborator) {
      router.push(`/doc/${document.id}`);
    } else {
      // 打开权限申请弹窗
      setSelectedDocument(document);
      setShowPermissionModal(true);
    }
  };

  // Handle view document
  const handleViewDocument = (id: string) => {
    router.push(`/doc/${id}?view=1`);
  };

  // Handle permission request submission
  const handlePermissionRequest = async (documentId: string, reason: string) => {
    if (!token) return;

    try {
      const response = await fetch('/api/permissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ documentId, reason }),
      });

      if (response.ok) {
        alert('权限申请已提交，请等待文档所有者审批');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || '申请提交失败');
      }
    } catch (error) {
      console.error('权限申请失败:', error);
      throw error;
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
    <div className="flex h-screen overflow-hidden">
      {/* 左侧菜单 */}
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        onToggleCollapse={toggleSidebar} 
      />

      {/* 主要内容区域 */}
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* 顶部导航栏 */}
        <nav className="bg-white shadow-sm border-b h-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
            <h1 className="text-2xl font-bold text-gray-900">文档列表</h1>
            <div className="ml-auto flex items-center space-x-4">
              <span className="text-gray-600 text-sm">
                欢迎, {user.username}
              </span>
              <button
                onClick={() => router.push('/doc/create')}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
              >
                创建新文档
              </button>
            </div>
          </div>
        </nav>

        {/* 内容区 */}
        <main className="flex-1 overflow-y-auto p-6 bg-gray-50">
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
                  {documents.map((doc) => {
                    const isOwnerOrCollaborator = doc.collaborators.includes(user?.username || '');
                    return (
                      <li key={doc.id} className="py-4 sm:py-5 sm:px-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="ml-4">
                              <h4 
                                className={`text-sm font-medium cursor-pointer ${isOwnerOrCollaborator ? 'hover:text-blue-600 text-gray-900' : 'text-gray-600'}`}
                                onClick={() => isOwnerOrCollaborator ? handleEditDocument(doc) : undefined}
                              >
                                {doc.title}
                                {!isOwnerOrCollaborator && (
                                  <span className="ml-2 text-xs px-1 py-0.5 bg-yellow-100 text-yellow-800 rounded">需要权限</span>
                                )}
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
                              className={`px-3 py-1 text-sm font-medium rounded-md ${isOwnerOrCollaborator 
                                ? 'text-white bg-green-600 hover:bg-green-700' 
                                : 'text-blue-600 border border-blue-300 hover:bg-blue-50'}`}
                            >
                              {isOwnerOrCollaborator ? '编辑' : '申请权限'}
                            </button>
                            <button
                              onClick={() => handleViewDocument(doc.id)}
                              className="px-3 py-1 text-sm font-medium text-gray-900 border border-gray-300 rounded-md hover:bg-gray-50"
                            >
                              查看
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
    {/* 权限申请弹窗 */}
    {selectedDocument && (
      <PermissionRequestModal
        isOpen={showPermissionModal}
        onClose={() => setShowPermissionModal(false)}
        documentId={selectedDocument.id}
        documentTitle={selectedDocument.title}
        onSubmit={handlePermissionRequest}
      />
    )}
  );

