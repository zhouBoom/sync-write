import Link from 'next/link';
import { auth, signOut } from '@/app/api/auth/[...nextauth]/route';
import { submitNewResult } from '@/app/actions';
import { useState } from 'react';

export default async function Home() {
  const session = await auth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleSubmitTestResult = async () => {
    setIsSubmitting(true);
    setSubmitResult(null);

    try {
      const result = await submitNewResult(
        Math.floor(Math.random() * 101), // 随机分数 0-100
        Math.floor(Math.random() * 1000) // 随机延迟 0-1000ms
      );

      if (result.success) {
        setSubmitResult({
          success: true,
          message: `评测结果提交成功！分数: ${result.data?.score}, 延迟: ${result.data?.latencyMs}ms`,
        });
      } else {
        setSubmitResult({
          success: false,
          message: result.error || '提交失败',
        });
      }
    } catch (error) {
      setSubmitResult({
        success: false,
        message: '发生未知错误',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 导航栏 */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">SyncWrite</h1>
            </div>
            <div className="flex items-center space-x-4">
              {session?.user ? (
                <>
                  <span className="text-gray-700 text-sm">
                    欢迎, {session.user.name || session.user.email}
                  </span>
                  <form action={async () => {
                    'use server';
                    await signOut();
                  }}>
                    <button 
                      type="submit"
                      className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                    >
                      退出登录
                    </button>
                  </form>
                </>
              ) : (
                <Link 
                  href="/login"
                  className="text-gray-500 hover:text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                >
                  登录
                </Link>
              )}
              <Link 
                href="/doc/demo"
                className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
              >
                开始写作
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* 主要内容 */}
      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
            现代化文档编辑器
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            使用 Tiptap 富文本编辑器构建的协作写作平台
          </p>
          
          <div className="mt-8 flex justify-center space-x-4">
            {session?.user ? (
              <>
                <button
                  onClick={handleSubmitTestResult}
                  disabled={isSubmitting}
                  className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? '提交中...' : '提交评测数据'}
                </button>
                <Link
                  href="/doc/sample-document"
                  className="inline-flex items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  试用编辑器
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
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

          {/* 提交结果反馈 */}
          {submitResult && (
            <div className={`mt-6 p-4 rounded-md ${submitResult.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {submitResult.message}
            </div>
          )}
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
  )
}