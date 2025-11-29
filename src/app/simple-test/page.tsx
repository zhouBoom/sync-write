"use client";

import { useEffect, useState } from 'react';

export default function SimpleTest() {
  const [status, setStatus] = useState('检查中...');
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    const addLog = (msg: string) => {
      setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${msg}`]);
    };

    addLog('开始简单连接测试...');
    
    // 检查WebSocket服务器是否可访问
    fetch('http://localhost:3002/socket.io/')
      .then(response => {
        if (response.ok) {
          setStatus('✅ WebSocket服务器可访问');
          addLog('WebSocket服务器响应正常');
        } else {
          setStatus('❌ WebSocket服务器响应异常');
          addLog(`HTTP状态: ${response.status}`);
        }
      })
      .catch(error => {
        setStatus('❌ 无法连接WebSocket服务器');
        addLog(`连接错误: ${error.message}`);
      });

    // 测试Socket.io端点
    setTimeout(() => {
      fetch('http://localhost:3002/socket.io/?EIO=4&transport=polling')
        .then(response => {
          if (response.ok) {
            addLog('Socket.io轮询端点正常');
            return response.text();
          } else {
            throw new Error(`HTTP ${response.status}`);
          }
        })
        .then(data => {
          addLog(`Socket.io响应: ${data.substring(0, 50)}...`);
        })
        .catch(error => {
          addLog(`Socket.io测试失败: ${error.message}`);
        });
    }, 1000);

  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">简单连接测试</h1>
        
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">服务器状态</h2>
          <div className="text-lg font-medium p-4 rounded-lg bg-gray-50">
            {status}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">测试日志</h2>
          <div className="bg-gray-50 rounded-md p-4 h-64 overflow-y-auto font-mono text-sm">
            {logs.map((log, index) => (
              <div key={index} className="mb-1">
                {log}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 bg-blue-50 p-4 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">下一步建议</h3>
          <ul className="text-blue-800 text-sm space-y-1">
            <li>• 如果显示服务器可访问，说明WebSocket服务器正常运行</li>
            <li>• 如果显示连接失败，请检查WebSocket服务器日志</li>
            <li>• 可以尝试重新启动WebSocket服务器</li>
          </ul>
        </div>
      </div>
    </div>
  );
}