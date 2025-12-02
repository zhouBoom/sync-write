"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useState, useRef } from 'react';
import { Socket } from 'socket.io-client';
import io from 'socket.io-client';
import VersionHistoryModal from './VersionHistoryModal';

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

export default function CollaborativeEditor({ 
  documentId, 
  userId, 
  username, 
  content = '', 
  onChange, 
  placeholder = '开始输入...',
  token,
  readOnly = false
}: CollaborativeEditorProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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
      // 发送光标位置变化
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
        class: 'prose prose-sm sm:prose-base lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[300px] p-4',
      },
    },
  });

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

  // 处理版本恢复
  const handleVersionRestore = (content: string) => {
    if (editor) {
      editor.commands.setContent(content);
      setIsVersionHistoryOpen(false);
      // 自动保存恢复的内容
      autoSave(content);
    }
  };

  // 手动保存（发布草稿到正式文档）
  const handleSave = async () => {
    if (!editor || readOnly) return;
    
    setSaveStatus('saving');
    
    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'publishDraft'
        })
      });

      if (response.ok) {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
        console.log('文档发布成功');
        alert('文档保存成功');
      } else {
        const error = await response.json();
        setSaveStatus('error');
        console.error('文档发布失败:', error);
        alert(`保存失败: ${error.error}`);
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
        editor.commands.setContent(data.content);
      }
    });

    setSocket(newSocket);
  }, [token, documentId, userId, username, readOnly]);

  // 同步内容变化
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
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

        {/* 版本历史按钮 */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsVersionHistoryOpen(true)}
            className="px-2 py-1 text-sm rounded bg-white text-gray-700 hover:bg-gray-100"
            title="版本历史"
          >
            <svg className="w-4 h-4 inline-block mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            版本历史
          </button>

          {/* 保存按钮 */}
          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving' || readOnly}
            className={`px-2 py-1 text-sm rounded ${
              saveStatus === 'saving'
                ? 'bg-yellow-500 text-white'
                : saveStatus === 'saved'
                ? 'bg-green-500 text-white'
                : 'bg-blue-500 text-white hover:bg-blue-600'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
            title="保存文档"
          >
            {saveStatus === 'saving' ? '保存中...' : saveStatus === 'saved' ? '已保存' : '保存'}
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



      {/* 编辑器内容 */}
      <div className="bg-white">
        <EditorContent editor={editor} />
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

      {/* 版本历史弹窗 */}
      <VersionHistoryModal
        isOpen={isVersionHistoryOpen}
        onClose={() => setIsVersionHistoryOpen(false)}
        documentId={documentId}
        token={token}
        onVersionRestore={handleVersionRestore}
      />
    </div>
  );
}