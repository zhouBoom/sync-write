"use client";

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export default function DebugPage() {
  const [status, setStatus] = useState('检查中...');
  const [details, setDetails] = useState<string[]>([]);

  useEffect(() => {
    const testConnection = async () => {
      const addDetail = (msg: string) => {
        setDetails(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);
      };

      try {
        addDetail('开始WebSocket连接测试...');
        
        // 尝试连接WebSocket服务器
        const socket = io('http://localhost:3002', {
          transports: ['websocket', 'polling'],
          timeout: 5000,
          forceNew: true
        });

        socket.on('connect', () => {
          setStatus('✅ 连接成功');
          addDetail(`连接成功，ID: ${socket.id}`);
          
          // 测试加入文档
          socket.emit('join-document', {
            documentId: 'debug-test',
            username: 'Debug用户',
            userId: 'debug-user'
          });
          
          addDetail('已发送加入文档请求');
          
          setTimeout(() => {
            socket.disconnect();
            addDetail('测试完成，断开连接');
          }, 2000);
        });

        socket.on('connect_error', (error) => {
          setStatus('❌ 连接失败');
          addDetail(`连接错误: ${error.message}`);
        });

        socket.on('disconnect', (reason) => {
          addDetail(`断开连接: ${reason}`);
        });

        // 5秒后超时
        setTimeout(() => {
          if (socket.connected) {
            socket.disconnect();
          } else {
            setStatus('❌ 连接超时');
            addDetail('连接超时（5秒）');
          }
        }, 5000);

      } catch (error) {
        setStatus('❌ 测试失败');
        addDetail(`测试错误: ${error instanceof Error ? error.message : String(error)}`);
      }
    };

    testConnection();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">WebSocket连接调试</h1>
        
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">连接状态</h2>
          <div className="text-lg font-medium p-4 rounded-lg bg-gray-50">
            {status}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">详细日志</h2>
          <div className="bg-gray-50 rounded-md p-4 h-96 overflow-y-auto font-mono text-sm">
            {details.map((detail, index) => (
              <div key={index} className="mb-1">
                {detail}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="font-semibold mb-2">服务器状态</h3>
            <p>WebSocket服务器应该在端口3002运行</p>
            <p>如果显示连接失败，请检查服务器日志</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="font-semibold mb-2">常见问题</h3>
            <p>• 服务器未启动：运行 npm run dev:ws</p>
            <p>• 端口被占用：检查3002端口</p>
            <p>• 防火墙阻止：检查网络设置</p>
          </div>
        </div>
      </div>
    </div>
  );
}