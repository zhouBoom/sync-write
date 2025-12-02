'use client';

import { useEffect, useState } from 'react';
import io from 'socket.io-client';

export default function TestConnection() {
  const [status, setStatus] = useState<string>('未连接');
  const [messages, setMessages] = useState<string[]>([]);
  const [socket, setSocket] = useState<WebSocket | null>(null);

  useEffect(() => {
    const addMessage = (msg: string) => {
      setMessages(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);
    };

    addMessage('开始连接WebSocket服务器...');
    
    const newSocket = io('http://localhost:3002', {
      auth: {
        token: 'test-token',
        userId: 'test-user',
        username: '测试用户'
      },
      transports: ['websocket', 'polling'],
      reconnection: true
    });

    newSocket.on('connect', () => {
      setStatus('已连接');
      addMessage('连接成功!');
      
      // 加入测试房间
      newSocket.emit('join-document', {
        documentId: 'test-doc',
        userId: 'test-user',
        username: '测试用户'
      });
    });

    newSocket.on('disconnect', () => {
      setStatus('已断开');
      addMessage('连接断开!');
    });

    newSocket.on('connect_error', (error) => {
      setStatus('连接错误');
      addMessage(`连接错误: ${error.message}`);
    });

    newSocket.on('error', (error) => {
      addMessage(`错误: ${error.message}`);
    });

    newSocket.on('users-list', (data) => {
      addMessage(`收到用户列表: ${JSON.stringify(data)}`);
    });

    newSocket.on('user-joined', (data) => {
      addMessage(`用户加入: ${JSON.stringify(data)}`);
    });

    newSocket.on('user-left', (data) => {
      addMessage(`用户离开: ${JSON.stringify(data)}`);
    });

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const sendTestMessage = () => {
    if (socket) {
      socket.emit('content-update', {
        documentId: 'test-doc',
        content: '测试内容',
        userId: 'test-user'
      });
      setMessages(prev => [...prev, `${new Date().toLocaleTimeString()}: 发送了测试消息`]);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">WebSocket连接测试</h1>
      
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <span className="text-lg">状态: </span>
          <span className={`px-3 py-1 rounded text-white ${
            status === '已连接' ? 'bg-green-500' : 
            status === '连接错误' ? 'bg-red-500' : 
            status === '已断开' ? 'bg-gray-500' : 'bg-yellow-500'
          }`}>
            {status}
          </span>
        </div>
        
        <button 
          onClick={sendTestMessage}
          disabled={status !== '已连接'}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          发送测试消息
        </button>
      </div>

      <div className="bg-gray-100 p-4 rounded-lg">
        <h2 className="text-xl font-semibold mb-3">消息日志</h2>
        <div className="bg-white p-3 rounded border max-h-96 overflow-y-auto font-mono text-sm">
          {messages.length === 0 ? (
            <p className="text-gray-500">暂无消息...</p>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className="mb-1 text-gray-700">
                {msg}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}