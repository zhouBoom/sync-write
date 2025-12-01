"use client";

import { useState } from 'react';

interface PermissionRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentId: string;
  documentTitle: string;
  onSubmit: (documentId: string, reason: string) => Promise<void>;
}

export default function PermissionRequestModal({
  isOpen,
  onClose,
  documentId,
  documentTitle,
  onSubmit
}: PermissionRequestModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 处理提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 验证申请理由
    if (!reason.trim()) {
      setError('请输入申请理由');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      
      // 调用父组件传入的提交函数
      await onSubmit(documentId, reason);
      
      // 重置表单并关闭弹窗
      setReason('');
      onClose();
    } catch (err) {
      setError('申请提交失败，请重试');
      console.error('权限申请失败:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 处理关闭
  const handleClose = () => {
    setReason('');
    setError('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">申请编辑权限</h3>
            <p className="text-sm text-gray-500 mt-1">
              文档: {documentTitle}
            </p>
          </div>
          <button 
            onClick={handleClose}
            className="text-gray-500 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100"
            aria-label="关闭"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label 
              htmlFor="reason" 
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              申请理由
            </label>
            <textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="请说明您需要编辑此文档的原因"
              className={`w-full px-3 py-2 border rounded-md min-h-[120px] 
                ${error ? 'border-red-500' : 'border-gray-300'} 
                focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none`}
              rows={4}
            />
            {error && (
              <p className="text-red-500 text-sm mt-1">{error}</p>
            )}
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              disabled={isSubmitting}
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting}
            >
              {isSubmitting ? '提交中...' : '提交申请'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}