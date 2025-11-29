'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Editor from '@/components/Editor'
import { useUserStore } from '@/store/userStore'

export default function DocumentPage() {
  const params = useParams()
  const documentId = params.id as string
  const router = useRouter()
  
  const [title, setTitle] = useState('未命名文档')
  const [content, setContent] = useState('')
  const { user, token, setUser } = useUserStore()
  const [onlineUsers, setOnlineUsers] = useState<{ id: string; username: string }[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState('')
  const wsRef = useRef<WebSocket | null>(null)
  // Flag to track if it's the initial load
  const isInitialLoad = useRef(true)

  // Check login status on component mount
  useEffect(() => {
    if (token) {
      // Load document after user is authenticated
      loadDocument(token);
    } else {
      // Redirect to login page if not logged in
      router.push('/auth/login');
    }
  }, [token]);

  // Fetch user info from /api/auth/me (in case token exists but user state is null)
  useEffect(() => {
    if (token && !user) {
      fetchUserInfo(token);
    }
  }, [token, user]);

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
      } else {
        // Redirect to login if token is invalid
        router.push('/auth/login');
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



  // Load document from API
  const loadDocument = async (token: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const document = await response.json();
        setTitle(document.title);
        setContent(document.content);
        isInitialLoad.current = false;
      }
    } catch (error) {
      console.error('Error loading document:', error);
    }
  };

  // Connect to WebSocket
  const connectWebSocket = () => {
    const token = localStorage.getItem('token');
    if (!token || !user) return;

    // Create WebSocket connection using the same port as the server
    const port = window.location.port || '80';
    const ws = new WebSocket(`ws://localhost:${port}/api/ws?documentId=${documentId}&token=${token}`);
    wsRef.current = ws;

    // Handle WebSocket connection
    ws.onopen = () => {
      console.log('WebSocket connected');
    };

    // Handle WebSocket messages
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        switch (message.type) {
          case 'userList':
            setOnlineUsers(message.users);
            break;
          case 'contentChange':
            // Update content only if it's not the same as current
            if (message.content !== content) {
              setContent(message.content);
            }
            break;
          case 'titleChange':
            // Update title only if it's not the same as current
            if (message.title !== title) {
              setTitle(message.title);
            }
            break;
          default:
            break;
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    // Handle WebSocket disconnection
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      // Try to reconnect after 3 seconds
      setTimeout(() => {
        if (wsRef.current?.readyState !== WebSocket.OPEN) {
          connectWebSocket();
        }
      }, 3000);
    };

    // Handle WebSocket errors
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  };

  // Connect to WebSocket on component mount and when user or documentId changes
  useEffect(() => {
    connectWebSocket();

    // Cleanup WebSocket connection on component unmount
    return () => {
      wsRef.current?.close();
    };
  }, [user, documentId]);

  // Handle content change
  const handleContentChange = (newContent: string) => {
    // If it's the initial load, don't broadcast
    if (isInitialLoad.current) return;

    setContent(newContent);

    // Broadcast content change to other users
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'contentChange',
        content: newContent
      }));
    }
  };

  // Handle title change
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);

    // Broadcast title change to other users
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'titleChange',
        title: newTitle
      }));
    }
  };

  // Save document to API
  const saveDocument = async () => {
    if (!user) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    setIsSaving(true);
    setSaveStatus('保存中...');

    try {
      // Validate content
      if (!content.trim()) {
        setSaveStatus('文档内容不能为空');
        setIsSaving(false);
        return;
      }

      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          content
        }),
      });

      if (response.ok) {
        setSaveStatus('保存成功');
      } else {
        setSaveStatus('保存失败');
      }
    } catch (error) {
      console.error('Error saving document:', error);
      setSaveStatus('保存失败');
    } finally {
      setIsSaving(false);
      // Clear status after 3 seconds
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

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
              <div className="flex items-center space-x-2">
                <button 
                  onClick={saveDocument}
                  disabled={isSaving}
                  className={`px-3 py-2 rounded-md text-sm font-medium ${isSaving ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                >
                  {isSaving ? '保存中...' : '保存'}
                </button>
                {saveStatus && (
                  <span className={`text-sm ${saveStatus.includes('成功') ? 'text-green-600' : 'text-red-600'}`}>
                    {saveStatus}
                  </span>
                )}
              </div>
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