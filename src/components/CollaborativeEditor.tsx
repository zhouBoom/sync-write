"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useState, useRef } from 'react';
import { Socket } from 'socket.io-client';
import io from 'socket.io-client';

// WebSocket服务器配置
const SOCKET_SERVER_URL = process.env.NODE_ENV === 'production' 
  ? 'https://your-domain.com' 
  : 'http://localhost:3002';

interface CollaborativeEditorProps {
  documentId: string;
  userId: string;
  username: string;
  content?: string;
  onChange?: (content: string) => void;
  onSave?: () => Promise<{ success: boolean; message?: string; error?: string }>;
  placeholder?: string;
  token: string;
  readOnly?: boolean;
}

interface OnlineUser {
  id: string;
  username: string;
  color: string;
  cursor?: { x: number; y: number };
  selection?: { from: number; to: number };
}

interface LocalCollaborator {
   id: string;
   username: string;
   color: string;
   cursorPosition: { x: number; y: number } | null;
   selection: { from: number; to: number };
 }

export default function CollaborativeEditor({ 
  documentId, 
  userId, 
  username, 
  content = '', 
  onChange, 
  onSave,
  placeholder = '开始输入...',
  token, 
  readOnly = false
}: CollaborativeEditorProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [localCollaborators, setLocalCollaborators] = useState<LocalCollaborator[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const editorContentRef = useRef<HTMLDivElement>(null);

  // 固定颜色池
  const COLOR_POOL = [
    '#3b82f6', // blue
    '#8b5cf6', // purple
    '#d946ef', // pink
    '#0ea5e9', // cyan
    '#14b8a6', // teal
    '#84cc16', // lime
    '#eab308', // yellow
    '#f97316', // orange
    '#ef4444', // red
    '#9333ea' // violet
  ];

  // 初始化本地协作者数据
  useEffect(() => {
    // 模拟2个本地协作者
    const collaborators: LocalCollaborator[] = [
      {
        id: 'user_1234',
        username: '张三_1234',
        color: COLOR_POOL[0],
        selection: { from: 10, to: 10 },
        cursorPosition: null
      },
      {
        id: 'user_5678',
        username: '李四_5678', 
        color: COLOR_POOL[1],
        selection: { from: 30, to: 30 },
        cursorPosition: null
      }
    ];
    setLocalCollaborators(collaborators);
  }, []);

  // 获取编辑器中选择位置的坐标
  const getSelectionCoordinates = (position: number): { x: number; y: number } | null => {
    if (!editor || !editorContentRef.current) return null;
    
    try {
      // 简单模拟位置计算 - 使用固定位置来确保光标可见
      const editorRect = editorContentRef.current.getBoundingClientRect();
      const scrollTop = editorContentRef.current.scrollTop;
      
      // 确保光标在可见区域内
      const minX = 20;
      const maxX = editorRect.width - 50;
      const minY = 20;
      const maxY = editorRect.height - 50;
      
      // 基于位置生成可见的坐标
      const x = Math.max(minX, Math.min(maxX, 50 + position * 2));
      const y = Math.max(minY, Math.min(maxY, 40 + position * 15));
      
      console.log('计算光标位置:', position, x, y);
      
      return {
        x,
        y
      };
    } catch (error) {
      console.error('获取选择坐标失败:', error);
      return null;
    }
  };

  // 本地光标更新逻辑
  const updateLocalCollaborators = () => {
    if (!editor) return;
    
    const selection = editor.state.selection;
    console.log('更新本地协作者光标，当前选择位置:', selection.from);
    
    setLocalCollaborators(prev => {
      return prev.map((collaborator, index) => {
        // 确保至少有一个协作者显示光标
        const shouldUpdate = index === 0 || Math.random() > 0.5;
        
        if (shouldUpdate) {
          // 基于当前选择位置偏移
          const offset = (index + 1) * 5;
          const newPosition = Math.max(0, Math.min(editor.state.doc.content.size || 100, selection.from + offset));
          const coordinates = getSelectionCoordinates(newPosition);
          
          console.log(`更新协作者 ${collaborator.username} 的光标位置:`, newPosition, coordinates);
          
          return {
            ...collaborator,
            cursorPosition: coordinates,
            selection: { from: newPosition, to: newPosition }
          };
        }
        return collaborator;
      });
    });
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
        },
      }),
    ],
    content,
    immediatelyRender: false,
    editable: !readOnly,
    onUpdate: ({ editor }) => {
      const newContent = editor.getHTML();
      if (onChange) {
        onChange(newContent);
      }
      
      // 发送内容变化到协作服务器
      if (socket && !readOnly) {
        socket.emit('content-update', {
          documentId,
          content: newContent,
          userId
        });
      }

      // 自动保存
      if (!readOnly) {
        setSaveStatus('saving');
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }
        saveTimeoutRef.current = setTimeout(() => {
          autoSave(newContent);
        }, 2000);
      }
    },
    onSelectionUpdate: ({ editor }) => {
      // 更新本地协作者光标
      updateLocalCollaborators();
      
      // 发送光标位置变化到服务器
      if (socket && !readOnly) {
        const selection = editor.state.selection;
        socket.emit('selection-update', {
          documentId,
          selection: { from: selection.from, to: selection.to },
          userId
        });
      }
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[300px] p-4 relative',
      },
    },
  });

  // 编辑器加载完成后立即初始化协作者光标
  useEffect(() => {
    if (editor) {
      setTimeout(() => {
        updateLocalCollaborators();
      }, 1000);
    }
  }, [editor]);

  // 自动保存到草稿区
  const autoSave = async (content: string) => {
    console.log('开始自动保存到草稿区，文档ID:', documentId);
    console.log('保存内容长度:', content.length);
    
    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          content,
          action: 'updateDraft'
        })
      });

      console.log('自动保存响应状态:', response.status);

      if (response.ok) {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
        console.log('自动保存到草稿区成功');
      } else {
        const error = await response.json();
        setSaveStatus('error');
        console.error('自动保存到草稿区失败:', error);
        alert(`草稿保存失败: ${error.error}`);
      }
    } catch (error) {
      setSaveStatus('error');
      console.error('自动保存到草稿区网络错误:', error);
      alert('草稿保存失败，请检查网络连接');
    }
  };

  // 手动保存（发布草稿到正式文档）
  const handleSave = async () => {
    if (!editor || readOnly || !onSave) return;
    
    setSaveStatus('saving');
    
    try {
      const result = await onSave();
      
      if (result.success) {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
        console.log('文档发布成功');
        alert(result.message || '文档保存成功');
      } else {
        setSaveStatus('error');
        console.error('文档发布失败:', result.error);
        alert(`保存失败: ${result.error}`);
      }
    } catch (error) {
      setSaveStatus('error');
      console.error('文档发布网络错误:', error);
      alert('保存失败，请检查网络连接');
    }
  };

  // 初始化WebSocket连接
  useEffect(() => {
    if (!token || readOnly) return;

    console.log('正在初始化WebSocket连接...');
    console.log('Token:', token);
    console.log('UserId:', userId);
    console.log('Username:', username);
    console.log('DocumentId:', documentId);
    
    // 直接创建新的socket连接，确保认证信息正确
    const SOCKET_SERVER_URL = process.env.NODE_ENV === 'production' 
      ? process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002'
      : 'http://localhost:3002';

    console.log('Connecting to:', SOCKET_SERVER_URL);

    const newSocket = io(SOCKET_SERVER_URL, {
      auth: {
        token,
        userId,
        username
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    newSocket.on('connect', () => {
      console.log('WebSocket连接成功!');
      setIsConnected(true);
      // 加入文档房间
      console.log('正在加入文档房间:', documentId);
      newSocket.emit('join-document', {
        documentId,
        userId,
        username
      });
    });

    newSocket.on('disconnect', () => {
      console.log('WebSocket连接断开!');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('WebSocket连接错误:', error);
    });

    newSocket.on('error', (error) => {
      console.error('WebSocket错误:', error);
    });

    // 接收用户列表
    newSocket.on('users-list', (data: { users: OnlineUser[] }) => {
      setOnlineUsers(data.users.filter(u => u.id !== userId));
    });

    // 有新用户加入
    newSocket.on('user-joined', (data: { users: OnlineUser[] }) => {
      setOnlineUsers(data.users.filter(u => u.id !== userId));
    });

    // 有用户离开
    newSocket.on('user-left', (data: { users: OnlineUser[] }) => {
      setOnlineUsers(data.users.filter(u => u.id !== userId));
    });

    // 接收内容更新
    newSocket.on('content-updated', (data: { content: string; userId: string }) => {
      if (data.userId !== userId && editor) {
        editor.commands.setContent(data.content, { updateSelection: false });
      }
    });

    setSocket(newSocket);
  }, [token, documentId, userId, username, readOnly]);

  // 同步内容变化
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, { updateSelection: false });
    }
  }, [content, editor]);

  // 清理函数
  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  if (!editor) {
    return (
      <div className="border border-gray-300 rounded-lg p-8 text-center">
        <div className="text-gray-500">加载编辑器中...</div>
      </div>
    );
  }

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* 工具栏 */}
      <div className="border-b border-gray-300 bg-gray-50 p-2 flex items-center justify-between flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {/* 标题 */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('heading', { level: 1 })
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              H1
            </button>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('heading', { level: 2 })
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              H2
            </button>
            <button
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('heading', { level: 3 })
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              H3
            </button>
          </div>

          {/* 分割线 */}
          <div className="w-px h-6 bg-gray-300"></div>

          {/* 文本格式化 */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('bold')
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              <strong>B</strong>
            </button>
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('italic')
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              <em>I</em>
            </button>
          </div>

          {/* 分割线 */}
          <div className="w-px h-6 bg-gray-300"></div>

          {/* 列表 */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('bulletList')
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              • 列表
            </button>
            <button
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('orderedList')
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              1. 列表
            </button>
          </div>

          {/* 分割线 */}
          <div className="w-px h-6 bg-gray-300"></div>

          {/* 其他功能 */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => editor.chain().focus().setParagraph().run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('paragraph')
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              段落
            </button>
            <button
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`px-2 py-1 text-sm rounded ${
                editor.isActive('blockquote')
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
              disabled={readOnly}
            >
              " 引用
            </button>
            <button
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              className="px-2 py-1 text-sm rounded bg-white text-gray-700 hover:bg-gray-100"
              disabled={readOnly}
            >
              —
            </button>
          </div>
        </div>

        {/* 右侧状态和控制 */}
        <div className="flex items-center gap-2">
          {/* 在线用户列表 */}
          {onlineUsers.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                {onlineUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-300 rounded text-xs"
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: user.color }}
                      title={user.username}
                    ></div>
                    <span className="text-gray-700">{user.username}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 保存状态 */}
          <div className="flex items-center gap-2 text-sm">
            {saveStatus === 'saving' && (
              <span className="text-yellow-600">保存中...</span>
            )}
            {saveStatus === 'saved' && (
              <span className="text-green-600">✓ 已保存</span>
            )}
            {saveStatus === 'error' && (
              <span className="text-red-600">保存失败</span>
            )}
          </div>

          {/* 连接状态 */}
          <div className={`w-2 h-2 rounded-full ${
            isConnected ? 'bg-green-500' : 'bg-red-500'
          }`} title={isConnected ? '已连接' : '未连接'}></div>

          {/* 手动保存按钮 */}
          {!readOnly && (
            <button
              onClick={handleSave}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              disabled={saveStatus === 'saving'}
            >
              保存
            </button>
          )}
        </div>
      </div>



      {/* 编辑器内容区域 */}
      <div className="bg-white relative h-[500px] overflow-y-auto">
        <div 
          ref={editorContentRef}
          className="relative z-10 min-h-[400px] p-4"
        >
          <EditorContent editor={editor} />
        </div>
        
        {/* 本地协作者光标overlay */}
        <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
          {localCollaborators.map((collaborator) => {
            if (!collaborator.cursorPosition) return null;
            
            const cursorId = collaborator.id.slice(-4); // 获取用户ID后四位
            const shortUsername = collaborator.username.includes('_') 
              ? collaborator.username.split('_')[0] 
              : collaborator.username;
            
            console.log('渲染协作者光标:', collaborator.username, collaborator.cursorPosition);
            
            return (
              <div
                key={collaborator.id}
                className="absolute flex flex-col items-center"
                style={{
                  left: `${collaborator.cursorPosition.x}px`,
                  top: `${collaborator.cursorPosition.y}px`,
                  transform: 'translateX(-50%)'
                }}
              >
                {/* 光标指示 */}
                <div
                  className="w-2 h-12 rounded bg-current opacity-80"
                  style={{ backgroundColor: collaborator.color }}
                />
                
                {/* 用户标签 */}
                <div
                  className="mt-1 flex items-center gap-1 px-2 py-1 bg-white border-2 border-current rounded text-xs shadow-lg z-30"
                  style={{ borderColor: collaborator.color }}
                >
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: collaborator.color }}
                  ></div>
                  <span className="text-gray-700">{shortUsername} ({cursorId})</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 字数统计和状态 */}
      <div className="border-t border-gray-300 bg-gray-50 px-4 py-2 text-sm text-gray-500 flex justify-between items-center">
        <div>
          字数: {editor.getHTML().replace(/<[^>]*>/g, '').replace(/\s+/g, '').length}
        </div>
        <div className="flex items-center gap-4">
          {readOnly && (
            <span className="text-orange-600 font-medium">只读模式</span>
          )}
          <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
            {isConnected ? '已连接到协作服务器' : '未连接到协作服务器'}
          </span>
        </div>
      </div>
    </div>
  );
}