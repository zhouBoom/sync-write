// 权限申请存储模块
export interface PermissionRequest {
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

// 使用全局变量来存储权限申请
const globalForPermissionRequests = global as typeof globalThis & {
  __permissionRequests?: Record<string, PermissionRequest>;
};

// 获取或创建全局权限申请存储
function getPermissionRequestStore() {
  if (!globalForPermissionRequests.__permissionRequests) {
    globalForPermissionRequests.__permissionRequests = {};
  }
  return globalForPermissionRequests.__permissionRequests;
}

export const permissionRequestStorage = {
  // 创建权限申请
  createPermissionRequest(
    documentId: string,
    requesterId: string,
    requesterUsername: string,
    ownerUsername: string,
    reason: string
  ): PermissionRequest {
    const requests = getPermissionRequestStore();
    const id = `${documentId}-${requesterId}-${Date.now()}`;

    const request: PermissionRequest = {
      id,
      documentId,
      requesterId,
      requesterUsername,
      ownerUsername,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    requests[id] = request;
    return request;
  },

  // 获取特定文档的所有权限申请
  getPermissionRequestsByDocumentId(documentId: string): PermissionRequest[] {
    const requests = getPermissionRequestStore();
    return Object.values(requests).filter(request => request.documentId === documentId);
  },

  // 获取特定用户发起的所有权限申请
  getPermissionRequestsByRequesterId(requesterId: string): PermissionRequest[] {
    const requests = getPermissionRequestStore();
    return Object.values(requests).filter(request => request.requesterId === requesterId);
  },

  // 获取特定用户收到的所有权限申请
  getPermissionRequestsByOwnerUsername(ownerUsername: string): PermissionRequest[] {
    const requests = getPermissionRequestStore();
    return Object.values(requests).filter(request => request.ownerUsername === ownerUsername);
  },

  // 更新权限申请状态
  updatePermissionRequestStatus(id: string, status: 'approved' | 'rejected'): PermissionRequest | undefined {
    const requests = getPermissionRequestStore();
    const request = requests[id];
    if (!request) {
      return undefined;
    }

    request.status = status;
    request.updatedAt = new Date().toISOString();
    requests[id] = request;
    return request;
  },

  // 获取所有权限申请
  getAllPermissionRequests(): PermissionRequest[] {
    const requests = getPermissionRequestStore();
    return Object.values(requests);
  },
};
