"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CreateDocumentPage() {
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    const createDocument = async () => {
      setIsCreating(true);
      setError('');

      try {
        // 从localStorage获取token
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        // 获取用户信息
        const userResponse = await fetch('/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!userResponse.ok) {
          router.push('/auth/login');
          return;
        }

        const userData = await userResponse.json();
        
        // 创建新文档（使用更随机的ID避免冲突）
        const documentId = `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const createResponse = await fetch('/api/documents/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            id: documentId,
            title: '新文档',
            content: '<p>开始写作...</p>'
          })
        });

        if (createResponse.ok) {
          // 文档创建成功，跳转到编辑页面
          router.push(`/doc/${documentId}`);
        } else {
          const errorData = await createResponse.json();
          setError(`创建文档失败: ${errorData.error}`);
          setIsCreating(false);
        }
      } catch (error) {
        console.error('创建文档时出错:', error);
        setError('创建文档时出错，请稍后重试');
        setIsCreating(false);
      }
    };

    createDocument();
  }, [router]);

  if (isCreating) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">正在创建文档...</h2>
          <p className="text-gray-600">请稍候，我们正在为您准备新的写作空间。</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">创建文档失败</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="flex space-x-4">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              重试
            </button>
            <button
              onClick={() => router.push('/')}
              className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
            >
              返回首页
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}