// 共享的文档存储模块
export type DocumentStatus = 'active' | 'deleted' | 'draft';

export interface Document {
  id: string;
  title: string;
  content: string;
  draftContent?: string;
  lastModified: string;
  draftLastModified?: string;
  collaborators: string[];
  status: DocumentStatus;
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
      status: 'active'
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

    // 更新文档，将draft状态改为active
    documents[id] = {
      ...document,
      title: title || document.title,
      content,
      lastModified: new Date().toISOString(),
      collaborators: [...document.collaborators, username].filter((v, i, a) => a.indexOf(v) === i),
      status: 'active'
    };

    return documents[id];
  },

  // 保存草稿
  saveDraft(id: string, draftContent: string, username: string): Document {
    const documents = getDocumentStore();
    let document = documents[id];
    
    // 如果文档不存在，创建一个draft状态的文档
    if (!document) {
      document = {
        id,
        title: '未命名文档',
        content: '<p>开始写作...</p>',
        draftContent,
        lastModified: new Date().toISOString(),
        draftLastModified: new Date().toISOString(),
        collaborators: [username],
        status: 'draft'
      };
      documents[id] = document;
    } else {
      // 检查用户是否有权限编辑
      if (!document.collaborators.includes(username)) {
        throw new Error('无权限编辑此文档');
      }

      // 更新草稿
      documents[id] = {
        ...document,
        draftContent,
        draftLastModified: new Date().toISOString()
      };
    }

    return documents[id];
  },

  // 移动文档到回收站
  moveToTrash(id: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限删除
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限删除此文档');
    }

    documents[id] = {
      ...document,
      status: 'deleted'
    };

    return documents[id];
  },

  // 恢复文档
  restoreDocument(id: string, username: string): Document {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    documents[id] = {
      ...document,
      status: 'active'
    };

    return documents[id];
  },

  // 彻底删除文档
  permanentlyDeleteDocument(id: string, username: string): void {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限删除
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限删除此文档');
    }

    delete documents[id];
  },

  // 获取所有活跃文档
  getActiveDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    const activeDocuments: Record<string, Document> = {};
    
    Object.values(documents).forEach(doc => {
      if (doc.status === 'active') {
        activeDocuments[doc.id] = doc;
      }
    });
    
    return activeDocuments;
  },

  // 获取所有已删除文档
  getDeletedDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    const deletedDocuments: Record<string, Document> = {};
    
    Object.values(documents).forEach(doc => {
      if (doc.status === 'deleted') {
        deletedDocuments[doc.id] = doc;
      }
    });
    
    return deletedDocuments;
  },

  // 获取所有文档（调试用）
  getAllDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    return { ...documents };
  }
};