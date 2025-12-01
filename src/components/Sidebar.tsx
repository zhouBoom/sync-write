"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function Sidebar({
  isCollapsed = false,
  onToggleCollapse
}: SidebarProps) {
  const router = useRouter();
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // 菜单项配置
  const menuItems = [
    {
      id: 'home',
      path: '/',
      icon: '🏠',
      label: '首页'
    },
    {
      id: 'documents',
      path: '/documents',
      icon: '📄',
      label: '文档列表'
    },
    {
      id: 'trash',
      path: '/trash',
      icon: '🗑️',
      label: '回收站'
    }
  ];

  // 处理菜单项点击
  const handleMenuItemClick = (path: string) => {
    router.push(path);
    setCurrentPath(path);
  };

  return (
    <nav 
      className={`fixed top-0 left-0 h-full bg-white border-r border-gray-200 z-30 
        transition-all duration-300 ease-in-out flex flex-col 
        ${isCollapsed ? 'w-16' : 'w-64'}`}
    >
      {/* Logo区域 */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 h-16">
        <div className={`flex items-center ${isCollapsed ? 'justify-center w-full' : ''}`}>
          <h2 className={`font-bold text-xl text-blue-600 ${isCollapsed ? 'hidden' : 'block'}`}>
            SyncWrite
          </h2>
          {isCollapsed && (
            <span className="text-2xl">✏️</span>
          )}
        </div>
        {!isCollapsed && (
          <button
            onClick={onToggleCollapse}
            className="text-gray-500 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100"
            aria-label="收起菜单"
          >
            ←
          </button>
        )}
      </div>

      {/* 菜单列表 */}
      <ul className="flex-1 py-4 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = currentPath === item.path;
          return (
            <li key={item.id}>
              <button
                onClick={() => handleMenuItemClick(item.path)}
                className={`w-full flex items-center p-3 text-left transition-colors duration-200 
                  ${isActive 
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100'}
                `}
              >
                <span className="text-xl mr-3">{item.icon}</span>
                {!isCollapsed && (
                  <span className="font-medium">{item.label}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* 底部折叠/展开按钮 */}
      {isCollapsed && (
        <div className="p-2 border-t border-gray-200">
          <button
            onClick={onToggleCollapse}
            className="w-full text-gray-500 hover:text-gray-700 p-2 rounded-full hover:bg-gray-100 flex items-center justify-center"
            aria-label="展开菜单"
          >
            →
          </button>
        </div>
      )}
    </nav>
  );
}