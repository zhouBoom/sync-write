'use client';

import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ShieldCheckIcon, UserIcon, DocumentTextIcon, ClockIcon, CheckCircleIcon, XCircleIcon, CheckIcon, XIcon } from '@heroicons/react/24/outline';

interface PermissionRequest {
  id: string;
  documentId: string;
  requesterId: string;
  requesterUsername: string;
  ownerUsername: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt?: string;
}

interface Document {
  id: string;
  title: string;
}

interface PermissionRequestWithDocument extends PermissionRequest {
  document: Document;
}

export default function PermissionRequestsPage() {
  const [requests, setRequests] = useState<PermissionRequestWithDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/permission-requests');
      if (!response.ok) {
        throw new Error('获取权限申请失败');
      }
      const data = await response.json();
      
      // 获取每个申请对应的文档信息
      const requestsWithDocuments = await Promise.all(
        data.requests.map(async (request: PermissionRequest) => {
          const documentResponse = await fetch(`/api/documents/${request.documentId}`);
          if (!documentResponse.ok) {
            return { ...request, document: { id: request.documentId, title: '未知文档' } };
          }
          const documentData = await documentResponse.json();
          return { ...request, document: documentData.document };
        })
      );
      
      setRequests(requestsWithDocuments);
      setError(null);
    } catch (error) {
      console.error('获取权限申请失败:', error);
      setError('获取权限申请失败，请刷新页面重试');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    try {
      setProcessingRequestId(requestId);
      const response = await fetch('/api/permission-requests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: requestId,
          status: 'approved',
        }),
      });
      
      if (!response.ok) {
        throw new Error('同意申请失败');
      }
      
      // 更新本地状态
      setRequests(requests.map(request => 
        request.id === requestId ? { ...request, status: 'approved' } : request
      ));
    } catch (error) {
      console.error('同意申请失败:', error);
      alert('同意申请失败，请重试');
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      setProcessingRequestId(requestId);
      const response = await fetch('/api/permission-requests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: requestId,
          status: 'rejected',
        }),
      });
      
      if (!response.ok) {
        throw new Error('拒绝申请失败');
      }
      
      // 更新本地状态
      setRequests(requests.map(request => 
        request.id === requestId ? { ...request, status: 'rejected' } : request
      ));
    } catch (error) {
      console.error('拒绝申请失败:', error);
      alert('拒绝申请失败，请重试');
    } finally {
      setProcessingRequestId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <ClockIcon className="h-3 w-3 mr-1" />
            待处理
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircleIcon className="h-3 w-3 mr-1" />
            已同意
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircleIcon className="h-3 w-3 mr-1" />
            已拒绝
          </span>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">权限审批</h1>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
              <p className="text-gray-600">加载中...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">权限审批</h1>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <div className="flex items-center justify-center text-red-600">
              <XCircleIcon className="h-8 w-8 mr-3" />
              <p>{error}</p>
            </div>
            <div className="mt-4 flex justify-center">
              <button
                onClick={fetchRequests}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                刷新页面
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <ShieldCheckIcon className="h-8 w-8 text-blue-600 mr-3" />
            <h1 className="text-2xl font-bold text-gray-900">权限审批</h1>
          </div>
          <div className="text-sm text-gray-600">
            共 {requests.length} 条申请
          </div>
        </div>
        
        {requests.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <div className="flex flex-col items-center justify-center text-gray-500">
              <ShieldCheckIcon className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">暂无权限申请</p>
              <p className="text-sm">当有用户申请访问您的文档时，申请会显示在这里</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      申请人
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      文档名称
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      申请理由
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      申请时间
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      状态
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {requests.map((request) => (
                    <tr key={request.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <UserIcon className="h-5 w-5 text-gray-400 mr-2" />
                          <span className="text-sm font-medium text-gray-900">{request.requesterUsername}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <DocumentTextIcon className="h-5 w-5 text-gray-400 mr-2" />
                          <span className="text-sm font-medium text-gray-900">{request.document.title}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <p className="text-sm text-gray-900 line-clamp-2">{request.reason}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true, locale: zhCN })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(request.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {request.status === 'pending' ? (
                          <>
                            <button
                              onClick={() => handleApprove(request.id)}
                              disabled={processingRequestId === request.id}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed mr-2"
                            >
                              {processingRequestId === request.id ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                              ) : (
                                <CheckIcon className="h-3 w-3 mr-1" />
                              )}
                              同意
                            </button>
                            <button
                              onClick={() => handleReject(request.id)}
                              disabled={processingRequestId === request.id}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {processingRequestId === request.id ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                              ) : (
                                <XIcon className="h-3 w-3 mr-1" />
                              )}
                              拒绝
                            </button>
                          </>
                        ) : (
                          <span className="text-gray-500">已处理</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}