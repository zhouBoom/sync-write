// 共享的文档存储模块
export interface Version {
  versionId: string;
  savedAt: string;
  savedBy: string;
  content: string;
}

export interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
  status: 'active' | 'deleted';
  draftContent?: string;
  draftLastModified?: string;
  versions?: Version[];
}

// 使用全局变量来确保在开发模式下数据持久化
const globalForStorage = global as typeof globalThis & {
  __documentStorage?: Record<string, Document>;
};

// 获取或创建全局文档存储
function getDocumentStore() {
  if (!globalForStorage.__documentStorage) {
    globalForStorage.__documentStorage = {};
  }
  return globalForStorage.__documentStorage;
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

    const now = new Date().toISOString();
    const initialVersion: Version = {
      versionId: `${id}-v1`,
      savedAt: now,
      savedBy: username,
      content: content || '<p>开始写作...</p>'
    };

    const document: Document = {
      id,
      title,
      content: content || '<p>开始写作...</p>',
      lastModified: now,
      collaborators: [username],
      status: 'active',
      versions: [initialVersion]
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

    const now = new Date().toISOString();
    const versionNumber = (document.versions?.length || 0) + 1;
    const newVersion: Version = {
      versionId: `${id}-v${versionNumber}`,
      savedAt: now,
      savedBy: username,
      content
    };

    // 更新文档
    documents[id] = {
      ...document,
      title: title || document.title,
      content,
      lastModified: now,
      collaborators: [...document.collaborators, username].filter((v, i, a) => a.indexOf(v) === i),
      versions: [...(document.versions || []), newVersion]
    };

    return documents[id];
  },

  // 更新草稿
  updateDraft(id: string, content: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限编辑
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限编辑此文档');
    }

    // 更新草稿
    documents[id] = {
      ...document,
      draftContent: content,
      draftLastModified: new Date().toISOString()
    };

    return documents[id];
  },

  // 发布草稿（将草稿内容替换为正式内容）
  publishDraft(id: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限编辑
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限编辑此文档');
    }

    // 发布草稿
    documents[id] = {
      ...document,
      content: document.draftContent || document.content,
      lastModified: new Date().toISOString(),
      // 发布后清空草稿
      draftContent: undefined,
      draftLastModified: undefined
    };

    return documents[id];
  },

  // 移动到回收站
  moveToTrash(id: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限编辑
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限编辑此文档');
    }

    // 移动到回收站
    documents[id] = {
      ...document,
      status: 'deleted'
    };

    return documents[id];
  },

  // 从回收站恢复
  restoreFromTrash(id: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限编辑
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限编辑此文档');
    }

    // 从回收站恢复
    documents[id] = {
      ...document,
      status: 'active'
    };

    return documents[id];
  },

  // 彻底删除文档
  permanentlyDelete(id: string, username: string): void {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限编辑
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限编辑此文档');
    }

    // 彻底删除文档
    delete documents[id];
  },

  // 获取所有活动文档
  getActiveDocuments(): Document[] {
    const documents = getDocumentStore();
    return Object.values(documents).filter(doc => doc.status === 'active') as Document[];
  },

  // 获取所有已删除文档
  getDeletedDocuments(): Document[] {
    const documents = getDocumentStore();
    return Object.values(documents).filter(doc => doc.status === 'deleted') as Document[];
  },

  // 获取文档版本列表
  getDocumentVersions(id: string): Version[] | undefined {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }
    return document.versions;
  },

  // 获取指定版本
  getDocumentVersion(id: string, versionId: string): Version | undefined {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }
    return document.versions?.find(v => v.versionId === versionId);
  },

  // 获取所有文档（调试用）
  getAllDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    return { ...documents };
  }
};