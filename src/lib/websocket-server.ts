import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// 存储文档房间和用户连接
const documentRooms = new Map<string, Set<string>>();
const userConnections = new Map<string, { socketId: string; userId: string; username: string; documentId: string; color: string }>();

// 生成随机颜色
function generateRandomColor(): string {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
    '#F8B739', '#52B788', '#E74C3C', '#3498DB',
    '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

export function createWebSocketServer(port: number = 3002) {
  const server = createServer();
  
  const io = new SocketIOServer(server, {
    cors: {
      origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  console.log('WebSocket服务器初始化...');

  // 处理Socket连接
  io.on('connection', (socket) => {
    console.log('用户连接:', socket.id);
    console.log('认证信息:', socket.handshake.auth);
    
    // 验证认证信息
    const { token, userId, username } = socket.handshake.auth;
    if (!token || !userId || !username) {
      console.log('缺少认证信息，断开连接');
      socket.disconnect();
      return;
    }
    
    console.log(`用户认证成功 - ID: ${userId}, 用户名: ${username}`);

    // 用户加入文档房间
      socket.on('join-document', (data: { documentId: string; username: string; userId: string }) => {
        const { documentId, username, userId } = data;
        
        socket.join(documentId);
        
        // 检查是否已有相同userId的用户连接到该文档
        const existingUser = Array.from(userConnections.values())
          .find(user => user.userId === userId && user.documentId === documentId);
        
        if (existingUser) {
          // 如果已有相同userId的用户连接，移除旧连接
          const oldSocketId = existingUser.socketId;
          userConnections.delete(oldSocketId);
          if (documentRooms.has(documentId)) {
            documentRooms.get(documentId)!.delete(oldSocketId);
          }
        }
        
        // 存储用户连接信息
        userConnections.set(socket.id, {
          socketId: socket.id,
          userId: userId,
          username,
          documentId,
          color: generateRandomColor()
        });

        // 添加到文档房间
        if (!documentRooms.has(documentId)) {
          documentRooms.set(documentId, new Set());
        }
        documentRooms.get(documentId)!.add(socket.id);

        console.log(`用户 ${username} 加入文档 ${documentId}`);

        // 获取当前房间内的所有用户，并去重
        const roomUsers = Array.from(documentRooms.get(documentId) || [])
          .map(socketId => {
            const user = userConnections.get(socketId);
            return user ? { id: user.userId, username: user.username, color: user.color } : null;
          })
          .filter(Boolean)
          // 按userId去重
          .filter((user, index, self) => 
            index === self.findIndex((u) => (u as { id: string; username: string; color: string }).id === (user as { id: string; username: string; color: string }).id)
          ) as { id: string; username: string; color: string }[];

        // 通知其他用户有新用户加入
        socket.to(documentId).emit('user-joined', { users: roomUsers });

        // 发送当前在线用户列表给新用户
        socket.emit('users-list', { users: roomUsers });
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
          users: Array.from(documentRooms.get(documentId) || [])
            .map(socketId => {
              const user = userConnections.get(socketId);
              return user ? { id: user.userId, username: user.username, color: user.color } : null;
            })
            .filter(Boolean)
        });

        // 删除用户连接信息
        userConnections.delete(socket.id);
      }
    });
  });

  // 启动服务器
  server.listen(port, () => {
    console.log(`WebSocket服务器运行在端口 ${port}`);
  });

  return { io, server };
}

// 如果直接运行此文件，启动WebSocket服务器
if (require.main === module) {
  const port = parseInt(process.env.WEBSOCKET_PORT || '3002', 10);
  createWebSocketServer(port);
}