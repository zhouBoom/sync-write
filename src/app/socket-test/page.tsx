"use client";

import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket-client';

export default function SocketTest() {
  const [connectionStatus, setConnectionStatus] = useState('连接中...');
  const [messages, setMessages] = useState<string[]>([]);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setConnectionStatus('✅ 已连接');
      addMessage('WebSocket连接成功');
    };

    const handleDisconnect = (reason: string) => {
      setConnectionStatus('❌ 断开连接');
      addMessage(`WebSocket断开连接: ${reason}`);
    };

    const handleConnectError = (error: unknown) => {
      setConnectionStatus('❌ 连接错误');
      addMessage(`WebSocket连接错误: ${error instanceof Error ? error.message : String(error)}`);
    };

    const addMessage = (message: string) => {
      setMessages(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    // 测试加入文档
    setTimeout(() => {
      if (socket.connected) {
        socket.emit('join-document', {
          documentId: 'test-document',
          username: '测试用户',
          userId: 'test-user-id'
        });
        addMessage('加入测试文档房间');
      }
    }, 1000);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">WebSocket连接测试</h1>
        
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">连接状态</h2>
          <div className="text-lg font-medium">
            {connectionStatus}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">消息日志</h2>
          <div className="bg-gray-50 rounded-md p-4 h-64 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-gray-500">暂无消息...</p>
            ) : (
              <div className="space-y-2">
                {messages.map((message, index) => (
                  <div key={index} className="text-sm font-mono">
                    {message}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 text-sm text-gray-600">
          <p>• WebSocket服务器应该在端口3002运行</p>
          <p>• 如果显示连接错误，请检查WebSocket服务器是否启动</p>
          <p>• 测试连接成功后，可以返回协作文档页面</p>
        </div>
      </div>
    </div>
  );
}