"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import CollaborativeEditor from '@/components/CollaborativeEditor';

interface User {
  id: string;
  username: string;
}

interface DocumentVersion {
  id: string;
  saveTime: string;
  userId: string;
  content: string;
}

interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
  draftContent?: string;
  draftLastModified?: string;
  versions: DocumentVersion[];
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
  // 新增模态框状态
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [documentName, setDocumentName] = useState(document?.title || '');
  const [nameError, setNameError] = useState('');
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersion | null>(null);
  const [showDiffMode, setShowDiffMode] = useState(false);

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

  // 获取文档内容
  useEffect(() => {
    if (!token || !documentId || !user) return;

    const fetchDocument = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/documents/${documentId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const docData = await response.json();
          setDocument(docData);
          // 如果存在草稿内容，则优先使用草稿内容
          setContent(docData.draftContent || docData.content);
        } else {
          const errorData = await response.json();
          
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
                // 新创建的文档没有草稿内容，使用正式内容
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
        console.error('获取文档失败:', error);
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

  // 检查是否包含恶意内容
  const maliciousPatterns = [
    /<script[^>]*>.*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi
  ];

  // 内容校验函数
  const validateContent = (content: string): { valid: boolean; error?: string } => {
    if (!content || content.trim() === '') {
      return { valid: false, error: '文档内容不能为空' };
    }

    if (content.length > 50000) {
      return { valid: false, error: '文档内容过长，最大支持50,000字符' };
    }

    for (const pattern of maliciousPatterns) {
      if (pattern.test(content)) {
        return { valid: false, error: '文档包含不安全的内容' };
      }
    }

    return { valid: true };
  };

  // 处理保存（由编辑器组件调用）
  const handleSave = async () => {
    if (!token || !documentId) return { success: false, error: '未找到文档或用户未登录' };

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'publishDraft',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        // 刷新文档数据以获取最新的版本列表
        const docResponse = await fetch(`/api/documents/${documentId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (docResponse.ok) {
          const docData = await docResponse.json();
          setDocument(docData);
        }
        return { success: true, message: result.message || '文档保存成功' };
      } else {
        const errorData = await response.json();
        return { success: false, error: errorData.error || '保存失败' };
      }
    } catch (error) {
      console.error('保存文档失败:', error);
      return { success: false, error: '网络错误，无法保存文档' };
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

    // 更新文档标题
    if (!token || !documentId) return;

    try {
      // 先发布草稿保存当前内容
      const saveResult = await handleSave();
      
      if (saveResult && saveResult.success) {
        // 然后更新文档标题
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
          // 只显示一次成功提示
          alert(result.message || '文档保存成功');
        } else {
          const errorData = await response.json();
          alert(`保存失败: ${errorData.error}`);
        }
      } else if (saveResult) {
        // 如果保存内容失败，显示错误提示
        alert(`保存失败: ${saveResult.error}`);
      }
    } catch (error) {
      console.error('更新文档标题失败:', error);
      alert('更新文档标题失败，请检查网络连接');
    }
  };

  // 处理版本选择
  const handleVersionSelect = (version: DocumentVersion) => {
    setSelectedVersion(version);
    setShowDiffMode(true);
  };

  // 简单的文本差异比较函数
  const compareTexts = (original: string, modified: string) => {
    const originalLines = original.split('\n');
    const modifiedLines = modified.split('\n');
    
    const result = [];
    let i = 0, j = 0;
    
    while (i < originalLines.length || j < modifiedLines.length) {
      if (i < originalLines.length && j < modifiedLines.length && originalLines[i] === modifiedLines[j]) {
        // 相同的行
        result.push({ type: 'same', text: originalLines[i] });
        i++;
        j++;
      } else if (i < originalLines.length && (j >= modifiedLines.length || originalLines[i] !== modifiedLines[j])) {
        // 原始文本中有，修改后没有的行（删除）
        result.push({ type: 'deleted', text: originalLines[i] });
        i++;
      } else if (j < modifiedLines.length && (i >= originalLines.length || originalLines[i] !== modifiedLines[j])) {
        // 修改后有，原始文本中没有的行（新增）
        result.push({ type: 'added', text: modifiedLines[j] });
        j++;
      }
    }
    
    return result;
  };

  // 处理版本恢复
  const handleVersionRestore = () => {
    if (selectedVersion) {
      setContent(selectedVersion.content);
      setShowVersionModal(false);
      setSelectedVersion(null);
      setShowDiffMode(false);
      alert('版本已恢复到编辑器，您可以继续编辑或点击保存按钮保存。');
    }
  };

  // 关闭版本模态框
  const handleCloseVersionModal = () => {
    setShowVersionModal(false);
    setSelectedVersion(null);
    setShowDiffMode(false);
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
                onClick={() => setShowVersionModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
              >
                版本历史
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
          onSave={handleSave}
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

        {/* 版本历史模态框 */}
        {showVersionModal && (
          <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
              <div className="flex justify-between items-center p-6 border-b">
                <h2 className="text-xl font-semibold text-gray-900">版本历史</h2>
                <button
                  onClick={handleCloseVersionModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
              
              <div className="flex h-[calc(80vh-100px)]">
                {/* 版本列表 */}
                <div className="w-1/3 border-r overflow-y-auto">
                  <div className="p-4">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">所有版本</h3>
                    {document?.versions && document.versions.length > 0 ? (
                      <ul className="space-y-2">
                        {document.versions.map((version, index) => (
                          <li
                            key={version.id}
                            onClick={() => handleVersionSelect(version)}
                            className={`p-3 rounded-md cursor-pointer transition-colors ${selectedVersion?.id === version.id ? 'bg-blue-100' : 'hover:bg-gray-50'}`}
                          >
                            <div className="text-sm font-medium text-gray-900">版本 {document.versions.length - index}</div>
                            <div className="text-xs text-gray-500 mt-1">{new Date(version.saveTime).toLocaleString('zh-CN')}</div>
                            <div className="text-xs text-gray-500">保存人: {version.userId}</div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-gray-500">暂无版本记录</p>
                    )}
                  </div>
                </div>
                
                {/* 版本详情 */}
                <div className="w-2/3 overflow-y-auto">
                  {selectedVersion ? (
                    <div className="p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">版本详情</h3>
                        <button
                          onClick={handleVersionRestore}
                          className="bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700"
                        >
                          恢复此版本
                        </button>
                      </div>
                      
                      <div className="mb-4">
                        <div className="text-sm text-gray-600">保存时间</div>
                        <div className="text-sm font-medium text-gray-900">{new Date(selectedVersion.saveTime).toLocaleString('zh-CN')}</div>
                      </div>
                      
                      <div className="mb-4">
                        <div className="text-sm text-gray-600">保存人</div>
                        <div className="text-sm font-medium text-gray-900">{selectedVersion.userId}</div>
                      </div>
                      
                      <div>
                        <div className="text-sm text-gray-600 mb-2">版本内容</div>
                        {showDiffMode && document ? (
                          <div className="bg-gray-50 p-4 rounded-md border">
                            <h4 className="text-sm font-medium text-gray-700 mb-3">与当前版本的差异</h4>
                            <div className="space-y-1">
                              {compareTexts(selectedVersion.content.replace(/<[^>]*>/g, ''), document.content.replace(/<[^>]*>/g, '')).map((line, index) => (
                                <div key={index} className={`p-1 rounded ${line.type === 'deleted' ? 'bg-red-100' : line.type === 'added' ? 'bg-green-100' : 'bg-white'}`}>
                                  {line.type === 'deleted' && '− '}
                                  {line.type === 'added' && '+ '}
                                  {line.type === 'same' && '  '}
                                  {line.text}
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="bg-gray-50 p-4 rounded-md border">
                            <pre className="whitespace-pre-wrap text-sm">{selectedVersion.content.replace(/<[^>]*>/g, '')}</pre>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-sm text-gray-500">
                      请选择一个版本查看详情
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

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