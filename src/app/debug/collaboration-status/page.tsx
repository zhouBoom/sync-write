"use client";

import { useEffect, useState } from 'react';
import io from 'socket.io-client';

interface OnlineUser {
  id: string;
  username: string;
}

export default function CollaborationStatusPage() {
  const [socket, setSocket] = useState<any>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);

  useEffect(() => {
    // 创建WebSocket连接
    const newSocket = io('http://localhost:3002', {
      auth: {
        token: 'status-token',
        userId: 'status-user',
        username: '状态监控'
      },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      setMessages(prev => [...prev, '✅ WebSocket连接成功']);
      newSocket.emit('join-document', {
        documentId: 'test-doc-123',
        userId: 'status-user',
        username: '状态监控'
      });
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      setMessages(prev => [...prev, '❌ WebSocket连接断开']);
    });

    newSocket.on('users-list', (data: { users: OnlineUser[] }) => {
      setOnlineUsers(data.users.filter(u => u.id !== 'status-user'));
      setMessages(prev => [...prev, `👥 用户列表更新: ${data.users.length} 个用户`]);
    });

    newSocket.on('user-joined', (data: { users: OnlineUser[] }) => {
      setOnlineUsers(data.users.filter(u => u.id !== 'status-user'));
      setMessages(prev => [...prev, `➕ 有用户加入文档`]);
    });

    newSocket.on('user-left', (data: { users: OnlineUser[] }) => {
      setOnlineUsers(data.users.filter(u => u.id !== 'status-user'));
      setMessages(prev => [...prev, `➖ 有用户离开文档`]);
    });

    newSocket.on('content-update', (data: any) => {
      setMessages(prev => [...prev, `📝 文档内容更新`]);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900 mr-4">协作状态监控</h1>
              <span className="text-gray-500">|</span>
              <span className="ml-4 text-gray-700">文档: test-doc-123</span>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                isConnected 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {isConnected ? '🟢 已连接' : '🔴 未连接'}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容区域 */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 在线用户 */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">在线用户</h2>
            {onlineUsers.length === 0 ? (
              <p className="text-gray-500">当前没有其他用户在线</p>
            ) : (
              <div className="space-y-3">
                {onlineUsers.map((user) => (
                  <div key={user.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">
                        {user.username.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{user.username}</p>
                      <p className="text-sm text-gray-500">ID: {user.id}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 活动日志 */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">活动日志</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {messages.length === 0 ? (
                <p className="text-gray-500">暂无活动记录</p>
              ) : (
                messages.map((message, index) => (
                  <div key={index} className="text-sm text-gray-600 p-2 bg-gray-50 rounded">
                    <span className="text-gray-400">[{new Date().toLocaleTimeString('zh-CN')}]</span> {message}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* 测试说明 */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">协作测试指南</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-blue-800 mb-2">测试页面:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• <a href="/debug/editor-test" className="underline" target="_blank">用户1 - 测试用户</a></li>
                <li>• <a href="/debug/editor-test-user2" className="underline" target="_blank">用户2 - 用户2</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-blue-800 mb-2">预期行为:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• 两个用户同时在线时会显示在这里</li>
                <li>• 任意用户编辑内容时会有日志显示</li>
                <li>• 用户加入/离开会有相应提示</li>
                <li>• 文档内容更新会实时同步</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}