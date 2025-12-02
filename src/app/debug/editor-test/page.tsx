"use client";

import { useState, useEffect } from 'react';
import CollaborativeEditor from '@/components/CollaborativeEditor';

export default function EditorTestPage() {
  const [content, setContent] = useState('');
  const [isClient, setIsClient] = useState(false);

  // 确保只在客户端渲染
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true);
    
    // 测试文档应该已经存在，跳过创建步骤
    console.log('测试页面加载完成，文档ID:', mockDocument.id);
  }, [mockDocument.id]);

  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    console.log('内容变化:', newContent);
  };

  // 模拟用户数据 - 使用有效的JWT令牌
  const mockUser = {
    id: 'test-user-123',
    username: '测试用户',
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InRlc3QtdXNlci0xMjMiLCJ1c2VybmFtZSI6Iua1i-ivleeUqOaItyIsImlhdCI6MTc2NDM5OTUwNX0.WHIA3orsPBTZXEeHLAnfLvKE5tk8rQPIAYiecUOhL1M'
  };

  const mockDocument = {
    id: 'auto-save-test',
    title: '测试文档',
    content: '<p>这是一个测试文档，用于验证WebSocket连接功能。</p>',
    lastModified: new Date().toISOString(),
    collaborators: ['测试用户']
  };

  if (!isClient) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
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
              <h1 className="text-2xl font-bold text-gray-900 mr-4">编辑器测试</h1>
              <span className="text-gray-500">|</span>
              <span className="ml-4 text-gray-700">{mockDocument.title}</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600 text-sm">
                用户: {mockUser.username}
              </span>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                测试模式
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容区域 */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm">
          <CollaborativeEditor
            documentId={mockDocument.id}
            userId={mockUser.id}
            username={mockUser.username}
            content={mockDocument.content}
            onChange={handleContentChange}
            token={mockUser.token}
            readOnly={false}
          />
        </div>

        {/* 调试信息 */}
        <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">调试信息</h3>
            <button
              onClick={async () => {
                try {
                  const response = await fetch(`/api/documents/${mockDocument.id}`, {
                    method: 'PUT',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${mockUser.token}`
                    },
                    body: JSON.stringify({
                      content: '<p>手动保存测试内容</p>',
                      title: '协作文档'
                    })
                  });
                  
                  if (response.ok) {
                    alert('手动保存成功！');
                  } else {
                    const error = await response.text();
                    alert(`保存失败: ${error}`);
                  }
                } catch (error) {
                  alert(`保存错误: ${error}`);
                }
              }}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
            >
              手动保存测试
            </button>
            <button
              onClick={() => {
                const newContent = '<p>测试自动保存功能 - 时间: ' + new Date().toLocaleString() + '</p>';
                setContent(newContent);
                console.log('手动触发内容变化');
              }}
              className="px-4 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700"
            >
              触发自动保存
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">文档ID</p>
              <p className="text-sm font-medium text-gray-900">{mockDocument.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">用户ID</p>
              <p className="text-sm font-medium text-gray-900">{mockUser.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">用户名</p>
              <p className="text-sm font-medium text-gray-900">{mockUser.username}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Token</p>
              <p className="text-sm font-medium text-gray-900">{mockUser.token}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">WebSocket服务器</p>
              <p className="text-sm font-medium text-gray-900">
                {process.env.NODE_ENV === 'production' 
                  ? process.env.NEXT_PUBLIC_SOCKET_URL || 'https://your-domain.com'
                  : 'http://localhost:3002'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">内容长度</p>
              <p className="text-sm font-medium text-gray-900">
                {content.replace(/<[^>]*>/g, '').replace(/\s+/g, '').length} 字符
              </p>
            </div>
          </div>
        </div>

        {/* 使用说明 */}
        <div className="mt-6 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">测试说明</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• 这是一个WebSocket连接测试页面</li>
            <li>• 打开浏览器控制台查看详细的连接日志</li>
            <li>• 检查WebSocket服务器终端查看连接状态</li>
            <li>• 支持多人协作编辑，内容会实时同步</li>
            <li>• 使用固定的测试用户和文档ID</li>
          </ul>
        </div>
      </main>
    </div>
  );
}