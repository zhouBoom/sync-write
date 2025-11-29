'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams } from 'next/navigation'
import Editor from '@/components/Editor'
import { io } from 'socket.io-client'

export default function DocumentPage() {
  const params = useParams()
  const documentId = params.id as string
  
  const [title, setTitle] = useState('未命名文档')
  const [content, setContent] = useState('')
  const [user, setUser] = useState<{ id: string; username: string } | null>(null)
  const [selection, setSelection] = useState<any>(null)

  // Check login status on component mount
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      fetchUserInfo(savedToken);
    } else {
      // Redirect to login page if not logged in
      window.location.href = '/auth/login';
    }
  }, []);

  // Initialize Socket.IO client
  const socketRef = useRef<ReturnType<typeof io> | null>(null);
  const [activeUsers, setActiveUsers] = useState<{ [key: string]: { username: string; cursorPosition: number } }>({});

  useEffect(() => {
    if (!user) return;

    // Connect to Socket.IO server
    socketRef.current = io('http://localhost:3001');

    // Join document room
    socketRef.current.emit('join-document', documentId, user);

    // Listen for document content updates
    socketRef.current.on('document-content', (documentData) => {
      setTitle(documentData.title);
      setContent(documentData.content);
    });

    // Listen for active users updates
    socketRef.current.on('active-users', (users) => {
      setActiveUsers(users);
    });

    // Listen for document content updates from other users
    socketRef.current.on('document-update', (updatedContent) => {
      setContent(updatedContent);
    });

    // Listen for cursor position updates from other users
    socketRef.current.on('cursor-position', ({ userId, position }) => {
      setActiveUsers(prevUsers => {
        return {
          ...prevUsers,
          [userId]: {
            ...prevUsers[userId],
            cursorPosition: position
          }
        };
      });
    });

    // Listen for selection change updates from other users
    socketRef.current.on('selection-change', ({ userId, selection }) => {
      setActiveUsers(prevUsers => {
        return {
          ...prevUsers,
          [userId]: {
            ...prevUsers[userId],
            selection
          }
        };
      });
    });

    // Clean up on component unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user, documentId]);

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

  // Handle cursor position updates
  const handleCursorPosition = (position: number) => {
    if (socketRef.current && user) {
      socketRef.current.emit('cursor-position', position)
    }
  }

  // Handle selection change updates
  const handleSelectionChange = (selection: any) => {
    setSelection(selection);
    // Send selection to other users
    if (socketRef.current && user) {
      socketRef.current.emit('selection-change', { documentId, userId: user.id, selection });
    }
  };

  // Handle document content updates
  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    if (socketRef.current && user) {
      socketRef.current.emit('document-update', newContent);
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

  // Save document to API
  const handleSave = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/auth/login';
        return;
      }

      const response = await fetch(`/api/doc/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, content })
      });

      if (response.ok) {
        alert('文档保存成功');
      } else {
        const errorData = await response.json();
        alert(`保存失败: ${errorData.error}`);
      }
    } catch (error) {
      console.error('Error saving document:', error);
      alert('保存失败，请稍后重试');
    }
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
              <button 
                onClick={handleSave}
                className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
              >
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

        {/* 在线用户显示 */}
        {Object.keys(activeUsers).length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="text-sm text-gray-500">在线用户:</span>
            {Object.entries(activeUsers).map(([userId, userInfo]) => (
              <span 
                key={userId}
                className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs"
              >
                {userInfo.username}
              </span>
            ))}
          </div>
        )}

        {/* 编辑器区域 */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {user && (
              <Editor
                content={content}
                onChange={handleContentChange}
                placeholder="开始编写您的文档..."
                onCursorPositionChange={handleCursorPosition}
                documentId={documentId}
                user={{ id: user.id, name: user.username }}
                onSelectionChange={handleSelectionChange}
              />
            )}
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