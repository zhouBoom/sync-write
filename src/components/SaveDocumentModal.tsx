"use client";

import { useState, useEffect } from 'react';

interface SaveDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (title: string) => void;
  isLoading?: boolean;
}

export default function SaveDocumentModal({ 
  isOpen, 
  onClose, 
  onSave, 
  isLoading = false 
}: SaveDocumentModalProps) {
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      setError('文档名称不能为空');
      return;
    }

    if (title.length > 100) {
      setError('文档名称不能超过100个字符');
      return;
    }

    onSave(title.trim());
  };

  const handleClose = () => {
    if (!isLoading) {
      setTitle('');
      setError('');
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity z-50">
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
          <div className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg">
            <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
                  <h3 className="text-base font-semibold leading-6 text-gray-900 mb-4">
                    保存文档
                  </h3>
                  
                  <form onSubmit={handleSubmit} className="w-full">
                    <div className="mb-4">
                      <label htmlFor="document-title" className="block text-sm font-medium text-gray-700 mb-2">
                        文档名称 *
                      </label>
                      <input
                        type="text"
                        id="document-title"
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                          setError('');
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                        placeholder="请输入文档名称"
                        disabled={isLoading}
                        autoFocus
                        maxLength={100}
                      />
                      {error && (
                        <p className="mt-1 text-sm text-red-600">{error}</p>
                      )}
                      <p className="mt-1 text-xs text-gray-500">
                        {title.length}/100 字符
                      </p>
                    </div>
                  </form>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
              <button
                type="button"
                className="inline-flex w-full justify-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 sm:ml-3 sm:w-auto"
                onClick={handleSubmit}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    保存中...
                  </>
                ) : (
                  '确认保存'
                )}
              </button>
              <button
                type="button"
                className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto"
                onClick={handleClose}
                disabled={isLoading}
              >
                取消
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}