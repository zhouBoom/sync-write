"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import CollaborativeEditor from '@/components/CollaborativeEditor';

interface User {
  id: string;
  username: string;
}

interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
}

export default function CollaborativeDocumentPage() {
  const router = useRouter();
  const params = useParams();
  const documentId = params?.id as string;
  
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [content, setContent] = useState<string>('');
  // 保存状态
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  // 新增模态框状态
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [documentName, setDocumentName] = useState(document?.title || '');
  const [nameError, setNameError] = useState('');

  // 检查登录状态
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (!savedToken) {
      router.push('/auth/login?redirect=' + encodeURIComponent(window.location.pathname));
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
        // 令牌无效，跳转到登录页
        localStorage.removeItem('token');
        router.push('/auth/login?redirect=' + encodeURIComponent(window.location.pathname));
      }
    } catch (error) {
      console.error('获取用户信息失败:', error);
      localStorage.removeItem('token');
      router.push('/auth/login?redirect=' + encodeURIComponent(window.location.pathname));
    }
  };

  // 获取文档内容或草稿
  useEffect(() => {
    if (!token || !documentId || !user) return;

    const fetchDocument = async () => {
      try {
        setLoading(true);
        
        // 先检查是否有草稿
        const draftResponse = await fetch(`/api/drafts/${documentId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (draftResponse.ok) {
          const draftData = await draftResponse.json();
          if (draftData.draft) {
            // 如果有草稿，先尝试获取正式文档（用于文档信息）
            try {
              const docResponse = await fetch(`/api/documents/${documentId}`, {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              });
              if (docResponse.ok) {
                const docData = await docResponse.json();
                setDocument(docData);
              }
            } catch (docError) {
              // 如果获取正式文档失败，不影响草稿加载
            }
            
            setContent(draftData.draft.content || '');
            setHasDraft(true);
            setLoading(false);
            return;
          }
        }

        // 如果没有草稿，加载正式文档
        const docResponse = await fetch(`/api/documents/${documentId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (docResponse.ok) {
          const docData = await docResponse.json();
          setDocument(docData);
          setContent(docData.content);
        } else {
          const errorData = await docResponse.json();
          
          // 如果文档不存在，尝试创建新文档
          if (errorData.error === '文档不存在') {
            try {
              const createResponse = await fetch('/api/documents/create', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  id: documentId,
                  title: '新文档',
                  content: '<p>开始写作...</p>'
                }),
              });

              if (createResponse.ok) {
                const newDocData = await createResponse.json();
                setDocument(newDocData.document);
                setContent(newDocData.document.content);
              } else {
                setError('无法创建新文档');
              }
            } catch (createError) {
              console.error('创建文档失败:', createError);
              setError('无法创建新文档');
            }
          } else {
            setError(errorData.error || '获取文档失败');
          }
        }
      } catch (error) {
        console.error('获取文档内容失败:', error);
        setError('网络错误，无法获取文档');
      } finally {
        setLoading(false);
      }
    };

    fetchDocument();
  }, [token, documentId, user]);

  // 处理内容变化
  const handleContentChange = (newContent: string) => {
    setContent(newContent);
  };

  // 自动保存到草稿
  useEffect(() => {
    if (!token || !documentId || !content) return;

    const timer = setTimeout(async () => {
      try {
        setIsAutoSaving(true);
        const response = await fetch(`/api/drafts/${documentId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content }),
        });

        if (response.ok) {
          setLastSaved(new Date().toLocaleTimeString());
          setHasDraft(true);
        } else {
          console.error('自动保存草稿失败');
        }
      } catch (error) {
        console.error('自动保存草稿失败:', error);
      } finally {
        setIsAutoSaving(false);
      }
    }, 3000); // 每3秒自动保存

    return () => clearTimeout(timer);
  }, [token, documentId, content]);

  // 内容校验函数
  const validateContent = (content: string): { valid: boolean; error?: string } => {
    if (!content || content.trim() === '') {
      return { valid: false, error: '文档内容不能为空' };
    }

    if (content.length > 50000) {
      return { valid: false, error: '文档内容过长，最大支持50,000字符' };
    }

    // 检查是否包含恶意内容
    const maliciousPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi
    ];

    for (const pattern of maliciousPatterns) {
      if (pattern.test(content)) {
        return { valid: false, error: '文档包含不安全的内容' };
      }
    }

    return { valid: true };
  };

  // 处理保存（保存到正式文档并删除草稿）
  const handleSave = async () => {
    if (!token || !documentId) return;

    // 内容校验
    const validation = validateContent(content);
    if (!validation.valid) {
      alert(`保存失败: ${validation.error}`);
      return;
    }

    try {
      setIsSaving(true);
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content,
          title: document?.title || '协作文档',
        }),
      });

      if (response.ok) {
        // 删除草稿
        await fetch(`/api/drafts/${documentId}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();
        setLastSaved(new Date().toLocaleTimeString());
        setHasDraft(false);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);
        alert(result.message || '文档保存成功');
      } else {
        const errorData = await response.json();
        alert(`保存失败: ${errorData.error}`);
      }
    } catch (error) {
      console.error('保存文档失败:', error);
      alert('保存失败，请检查网络连接');
    } finally {
      setIsSaving(false);
    }
  };

  // 处理保存模态框打开
  const handleOpenSaveModal = () => {
    setShowSaveModal(true);
  };

  // 处理保存模态框关闭
  const handleCloseSaveModal = () => {
    setShowSaveModal(false);
    setNameError('');
  };

  // 处理文档名称输入
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDocumentName(e.target.value);
    if (nameError) {
      setNameError('');
    }
  };

  // 处理命名保存
  const handleNamedSave = async () => {
    if (!documentName.trim()) {
      setNameError('文档名称不能为空');
      return;
    }

    // 先保存当前内容
    await handleSave();

    // 更新文档标题
    if (!token || !documentId) return;

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: documentName,
          content: content, // 保持内容不变
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // 更新本地文档状态
        setDocument(prev => prev ? { ...prev, title: documentName } : null);
        handleCloseSaveModal();
        alert(result.message || '文档保存成功');
      } else {
        const errorData = await response.json();
        alert(`保存失败: ${errorData.error}`);
      }
    } catch (error) {
      console.error('更新文档标题失败:', error);
      alert('更新文档标题失败，请检查网络连接');
    }
  };

  // 处理退出
  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载文档中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">❌</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">加载失败</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  if (!user || !document) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">无法加载文档</p>
        </div>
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
              <span className="ml-4 text-gray-700">{document.title}</span>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/documents')}
                className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
              >
                文档列表
              </button>
              <span className="text-gray-600 text-sm">
                欢迎, {user.username}
              </span>
              <button
                onClick={handleOpenSaveModal}
                className="bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700"
              >
                保存文档
              </button>
              <button
                onClick={handleLogout}
                className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
              >
                退出登录
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容区域 */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm">
          <CollaborativeEditor
            documentId={documentId}
            userId={user.id}
            username={user.username}
            content={content}
            onChange={handleContentChange}
            token={token}
            readOnly={false}
          />
        </div>

        {/* 文档信息 */}
        <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">文档信息</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">文档ID</p>
              <p className="text-sm font-medium text-gray-900">{documentId}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">最后修改时间</p>
              <p className="text-sm font-medium text-gray-900">
                {new Date(document.lastModified).toLocaleString('zh-CN')}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">协作者</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {document.collaborators.map((collaborator, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                  >
                    {collaborator}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600">字数统计</p>
              <p className="text-sm font-medium text-gray-900">
                {content.replace(/<[^>]*>/g, '').replace(/\s+/g, '').length} 字符
              </p>
            </div>
          </div>
        </div>

        {/* 使用说明 */}
        <div className="mt-6 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">使用说明</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• 多人可以同时编辑此文档，内容会实时同步</li>
            <li>• 文档会自动保存，也可以手动点击"保存文档"按钮</li>
            <li>• 在线用户会显示在编辑器上方</li>
            <li>• 支持富文本编辑，包括标题、粗体、斜体、列表等格式</li>
            <li>• 文档内容会进行安全校验，不支持危险内容</li>
          </ul>
        </div>
      </main>

      {/* 保存模态框 */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">保存文档</h3>
              <button onClick={handleCloseSaveModal} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">文档名称</label>
              <input
                type="text"
                value={documentName}
                onChange={handleNameChange}
                className={`w-full px-3 py-2 border rounded-md ${nameError ? 'border-red-500' : 'border-gray-300'}`}
                placeholder="输入文档名称"
              />
              {nameError && <p className="text-red-500 text-sm mt-1">{nameError}</p>}
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={handleCloseSaveModal}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleNamedSave}
                className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}