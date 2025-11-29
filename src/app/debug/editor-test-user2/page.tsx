"use client";

import { useState, useEffect } from 'react';
import CollaborativeEditor from '@/components/CollaborativeEditor';

export default function EditorTestUser2Page() {
  const [content, setContent] = useState('');
  const [isClient, setIsClient] = useState(false);

  // 确保只在客户端渲染
  useEffect(() => {
    setIsClient(true);
    
    // 自动创建测试文档（如果还不存在）
    const createTestDocument = async () => {
      try {
        const response = await fetch('/api/documents/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${mockUser.token}`
          },
          body: JSON.stringify({
            id: mockDocument.id,
            title: mockDocument.title,
            content: mockDocument.content
          })
        });

        if (response.ok) {
          console.log('测试文档创建成功');
        } else {
          const error = await response.json();
          if (error.error === '文档已存在') {
            console.log('测试文档已存在，无需创建');
          } else {
            console.error('创建测试文档失败:', error);
          }
        }
      } catch (error) {
        console.error('创建测试文档时出错:', error);
      }
    };

    createTestDocument();
  }, []);

  const handleContentChange = (newContent: string) => {
    setContent(newContent);
  };

  // 模拟第二个用户数据
  const mockUser = {
    id: 'test-user-456',
    username: '用户2',
    token: 'test-token-456'
  };

  const mockDocument = {
    id: 'test-doc-123', // 同一个文档ID
    title: '测试文档',
    content: '<p>这是一个测试文档，用于验证WebSocket连接功能。</p>',
    lastModified: new Date().toISOString(),
    collaborators: ['测试用户', '用户2']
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
              <h1 className="text-2xl font-bold text-gray-900 mr-4">编辑器测试 - 用户2</h1>
              <span className="text-gray-500">|</span>
              <span className="ml-4 text-gray-700">{mockDocument.title}</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600 text-sm">
                用户: {mockUser.username}
              </span>
              <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                测试模式 - 用户2
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容区域 */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm">
          <CollaborativeEditor
            documentId={mockDocument.id} // 同一个文档ID，用于协作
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
          <h3 className="text-lg font-semibold text-gray-900 mb-4">调试信息</h3>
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
        <div className="mt-6 bg-purple-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-purple-900 mb-2">协作测试说明</h3>
          <ul className="text-sm text-purple-800 space-y-1">
            <li>• 这是第二个测试用户页面</li>
            <li>• 与第一个测试页面使用相同的文档ID (test-doc-123)</li>
            <li>• 打开浏览器控制台查看详细的连接日志</li>
            <li>• 检查WebSocket服务器终端查看连接状态</li>
            <li>• 在任意一个页面编辑内容，另一个页面应该能看到实时同步</li>
          </ul>
        </div>
      </main>
    </div>
  );
}