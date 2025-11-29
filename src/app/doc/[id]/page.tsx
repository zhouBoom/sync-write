'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Editor from '@/components/Editor'

export default function DocumentPage() {
  const params = useParams()
  const documentId = params.id as string
  
  const [title, setTitle] = useState('未命名文档')
  const [content, setContent] = useState('')
  const [user, setUser] = useState<{ id: string; username: string } | null>(null)

  // Check login status on component mount
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      fetchUserInfo(savedToken);
    }
  }, []);

  // Fetch user info from /api/auth/me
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
      }
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    window.location.href = '/';
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value)
  }

  const handleContentChange = (newContent: string) => {
    setContent(newContent)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">SyncWrite</h1>
            </div>
            <div className="flex items-center space-x-4">
              {user && (
                <div className="flex items-center space-x-2">
                  <span className="text-gray-700 px-3 py-2 rounded-md text-sm font-medium">
                    欢迎回来, {user.username}
                  </span>
                  <button 
                    onClick={handleLogout}
                    className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    退出登录
                  </button>
                </div>
              )}
              <button className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium">
                保存
              </button>
              <button className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                分享
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 主要内容区域 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 文档标题区域 */}
        <div className="mb-8">
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            className="text-3xl font-bold text-gray-900 bg-transparent border-none outline-none w-full placeholder-gray-400"
            placeholder="文档标题"
          />
          <div className="mt-2 text-sm text-gray-500">
            文档 ID: {documentId}
          </div>
        </div>

        {/* 编辑器区域 */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <Editor
            content={content}
            onChange={handleContentChange}
            placeholder="开始编写您的文档..."
          />
        </div>

        {/* 底部信息栏 */}
        <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
          <div>
            最后编辑: 刚刚
          </div>
          <div>
            字数统计: {content.length}
          </div>
        </div>
      </div>
    </div>
  )
}