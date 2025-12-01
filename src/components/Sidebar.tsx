'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const [activeItem, setActiveItem] = useState<string>(() => {
    if (pathname === '/') return 'home';
    if (pathname.startsWith('/documents')) return 'documents';
    if (pathname.startsWith('/recycle')) return 'recycle';
    return '';
  });

  const menuItems = [
    { id: 'home', label: '首页', icon: '🏠', href: '/' },
    { id: 'documents', label: '文档列表', icon: '📄', href: '/documents' },
    { id: 'recycle', label: '回收站', icon: '🗑️', href: '/recycle' },
  ];

  return (
    <div className={`h-screen bg-white border-r border-gray-200 transition-all duration-300 ${
      isCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* 顶部区域 */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        {!isCollapsed && (
          <h1 className="text-xl font-bold text-gray-900">SyncWrite</h1>
        )}
        <button
          onClick={onToggle}
          className="p-2 rounded-md hover:bg-gray-100 transition-colors"
          aria-label={isCollapsed ? '展开菜单' : '折叠菜单'}
        >
          {isCollapsed ? '▶️' : '◀️'}
        </button>
      </div>

      {/* 菜单列表 */}
      <nav className="mt-4">
        <ul className="space-y-2 px-2">
          {menuItems.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className={`flex items-center space-x-3 p-3 rounded-md transition-colors ${
                  activeItem === item.id
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                onClick={() => setActiveItem(item.id)}
              >
                <span className="text-xl">{item.icon}</span>
                {!isCollapsed && (
                  <span className="font-medium">{item.label}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* 底部区域 */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
        {!isCollapsed && (
          <p className="text-xs text-gray-500 text-center">
            现代化文档编辑器
          </p>
        )}
      </div>
    </div>
  );
}