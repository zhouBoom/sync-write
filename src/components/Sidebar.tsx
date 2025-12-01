'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HomeIcon, DocumentIcon, TrashIcon, Bars3Icon, XMarkIcon, ClipboardDocumentCheckIcon } from '@heroicons/react/24/outline';

const menuItems = [
  { name: '首页', path: '/', icon: HomeIcon },
  { name: '文档列表', path: '/documents', icon: DocumentIcon },
  { name: '权限审批', path: '/permission-approval', icon: ClipboardDocumentCheckIcon },
  { name: '回收站', path: '/trash', icon: TrashIcon },
];

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();

  const toggleCollapse = () => setIsCollapsed(!isCollapsed);
  const toggleMobileMenu = () => setIsMobileOpen(!isMobileOpen);

  return (
    <> 
      {/* Mobile menu button */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <button
          onClick={toggleMobileMenu}
          className="p-2 rounded-md bg-white shadow-lg hover:bg-gray-50"
        >
          {isMobileOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <div
        className={`
          fixed top-0 left-0 h-full bg-white shadow-md z-40 transition-all duration-300
          ${isCollapsed ? 'w-16' : 'w-64'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b">
          {!isCollapsed && (
            <h1 className="text-xl font-bold text-gray-900">SyncWrite</h1>
          )}
          <button
            onClick={toggleCollapse}
            className="p-2 rounded-md hover:bg-gray-50 md:block hidden"
          >
            {isCollapsed ? <Bars3Icon className="h-5 w-5" /> : <XMarkIcon className="h-5 w-5" />}
          </button>
        </div>

        {/* Menu items */}
        <nav className="mt-4">
          {menuItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.name}
                href={item.path}
                className={`
                  flex items-center px-4 py-3 transition-colors duration-200
                  ${isActive ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'}
                `}
                onClick={() => setIsMobileOpen(false)}
              >
                <item.icon className="h-5 w-5 mr-3" />
                {!isCollapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Main content padding */}
      <style jsx>{`
        body {
          transition: margin-left 0.3s ease;
        }
        body.sidebar-collapsed main {
          margin-left: 64px !important;
        }
        body.sidebar-expanded main {
          margin-left: 256px !important;
        }
      `}</style>
    </>
  );
}
