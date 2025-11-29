// 共享的文档存储模块
export interface Document {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  lastModified: Date;
  collaborators: string[];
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

    const now = new Date();
    const document: Document = {
      id,
      title,
      content: content || '<p>开始写作...</p>',
      createdAt: now,
      lastModified: now,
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
      lastModified: new Date(),
      collaborators: [...document.collaborators, username].filter((v, i, a) => a.indexOf(v) === i)
    };

    return documents[id];
  },

  // 获取所有文档（调试用）
  getAllDocuments(): { [key: string]: Document } {
    const documents = getDocumentStore();
    return { ...documents };
  }
};