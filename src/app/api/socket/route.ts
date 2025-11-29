import { NextRequest } from 'next/server';
import { Server as SocketIOServer } from 'socket.io';
import { setSocketIO } from '@/lib/socketUtils';

// 存储文档房间和用户连接
const documentRooms = new Map<string, Set<string>>();
const userConnections = new Map<string, { socketId: string; username: string; documentId: string }>();

export async function GET(request: NextRequest) {
  // 初始化Socket.IO服务器
  const { createServer } = await import('http');
  const server = createServer();
  
  const io = new SocketIOServer(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });
  setSocketIO(io);

  // 处理Socket连接
  io.on('connection', (socket) => {
    console.log('用户连接:', socket.id);

    // 用户加入文档房间
    socket.on('join-document', (data: { documentId: string; username: string; userId: string }) => {
      const { documentId, username, userId } = data;
      socket.join(documentId);

      // 记录用户连接信息
      if (!documentRooms.has(documentId)) {
        documentRooms.set(documentId, new Set());
      }
      documentRooms.get(documentId)!.add(socket.id);

      userConnections.set(socket.id, {
        socketId: socket.id,
        username,
        documentId
      });

      // 通知其他用户有用户加入
      socket.to(documentId).emit('user-joined', {
        username,
        socketId: socket.id
      });

      // 向新用户发送当前房间的用户列表
      const roomUsers = Array.from(documentRooms.get(documentId)!.values())
        .filter(id => id !== socket.id)
        .map(id => userConnections.get(id)!);
      socket.emit('current-users', roomUsers);
    });

    // 用户离开文档房间
    socket.on('leave-document', (data: { documentId: string }) => {
      const { documentId } = data;
      socket.leave(documentId);

      // 删除用户连接信息
      if (documentRooms.has(documentId)) {
        documentRooms.get(documentId)!.delete(socket.id);
        if (documentRooms.get(documentId)!.size === 0) {
          documentRooms.delete(documentId);
        }
      }
      userConnections.delete(socket.id);

      // 通知其他用户有用户离开
      socket.to(documentId).emit('user-left', {
        socketId: socket.id
      });
    });

    // 用户断开连接
    socket.on('disconnect', () => {
      console.log('用户断开连接:', socket.id);

      // 从所有房间中移除用户
      const userConnection = userConnections.get(socket.id);
      if (userConnection) {
        const { documentId, username } = userConnection;
        if (documentRooms.has(documentId)) {
          documentRooms.get(documentId)!.delete(socket.id);
          if (documentRooms.get(documentId)!.size === 0) {
            documentRooms.delete(documentId);
          }

          // 通知其他用户有用户离开
          socket.to(documentId).emit('user-left', {
            username,
            socketId: socket.id
          });
        }
        userConnections.delete(socket.id);
      }
    });
  });

  // 启动服务器
  const PORT = process.env.WEBSOCKET_PORT || 3001;
  server.listen(PORT, () => {
    console.log(`WebSocket服务器运行在端口 ${PORT}`);
  });

  return new Response('Socket.IO服务器已启动', { status: 200 });
}