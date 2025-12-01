'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function Home() {
    const router = useRouter();
    const [token, setToken] = React.useState('');
  const [user, setUser] = React.useState<{ id: string; username: string } | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Toggle sidebar collapse
  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  // Check login status on component mount
  React.useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      setToken(savedToken);
      fetchUserInfo(savedToken);
    } else {
      setIsLoading(false);
    }
  }, []);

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
        }
      } catch (error) {
        console.error('Error fetching user info:', error);
      } finally {
        setIsLoading(false);
      }
    };

    // Handle logout
    const handleLogout = () => {
      localStorage.removeItem('token');
      setToken('');
      setUser(null);
      window.location.href = '/';
    };
  return (
    <div className="flex h-screen overflow-hidden">
      {/* 左侧菜单 */}
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        onToggleCollapse={toggleSidebar} 
      />

      {/* 主要内容区域 */}
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* 导航栏 */}
        <nav className="bg-white shadow-sm border-b h-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">SyncWrite</h1>
            </div>
            <div className="ml-auto flex items-center space-x-4">
              {user ? (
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
                  <Link 
                    href="/doc/create"
                    className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                  >
                    开始写作
                  </Link>
                </div>
              ) : (
                <>
                  <Link 
                    href="/auth/login"
                    className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                  >
                    登录
                  </Link>
                  <Link 
                    href="/doc/create"
                    className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                  >
                    开始写作
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>

        {/* 主要内容 */}
        <main className="flex-1 overflow-y-auto p-8">
        <div className="text-center">
          <h2 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
            现代化文档编辑器
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            使用 Tiptap 富文本编辑器构建的协作写作平台
          </p>
          
          <div className="mt-8 flex justify-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <Link
                  href="/doc/create"
                  className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  开始写作
                </Link>
                <button 
                  onClick={handleLogout}
                  className="inline-flex items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  退出登录
                </button>
              </div>
            ) : (
              <>                  
                <Link
                  href="/auth/login"
                  className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  登录账户
                </Link>
                <Link
                  href="/doc/sample-document"
                  className="inline-flex items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  试用编辑器
                </Link>
              </>
            )}
          </div>
        </div>

        {/* 功能展示 */}
        <div className="mt-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="text-center">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-lg font-medium text-gray-900">富文本编辑</h3>
              <p className="mt-2 text-gray-600">
                支持粗体、斜体、标题、列表等多种格式
              </p>
            </div>
            <div className="text-center">
              <div className="text-6xl mb-4">🎨</div>
              <h3 className="text-lg font-medium text-gray-900">现代界面</h3>
              <p className="mt-2 text-gray-600">
                使用 Tailwind CSS 构建的美观界面
              </p>
            </div>
            <div className="text-center">
              <div className="text-6xl mb-4">⚡</div>
              <h3 className="text-lg font-medium text-gray-900">高性能</h3>
              <p className="mt-2 text-gray-600">
                基于 Next.js 和 TypeScript 的高性能应用
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
