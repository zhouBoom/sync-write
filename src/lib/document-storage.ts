// 共享的文档存储模块
export interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
  owner: string; // 新增文档所有者字段
}

export interface PermissionRequest {
  id: string;
  documentId: string;
  requester: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

// 使用全局变量来确保在开发模式下数据持久化
const globalForStorage = global as typeof globalThis & {
  __documentStorage?: Record<string, Document>;
  __permissionRequests?: Record<string, PermissionRequest>;
};

// 获取或创建全局文档存储
function getDocumentStore() {
  if (!globalForStorage.__documentStorage) {
    globalForStorage.__documentStorage = {};
  }
  return globalForStorage.__documentStorage;
}

// 获取或创建全局权限申请存储
function getPermissionRequestStore() {
  if (!globalForStorage.__permissionRequests) {
    globalForStorage.__permissionRequests = {};
  }
  return globalForStorage.__permissionRequests;
}

export const documentStorage = {
  // 获取文档
  getDocument(id: string): Document | undefined {
    const documents = getDocumentStore();
    return documents[id];
  },

  // 创建文档
  createDocument(id: string, title: string, content: string, username: string): Document {
    const documents = getDocumentStore();
    if (documents[id]) {
      throw new Error('文档已存在');
    }

    const document: Document = {
      id,
      title,
      content: content || '<p>开始写作...</p>',
      lastModified: new Date().toISOString(),
      collaborators: [username],
      owner: username // 设置文档所有者为创建者
    };

    documents[id] = document;
    return document;
  },

  // 更新文档
  updateDocument(id: string, title: string | undefined, content: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限编辑
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限编辑此文档');
    }

    // 更新文档
    documents[id] = {
      ...document,
      title: title || document.title,
      content,
      lastModified: new Date().toISOString(),
      collaborators: [...document.collaborators, username].filter((v, i, a) => a.indexOf(v) === i)
    };

    return documents[id];
  },

  // 获取所有文档（调试用）
  getAllDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    return { ...documents };
  },

  // 申请文档权限
  requestPermission(documentId: string, requester: string, reason: string): PermissionRequest {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const request: PermissionRequest = {
      id: requestId,
      documentId,
      requester,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    const requests = getPermissionRequestStore();
    requests[requestId] = request;
    return request;
  },

  // 获取文档的所有权限申请
  getPermissionRequests(documentId: string): PermissionRequest[] {
    const requests = getPermissionRequestStore();
    return Object.values(requests).filter(req => req.documentId === documentId);
  },

  // 处理权限申请
  handlePermissionRequest(requestId: string, status: 'approved' | 'rejected'): PermissionRequest | undefined {
    const requests = getPermissionRequestStore();
    const request = requests[requestId];
    if (!request) {
      return undefined;
    }

    request.status = status;
    
    // 如果批准，将请求者添加到文档的协作者列表
    if (status === 'approved') {
      const document = this.getDocument(request.documentId);
      if (document && !document.collaborators.includes(request.requester)) {
        document.collaborators.push(request.requester);
      }
    }

    return request;
  }
};