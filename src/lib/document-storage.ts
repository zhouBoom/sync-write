// 共享的文档存储模块
export interface Document {
  id: string;
  title: string;
  content: string;
  lastModified: string;
  collaborators: string[];
  deleted?: boolean;
  deletedAt?: string;
}

export interface Draft {
  id: string;
  documentId: string;
  content: string;
  lastModified: string;
  userId: string;
}

// 使用全局变量来确保在开发模式下数据持久化
const globalForStorage = global as typeof globalThis & {
  __documentStorage?: Record<string, Document>;
  __draftStorage?: Record<string, Draft>;
};

// 获取或创建全局文档存储
function getDocumentStore() {
  if (!globalForStorage.__documentStorage) {
    globalForStorage.__documentStorage = {};
  }
  return globalForStorage.__documentStorage;
}

// 获取或创建全局草稿存储
function getDraftStore() {
  if (!globalForStorage.__draftStorage) {
    globalForStorage.__draftStorage = {};
  }
  return globalForStorage.__draftStorage;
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
      collaborators: [username]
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

  // 移动文档到回收站
  moveToTrash(id: string, username: string): Document | undefined {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限删除
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限删除此文档');
    }

    // 标记文档为已删除
    documents[id] = {
      ...document,
      deleted: true,
      deletedAt: new Date().toISOString(),
      lastModified: new Date().toISOString()
    };

    return documents[id];
  },

  // 从回收站恢复文档
  restoreFromTrash(id: string, username: string): Document | undefined {
    const documents = getDocumentStore();
    const document = documents[id];
    if (!document) {
      throw new Error('文档不存在');
    }

    // 检查用户是否有权限恢复
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限恢复此文档');
    }

    // 标记文档为未删除
    const { deleted, deletedAt, ...rest } = document;
    documents[id] = {
      ...rest,
      lastModified: new Date().toISOString()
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

    // 检查用户是否有权限删除
    if (!document.collaborators.includes(username)) {
      throw new Error('无权限删除此文档');
    }

    // 从存储中删除文档
    delete documents[id];

    // 同时删除相关草稿
    const drafts = getDraftStore();
    Object.keys(drafts).forEach(draftId => {
      if (drafts[draftId].documentId === id) {
        delete drafts[draftId];
      }
    });
  },

  // 获取所有未删除的文档
  getAllDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    const result: { [key: string]: Document } = {};

    Object.keys(documents).forEach(id => {
      const doc = documents[id];
      if (!doc.deleted) {
        result[id] = doc;
      }
    });

    return result;
  },

  // 获取所有已删除的文档
  getTrashedDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    const result: { [key: string]: Document } = {};

    Object.keys(documents).forEach(id => {
      const doc = documents[id];
      if (doc.deleted) {
        result[id] = doc;
      }
    });

    return result;
  },

  // 保存草稿
  saveDraft(documentId: string, content: string, userId: string): Draft {
    const drafts = getDraftStore();
    const draftId = `${documentId}_${userId}`;

    const draft: Draft = {
      id: draftId,
      documentId,
      content,
      lastModified: new Date().toISOString(),
      userId
    };

    drafts[draftId] = draft;
    return draft;
  },

  // 获取草稿
  getDraft(documentId: string, userId: string): Draft | undefined {
    const drafts = getDraftStore();
    const draftId = `${documentId}_${userId}`;
    return drafts[draftId];
  },

  // 删除草稿
  deleteDraft(documentId: string, userId: string): void {
    const drafts = getDraftStore();
    const draftId = `${documentId}_${userId}`;
    delete drafts[draftId];
  },

  // 保存文档（用于更新文档的属性，如协作者）
  saveDocument(document: Document): void {
    const documents = getDocumentStore();
    documents[document.id] = document;
  }
};