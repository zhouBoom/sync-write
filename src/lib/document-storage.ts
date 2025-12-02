// 共享的文档存储模块
export interface DocumentVersion {
  id: string;
  saveTime: string;
  userId: string;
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
  versions: DocumentVersion[];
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

    const document: Document = {
      id,
      title,
      content: content || '<p>开始写作...</p>',
      lastModified: new Date().toISOString(),
      collaborators: [username],
      status: 'active',
      versions: []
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

    // 创建新版本记录
    const newVersion: DocumentVersion = {
      id: Date.now().toString(),
      saveTime: new Date().toISOString(),
      userId: username,
      content: document.draftContent || document.content
    };

    // 发布草稿并添加版本记录
    documents[id] = {
      ...document,
      content: document.draftContent || document.content,
      lastModified: new Date().toISOString(),
      // 发布后清空草稿
      draftContent: undefined,
      draftLastModified: undefined,
      // 添加新版本记录
      versions: [newVersion, ...document.versions]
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

  // 获取文档的所有版本
  getDocumentVersions(id: string): DocumentVersion[] {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }
    return document.versions;
  },

  // 获取特定版本的内容
  getDocumentVersion(id: string, versionId: string): DocumentVersion | undefined {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }
    return document.versions.find(version => version.id === versionId);
  },

  // 恢复到特定版本（将版本内容写入当前文档，但不直接保存）
  restoreToVersion(id: string, versionId: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限编辑
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限编辑此文档');
    }

    // 找到要恢复的版本
    const version = document.versions.find(v => v.id === versionId);
    if (!version) {
      throw new Error('版本不存在');
    }

    // 将版本内容写入当前文档的草稿区
    documents[id] = {
      ...document,
      draftContent: version.content,
      draftLastModified: new Date().toISOString()
    };

    return documents[id];
  },

  // 获取所有文档（调试用）
  getAllDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    return { ...documents };
  }
};