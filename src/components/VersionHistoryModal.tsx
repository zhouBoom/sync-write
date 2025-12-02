'use client';

import React, { useState, useEffect } from 'react';
import { DocumentVersion } from '@/lib/document-storage';

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentId: string;
  token: string;
  onVersionRestore: (content: string) => void;
}

export default function VersionHistoryModal({ 
  isOpen, 
  onClose, 
  documentId, 
  token, 
  onVersionRestore 
}: VersionHistoryModalProps) {
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersion | null>(null);
  const [comparisonMode, setComparisonMode] = useState(false);
  const [comparedVersion, setComparedVersion] = useState<DocumentVersion | null>(null);
  const [restoring, setRestoring] = useState(false);

  // 加载版本历史
  useEffect(() => {
    if (!isOpen || !documentId || !token) return;

    const fetchVersions = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/documents/${documentId}?versions=true`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setVersions(data);
        } else {
          console.error('获取版本历史失败');
        }
      } catch (error) {
        console.error('获取版本历史网络错误:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVersions();
  }, [isOpen, documentId, token]);

  // 查看版本详情
  const handleViewVersion = async (versionId: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}?versionId=${versionId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const version = await response.json();
        setSelectedVersion(version);
        setComparisonMode(false);
        setComparedVersion(null);
      } else {
        console.error('获取版本详情失败');
      }
    } catch (error) {
      console.error('获取版本详情网络错误:', error);
    }
  };

  // 进入对比模式
  const handleCompareVersion = async (versionId: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}?versionId=${versionId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const version = await response.json();
        setComparedVersion(version);
        setComparisonMode(true);
      } else {
        console.error('获取版本详情失败');
      }
    } catch (error) {
      console.error('获取版本详情网络错误:', error);
    }
  };

  // 恢复版本
  const handleRestoreVersion = async (versionId: string) => {
    if (!confirm('确定要恢复到此版本吗？恢复后将覆盖当前文档的草稿内容，但不会直接保存。')) {
      return;
    }

    try {
      setRestoring(true);
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'restoreToVersion',
          versionId,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // 通知父组件恢复成功，更新编辑器内容
        onVersionRestore(data.document.draftContent || data.document.content);
        alert('版本恢复成功，已更新到当前文档的草稿内容。请手动保存以更新正式文档。');
        onClose();
      } else {
        const errorData = await response.json();
        alert(`版本恢复失败: ${errorData.error}`);
      }
    } catch (error) {
      console.error('版本恢复网络错误:', error);
      alert('版本恢复失败，请检查网络连接');
    } finally {
      setRestoring(false);
    }
  };

  // 简单的文本差异对比
  const renderDiff = (oldContent: string, newContent: string) => {
    // 移除HTML标签，只保留文本内容
    const stripHtml = (html: string) => {
      return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');
    };

    const oldText = stripHtml(oldContent);
    const newText = stripHtml(newContent);

    // 简单的差异对比实现
    // 这里只是一个示例，实际项目中可以使用更完善的差异对比库
    const oldWords = oldText.split(' ');
    const newWords = newText.split(' ');

    const diffResult = [];
    let i = 0, j = 0;

    while (i < oldWords.length || j < newWords.length) {
      if (i < oldWords.length && j < newWords.length && oldWords[i] === newWords[j]) {
        diffResult.push(oldWords[i]);
        i++;
        j++;
      } else if (i < oldWords.length && !newWords.includes(oldWords[i])) {
        diffResult.push(<span key={i} className="bg-red-200 text-red-800">{oldWords[i]}</span>);
        i++;
      } else if (j < newWords.length && !oldWords.includes(newWords[j])) {
        diffResult.push(<span key={j} className="bg-green-200 text-green-800">{newWords[j]}</span>);
        j++;
      } else {
        // 如果遇到无法匹配的情况，简单地添加剩余内容
        if (i < oldWords.length) {
          diffResult.push(<span key={i} className="bg-red-200 text-red-800">{oldWords[i]}</span>);
          i++;
        }
        if (j < newWords.length) {
          diffResult.push(<span key={j} className="bg-green-200 text-green-800">{newWords[j]}</span>);
          j++;
        }
      }
    }

    return diffResult.map((word, index) => (
      <React.Fragment key={index}>
        {word}
        {index < diffResult.length - 1 && ' '}
      </React.Fragment>
    ));
  };

  // 关闭弹窗
  const handleClose = () => {
    setSelectedVersion(null);
    setComparisonMode(false);
    setComparedVersion(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* 弹窗头部 */}
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">版本历史</h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* 弹窗内容 */}
        <div className="flex h-[calc(90vh-80px)]">
          {/* 版本列表 */}
          <div className="w-1/3 border-r border-gray-200 overflow-y-auto">
            <div className="p-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">版本列表</h3>
              
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-sm text-gray-500">加载版本历史中...</p>
                </div>
              ) : versions.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500">暂无版本历史</p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {versions.map((version, index) => (
                    <li key={version.id}>
                      <button
                        onClick={() => handleViewVersion(version.id)}
                        className={`w-full text-left p-3 rounded-md border transition-colors ${
                          selectedVersion?.id === version.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-gray-900">版本 {versions.length - index}</span>
                          {selectedVersion?.id === version.id && (
                            <span className="text-xs font-medium text-blue-600">当前选中</span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 mb-1">
                          {new Date(version.saveTime).toLocaleString('zh-CN')}
                        </div>
                        <div className="text-xs text-gray-400">
                          保存人: {version.userId}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* 版本详情或对比 */}
          <div className="w-2/3 overflow-y-auto">
            {!selectedVersion ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-gray-500">请选择一个版本查看详情</p>
              </div>
            ) : comparisonMode && comparedVersion ? (
              /* 对比模式 */
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">版本对比</h3>
                  <button
                    onClick={() => setComparisonMode(false)}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    退出对比
                  </button>
                </div>

                <div className="flex items-center justify-between mb-6">
                  <div className="text-sm">
                    <span className="font-medium">版本 {versions.length - versions.findIndex(v => v.id === selectedVersion.id)}</span>
                    <span className="text-gray-500 ml-2">{new Date(selectedVersion.saveTime).toLocaleString('zh-CN')}</span>
                  </div>
                  <div className="text-sm text-gray-500">vs</div>
                  <div className="text-sm">
                    <span className="font-medium">版本 {versions.length - versions.findIndex(v => v.id === comparedVersion.id)}</span>
                    <span className="text-gray-500 ml-2">{new Date(comparedVersion.saveTime).toLocaleString('zh-CN')}</span>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-md p-4 bg-gray-50">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">差异对比（红色表示删除，绿色表示新增）</h4>
                  <div className="text-sm leading-relaxed">
                    {renderDiff(comparedVersion.content, selectedVersion.content)}
                  </div>
                </div>
              </div>
            ) : (
              /* 版本详情 */
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">版本详情</h3>
                  <div className="flex space-x-2">
                    {versions.length > 1 && (
                      <button
                        onClick={() => handleCompareVersion(selectedVersion.id)}
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >
                        对比版本
                      </button>
                    )}
                    <button
                      onClick={() => handleRestoreVersion(selectedVersion.id)}
                      disabled={restoring}
                      className="text-sm text-green-600 hover:text-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {restoring ? '恢复中...' : '恢复此版本'}
                    </button>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="text-sm text-gray-500 mb-1">版本号</div>
                  <div className="text-sm font-medium text-gray-900">
                    版本 {versions.length - versions.findIndex(v => v.id === selectedVersion.id)}
                  </div>
                </div>

                <div className="mb-6">
                  <div className="text-sm text-gray-500 mb-1">保存时间</div>
                  <div className="text-sm font-medium text-gray-900">
                    {new Date(selectedVersion.saveTime).toLocaleString('zh-CN')}
                  </div>
                </div>

                <div className="mb-6">
                  <div className="text-sm text-gray-500 mb-1">保存人</div>
                  <div className="text-sm font-medium text-gray-900">
                    {selectedVersion.userId}
                  </div>
                </div>

                <div className="border border-gray-200 rounded-md p-4 bg-gray-50">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">文档内容（文本格式）</h4>
                  <div className="text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedVersion.content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
