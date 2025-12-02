"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useState, useRef } from 'react';
import { Socket } from 'socket.io-client';
import io from 'socket.io-client';
import { Version } from '@/lib/document-storage';

// WebSocket服务器配置
const SOCKET_SERVER_URL = process.env.NODE_ENV === 'production' 
  ? process.env.NEXT_PUBLIC_SOCKET_URL || 'https://your-domain.com'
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
  const saveTimeoutRef = useRef<NodeJS.Timeout>();
  
  // 版本历史相关状态
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [versions, setVersions] = useState<Version[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareBaseVersion, setCompareBaseVersion] = useState<Version | null>(null);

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
        class: 'prose prose-sm sm:prose-base lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[300px] p-4 text-gray-900',
      },
      placeholder,
    },
  });

  // 使用ref存储最新的editor引用
  const editorRef = useRef(editor);
  useEffect(() => {
    editorRef.current = editor;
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

  // 获取版本列表
  const fetchVersions = async () => {
    try {
      const response = await fetch(`/api/documents/${documentId}?versions=true`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setVersions(data.versions || []);
    } catch (error) {
      console.error('获取版本列表失败:', error);
      alert('获取版本列表失败');
    }
  };

  // 获取指定版本详情
  const fetchVersion = async (versionId: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}?versionId=${versionId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setSelectedVersion(data.version);
    } catch (error) {
      console.error('获取版本详情失败:', error);
      alert('获取版本详情失败');
    }
  };

  // 文本diff对比函数
  const getDiff = (text1: string, text2: string) => {
    // 简单的文本diff实现
    return (
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-50 p-4 rounded border border-gray-300">
          <h3 className="font-medium mb-2 text-gray-700">当前版本</h3>
          <pre className="whitespace-pre-wrap break-all text-sm max-h-[600px] overflow-auto">{text1}</pre>
        </div>
        <div className="bg-gray-50 p-4 rounded border border-gray-300">
          <h3 className="font-medium mb-2 text-gray-700">历史版本</h3>
          <pre className="whitespace-pre-wrap break-all text-sm max-h-[600px] overflow-auto">{text2}</pre>
        </div>
      </div>
    );
  };

  // 恢复版本
  const restoreVersion = (version: Version) => {
    if (!editor) return;
    editor.commands.setContent(version.content);
    setShowVersionModal(false);
    alert('已将该版本内容恢复到编辑器，请注意需要手动点击保存才能更新正式文档');
  };

  // 打开版本列表
  const openVersionModal = () => {
    fetchVersions();
    setShowVersionModal(true);
    setCompareMode(false);
    setSelectedVersion(null);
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
      if (data.userId !== userId && editorRef.current) {
        editorRef.current.commands.setContent(data.content, false);
      }
    });

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSocket(() => newSocket);
  }, [token, documentId, userId, username, readOnly, editorRef]);

  // 同步内容变化
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, false);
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
              &quot; 引用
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

          {/* 版本历史按钮 */}
          <button
            onClick={openVersionModal}
            className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
          >
            版本历史
          </button>
          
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
      {showVersionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-semibold">版本历史</h2>
              <button
                onClick={() => setShowVersionModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {!compareMode && !selectedVersion && (
              <div className="p-4 overflow-y-auto max-h-[70vh]">
                <div className="grid grid-cols-4 gap-2 mb-4 text-sm font-medium text-gray-700 border-b border-gray-200 pb-2">
                  <div>版本号</div>
                  <div>保存时间</div>
                  <div>保存人</div>
                  <div className="text-right">操作</div>
                </div>
                {versions.map((version, index) => (
                  <div key={version.versionId} className="grid grid-cols-4 gap-2 mb-2 py-2 border-b border-gray-100 items-center">
                    <div className="text-sm">v{index + 1}</div>
                    <div className="text-sm text-gray-600">{new Date(version.savedAt).toLocaleString('zh-CN')}</div>
                    <div className="text-sm">{version.savedBy}</div>
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => {
                          setCompareBaseVersion(version);
                          setCompareMode(true);
                        }}
                        className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
                      >
                        对比
                      </button>
                      <button
                        onClick={() => fetchVersion(version.versionId)}
                        className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                      >
                        查看
                      </button>
                      {!readOnly && (
                        <button
                          onClick={() => restoreVersion(version)}
                          className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                        >
                          恢复
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedVersion && !compareMode && (
              <div className="p-4 overflow-y-auto max-h-[70vh]">
                <div className="mb-4">
                  <div className="text-sm text-gray-600 mb-2">
                    <span className="font-medium">版本号:</span> v{versions.findIndex(v => v.versionId === selectedVersion.versionId) + 1}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    <span className="font-medium">保存时间:</span> {new Date(selectedVersion.savedAt).toLocaleString('zh-CN')}
                  </div>
                  <div className="text-sm text-gray-600 mb-4">
                    <span className="font-medium">保存人:</span> {selectedVersion.savedBy}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setCompareBaseVersion(selectedVersion);
                        setCompareMode(true);
                      }}
                      className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      对比当前版本
                    </button>
                    <button
                      onClick={() => setSelectedVersion(null)}
                      className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                    >
                      返回列表
                    </button>
                    {!readOnly && (
                      <button
                        onClick={() => restoreVersion(selectedVersion)}
                        className="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600"
                      >
                        恢复此版本
                      </button>
                    )}
                  </div>
                </div>
                <div className="bg-gray-50 p-4 rounded border border-gray-300">
                  <h3 className="font-medium mb-2 text-gray-700">版本内容</h3>
                  <pre className="whitespace-pre-wrap break-all text-sm max-h-[500px] overflow-auto">{selectedVersion.content}</pre>
                </div>
              </div>
            )}

            {compareMode && compareBaseVersion && (
              <div className="p-4 overflow-y-auto max-h-[70vh]">
                <div className="mb-4 flex gap-2">
                  <button
                    onClick={() => setCompareMode(false)}
                    className="px-3 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                  >
                    返回版本列表
                  </button>
                  {!readOnly && (
                    <button
                      onClick={() => restoreVersion(compareBaseVersion)}
                      className="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600"
                    >
                      恢复此版本
                    </button>
                  )}
                </div>
                {getDiff(editor?.getHTML() || '', compareBaseVersion.content)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}