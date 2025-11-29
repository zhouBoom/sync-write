'use client'

import Link from 'next/link'
import { useAuth } from '@/lib/useAuth'
import { useEffect } from 'react'

export default function Home() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-full mx-auto px-6 sm:px-8 lg:px-12">
          <div className="flex justify-between h-20">
            <div className="flex items-center">
              <h1 className="text-3xl font-bold text-gray-900">SyncWrite</h1>
            </div>
            <div className="flex items-center space-x-6">
              {user ? (
                <>
                  <span className="text-gray-700 text-lg font-medium">
                    欢迎, {user.username}
                  </span>
                  <button
                    onClick={() => {
                      localStorage.removeItem('syncwrite_token')
                      window.location.href = '/auth/login'
                    }}
                    className="text-gray-500 hover:text-gray-700 px-4 py-2 rounded-md text-lg font-medium transition duration-200"
                  >
                    退出登录
                  </button>
                </>
              ) : (
                <Link 
                  href="/auth/login"
                  className="text-gray-500 hover:text-gray-700 px-4 py-2 rounded-md text-lg font-medium transition duration-200"
                >
                  登录
                </Link>
              )}
              <Link 
                href="/doc/demo"
                className="bg-indigo-600 text-white px-6 py-3 rounded-md text-lg font-medium hover:bg-indigo-700 transition duration-200"
              >
                开始写作
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容 */}
      <main className="max-w-full mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-5xl font-extrabold text-gray-900 sm:text-6xl">
            现代化文档编辑器
          </h2>
          <p className="mt-6 text-2xl text-gray-600 max-w-4xl mx-auto">
            使用 Tiptap 富文本编辑器构建的协作写作平台
          </p>
          
          <div className="mt-10 flex justify-center space-x-6">
            {user ? (
              <Link
                href="/doc/demo"
                className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition duration-200"
              >
                开始写作
              </Link>
            ) : (
              <Link
                href="/auth/login"
                className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition duration-200"
              >
                登录账户
              </Link>
            )}
            <Link
              href="/doc/sample-document"
              className="inline-flex items-center px-8 py-4 border border-gray-300 text-lg font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition duration-200"
            >
              试用编辑器
            </Link>
          </div>
        </div>

        {/* 功能展示 */}
        <div className="mt-20">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-3 max-w-6xl mx-auto">
            <div className="text-center">
              <div className="text-8xl mb-6">📝</div>
              <h3 className="text-xl font-medium text-gray-900 mb-4">富文本编辑</h3>
              <p className="text-lg text-gray-600">
                支持粗体、斜体、标题、列表等多种格式
              </p>
            </div>
            <div className="text-center">
              <div className="text-8xl mb-6">🎨</div>
              <h3 className="text-xl font-medium text-gray-900 mb-4">现代界面</h3>
              <p className="text-lg text-gray-600">
                使用 Tailwind CSS 构建的美观界面
              </p>
            </div>
            <div className="text-center">
              <div className="text-8xl mb-6">⚡</div>
              <h3 className="text-xl font-medium text-gray-900 mb-4">高性能</h3>
              <p className="text-lg text-gray-600">
                基于 Next.js 和 TypeScript 的高性能应用
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}