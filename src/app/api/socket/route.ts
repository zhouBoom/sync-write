import { NextRequest } from 'next/server';
import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';

let io: SocketIOServer | null = null;

// 存储文档房间和用户连接
const documentRooms = new Map<string, Set<string>>();
const userConnections = new Map<string, { socketId: string; username: string; documentId: string }>();

export async function GET(request: NextRequest) {
  // 初始化Socket.IO服务器
  if (!io) {
    const { createServer } = await import('http');
    const server = createServer();
    
    io = new SocketIOServer(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    // 处理Socket连接
    io.on('connection', (socket) => {
      console.log('用户连接:', socket.id);

      // 用户加入文档房间
      socket.on('join-document', (data: { documentId: string; username: string; userId: string }) => {
        const { documentId, username, userId } = data;
        
        socket.join(documentId);
        
        // 存储用户连接信息
        userConnections.set(socket.id, {
          socketId: socket.id,
          username,
          documentId
        });

        // 添加到文档房间
        if (!documentRooms.has(documentId)) {
          documentRooms.set(documentId, new Set());
        }
        documentRooms.get(documentId)!.add(socket.id);

        console.log(`用户 ${username} 加入文档 ${documentId}`);

        // 通知其他用户有新用户加入
        socket.to(documentId).emit('user-joined', {
          userId,
          username,
          socketId: socket.id
        });

        // 发送当前在线用户列表给新用户
        const roomUsers = Array.from(documentRooms.get(documentId) || [])
          .map(socketId => {
            const user = userConnections.get(socketId);
            return user ? { username: user.username, socketId } : null;
          })
          .filter(Boolean);

        socket.emit('users-list', roomUsers);
      });

      // 处理内容更新
      socket.on('content-update', (data: { documentId: string; content: string; userId: string }) => {
        const { documentId, content, userId } = data;
        
        // 广播内容更新给房间内的其他用户
        socket.to(documentId).emit('content-updated', {
          content,
          userId,
          timestamp: new Date().toISOString()
        });
      });

      // 处理光标位置更新
      socket.on('cursor-update', (data: { 
        documentId: string; 
        userId: string; 
        cursor: { from: number; to: number } 
      }) => {
        const { documentId, userId, cursor } = data;
        
        // 广播光标位置更新给房间内的其他用户
        socket.to(documentId).emit('cursor-updated', {
          userId,
          cursor,
          timestamp: new Date().toISOString()
        });
      });

      // 处理选择区域更新
      socket.on('selection-update', (data: { 
        documentId: string; 
        userId: string; 
        selection: { from: number; to: number } 
      }) => {
        const { documentId, userId, selection } = data;
        
        // 广播选择区域更新给房间内的其他用户
        socket.to(documentId).emit('selection-updated', {
          userId,
          selection,
          timestamp: new Date().toISOString()
        });
      });

      // 处理断开连接
      socket.on('disconnect', () => {
        console.log('用户断开连接:', socket.id);
        
        const userInfo = userConnections.get(socket.id);
        if (userInfo) {
          const { documentId, username } = userInfo;
          
          // 从文档房间中移除
          if (documentRooms.has(documentId)) {
            documentRooms.get(documentId)!.delete(socket.id);
            
            // 如果房间为空，删除房间
            if (documentRooms.get(documentId)!.size === 0) {
              documentRooms.delete(documentId);
            }
          }

          // 通知其他用户有用户离开
          socket.to(documentId).emit('user-left', {
            username,
            socketId: socket.id
          });

          // 删除用户连接信息
          userConnections.delete(socket.id);
        }
      });
    });

    // 启动服务器
    const PORT = process.env.WEBSOCKET_PORT || 3001;
    server.listen(PORT, () => {
      console.log(`WebSocket服务器运行在端口 ${PORT}`);
    });
  }

  return new Response('Socket.IO服务器已启动', { status: 200 });
}

// 获取Socket.IO实例
export function getSocketIO() {
  return io;
}

// 向特定文档房间广播消息
export function broadcastToDocument(documentId: string, event: string, data: any) {
  if (io) {
    io.to(documentId).emit(event, data);
  }
}