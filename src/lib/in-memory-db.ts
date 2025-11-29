import { v4 as uuidv4 } from 'uuid';

// Define interfaces matching your Prisma models
export interface User {
  id: string;
  email: string;
  username: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Document {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  lastModified: Date;
  createdById: string;
}

// In-memory storage
const users: User[] = [];
const documents: Document[] = [];

// Mock Prisma client with required methods
export const mockPrisma = {
  user: {
    findFirst: async (options: { where: { OR: Array<{ email?: string; username?: string }> } }) => {
      const { OR } = options.where;
      return users.find(user => 
        OR.some(condition => 
          (condition.email && user.email === condition.email) || 
          (condition.username && user.username === condition.username)
        )
      ) || null;
    },
    findUnique: async (options: { where: { username?: string } }) => {
      return users.find(user => user.username === options.where.username) || null;
    },
    create: async (options: { data: { email: string; username: string; password: string } }) => {
      const { data } = options;
      const newUser: User = {
        id: uuidv4(),
        email: data.email,
        username: data.username,
        password: data.password,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      users.push(newUser);
      return newUser;
    }
  },
  document: {
    findMany: async (options: { where: { OR: Array<{ createdById?: string; collaborator?: { some: { id?: string } } }> }, orderBy?: any, include?: any }) => {
      const { OR } = options.where;
      const filteredDocuments = documents.filter(doc => 
        OR.some(condition => 
          (condition.createdById && doc.createdById === condition.createdById) || 
          (condition.collaborator && condition.collaborator.some && 
           condition.collaborator.some.id && 
           doc.createdById === condition.collaborator.some.id) // Simplified mock for collaborator relation
        )
      );
      
      // Handle orderBy
      if (options.orderBy && options.orderBy.lastModified === 'desc') {
        return filteredDocuments.sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());
      }
      return filteredDocuments;
    },
    create: async (options: { data: { title: string; content: string; createdById: string } }) => {
      const { data } = options;
      const newDoc: Document = {
        id: uuidv4(),
        title: data.title,
        content: data.content,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastModified: new Date(),
        createdById: data.createdById
      };
      documents.push(newDoc);
      return newDoc;
    }
  }
};
