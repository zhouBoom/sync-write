import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';

interface User {
  id: string;
  username: string;
  socketId: string;
  color?: string;
  cursor?: { x: number; y: number };
  selection?: { from: number; to: number };
}

interface DocumentRoom {
  documentId: string;
  users: Map<string, User>;
  content: string;
}

export class CollaborationServer {
  private io: SocketIOServer;
  private rooms: Map<string, DocumentRoom> = new Map();

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    this.setupSocketHandlers();
  }

  private setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log('用户连接:', socket.id);

      // 加入文档房间
        socket.on('join-document', (data: { documentId: string; userId: string; username: string; color?: string }) => {
          const { documentId, userId, username, color } = data;
          
          // 创建或获取房间
          if (!this.rooms.has(documentId)) {
            this.rooms.set(documentId, {
              documentId,
              users: new Map(),
              content: ''
            });
          }

          const room = this.rooms.get(documentId)!;
          
          // 检查用户是否已经在其他房间中
          this.rooms.forEach((r, id) => {
            if (id !== documentId && r.users.has(socket.id)) {
              r.users.delete(socket.id);
              socket.leave(id);
              // 通知原房间的其他用户
              socket.to(id).emit('user-left', {
                userId,
                username,
                users: Array.from(r.users.values()).map(u => ({
                  id: u.id,
                  username: u.username,
                  color: u.color
                }))
              });
              // 如果房间为空，删除房间
              if (r.users.size === 0) {
                this.rooms.delete(id);
              }
            }
          });
          
          // 添加用户到房间
          const user: User = {
            id: userId,
            username,
            socketId: socket.id,
            color
          };
          room.users.set(socket.id, user);
          
          // 加入socket房间
          socket.join(documentId);
          
          // 通知其他用户有新用户加入
          socket.to(documentId).emit('user-joined', {
            userId,
            username,
            users: Array.from(room.users.values()).map(u => ({
              id: u.id,
              username: u.username,
              color: u.color
            }))
          });

          // 发送当前用户列表给新用户
          socket.emit('users-list', {
            users: Array.from(room.users.values()).map(u => ({
              id: u.id,
              username: u.username,
              color: u.color
            }))
          });

        // 发送当前文档内容
        socket.emit('document-content', {
          content: room.content
        });

        console.log(`用户 ${username} 加入文档 ${documentId}`);
      });

      // 处理内容变化
      socket.on('content-change', (data: { documentId: string; content: string; userId: string }) => {
        const { documentId, content, userId } = data;
        const room = this.rooms.get(documentId);
        
        if (room) {
          // 更新房间内容
          room.content = content;
          
          // 广播给其他用户（不包括发送者）
          socket.to(documentId).emit('content-updated', {
            content,
            userId
          });
        }
      });

      // 处理光标位置变化
      socket.on('cursor-change', (data: { documentId: string; cursor: { x: number; y: number }; userId: string }) => {
        const { documentId, cursor, userId } = data;
        const room = this.rooms.get(documentId);
        
        if (room) {
          const user = room.users.get(socket.id);
          if (user) {
            user.cursor = cursor;
            
            // 广播光标位置
            socket.to(documentId).emit('cursor-updated', {
              userId,
              username: user.username,
              cursor
            });
          }
        }
      });

      // 处理选择变化
      socket.on('selection-change', (data: { documentId: string; selection: { from: number; to: number }; userId: string }) => {
        const { documentId, selection, userId } = data;
        const room = this.rooms.get(documentId);
        
        if (room) {
          const user = room.users.get(socket.id);
          if (user) {
            user.selection = selection;
            
            // 广播选择变化
            socket.to(documentId).emit('selection-updated', {
              userId,
              username: user.username,
              selection
            });
          }
        }
      });

      // 处理用户主动离开文档
        socket.on('leave-document', (data: { documentId: string; userId: string }) => {
          const { documentId } = data;
          const room = this.rooms.get(documentId);
          
          if (room) {
            const user = room.users.get(socket.id);
            if (user) {
              console.log(`用户 ${user.username} 离开文档 ${documentId}`);
              room.users.delete(socket.id);
              socket.leave(documentId);
              
              // 通知其他用户有用户离开
              socket.to(documentId).emit('user-left', {
                userId: user.id,
                username: user.username,
                users: Array.from(room.users.values()).map(u => ({
                  id: u.id,
                  username: u.username,
                  color: u.color
                }))
              });
              
              // 如果房间为空，删除房间
              if (room.users.size === 0) {
                this.rooms.delete(documentId);
              }
            }
          }
        });

        // 处理断开连接
        socket.on('disconnect', () => {
          console.log('用户断开连接:', socket.id);
          
          // 从所有房间中移除用户
          this.rooms.forEach((room, documentId) => {
            const user = room.users.get(socket.id);
            if (user) {
              room.users.delete(socket.id);
              
              // 通知其他用户有用户离开
              socket.to(documentId).emit('user-left', {
                userId: user.id,
                username: user.username,
                users: Array.from(room.users.values()).map(u => ({
                  id: u.id,
                  username: u.username,
                  color: u.color
                }))
              });
              
              // 如果房间为空，删除房间
              if (room.users.size === 0) {
                this.rooms.delete(documentId);
              }
            }
          });
        });
    });
  }

  public getIO() {
    return this.io;
  }
}