'use client';

import CollaborativeEditor from '@/components/CollaborativeEditor';

// Mock auth token for testing
const MOCK_TOKEN = 'test-token-123';

export default function CursorTestPage() {
  const userId = 'current_user_456';
  const username = '当前用户_456';
  const documentId = 'test-document-789';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">本地协作者光标测试</h1>
          <p className="text-gray-600 mt-2">
            这是一个本地模拟的协作者光标展示功能，不涉及后端同步。
            当您移动编辑器中的光标时，会看到两个模拟协作者的光标也会跟随变化。
          </p>
          
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-medium text-blue-900 mb-2">功能特性：</h3>
            <ul className="list-disc list-inside text-sm text-blue-700 space-y-1">
              <li>彩色光标展示（从固定颜色池选取）</li>
              <li>光标位置跟随当前用户选择位置动态变化</li>
              <li>每个光标显示用户ID后四位</li>
              <li>使用overlay绝对定位，不修改编辑器内容</li>
              <li>完全本地模拟，无需后端同步</li>
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <CollaborativeEditor
            documentId={documentId}
            userId={userId}
            username={username}
            placeholder="尝试在编辑器中移动光标，查看本地协作者光标的反应..."
            token={MOCK_TOKEN}
            readOnly={false}
          />
        </div>
      </div>
    </div>
  );
}