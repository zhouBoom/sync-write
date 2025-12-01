import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// 存储文档房间和用户连接
interface UserConnection {
  socketId: string;
  username: string;
  userId: string;
  documentId: string;
  color?: string;
}

const documentRooms = new Map<string, Set<string>>();
const userConnections = new Map<string, UserConnection>();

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
      
      // 存储用户基本信息
      userConnections.set(socket.id, {
        socketId: socket.id,
        username,
        userId,
        documentId: '' // 稍后在join-document时设置
      });

    // 用户加入文档房间
      socket.on('join-document', (data: { documentId: string; username: string; userId: string; color?: string }) => {
        const { documentId, username, userId, color } = data;
        
        // 如果用户之前在其他文档中，先离开
        const existingUser = userConnections.get(socket.id);
        if (existingUser && existingUser.documentId && existingUser.documentId !== documentId) {
          socket.leave(existingUser.documentId);
          // 从旧文档房间中移除
          if (documentRooms.has(existingUser.documentId)) {
            documentRooms.get(existingUser.documentId)!.delete(socket.id);
          }
        }
        
        socket.join(documentId);
        
        // 更新用户连接信息
        userConnections.set(socket.id, {
          socketId: socket.id,
          username,
          userId,
          documentId,
          color
        });

      // 添加到文档房间
      if (!documentRooms.has(documentId)) {
        documentRooms.set(documentId, new Set());
      }
      documentRooms.get(documentId)!.add(socket.id);

      console.log(`用户 ${username} 加入文档 ${documentId}`);

      // 通知其他用户有新用户加入
      socket.to(documentId).emit('user-joined', {
        users: Array.from(documentRooms.get(documentId) || [])
          .map(socketId => {
            const user = userConnections.get(socketId);
            return user ? { 
              id: user.userId, 
              username: user.username,
              color: user.color 
            } : null;
          })
          .filter(Boolean)
      });

      // 发送当前在线用户列表给新用户
      const roomUsers = Array.from(documentRooms.get(documentId) || [])
        .map(socketId => {
          const user = userConnections.get(socketId);
          return user ? { 
            id: user.userId, 
            username: user.username,
            color: user.color 
          } : null;
        })
        .filter(Boolean);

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

    // 处理用户主动离开文档
      socket.on('leave-document', (data: { documentId: string; userId: string }) => {
        const { documentId } = data;
        const userInfo = userConnections.get(socket.id);
        
        if (userInfo && userInfo.documentId === documentId) {
          console.log(`用户 ${userInfo.username} 离开文档 ${documentId}`);
          
          // 离开socket房间
          socket.leave(documentId);
          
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
                return user ? { 
                  id: user.userId, 
                  username: user.username,
                  color: user.color 
                } : null;
              })
              .filter(Boolean)
          });

          // 清除用户的文档信息
          userInfo.documentId = '';
          userConnections.set(socket.id, userInfo);
        }
      });

      // 处理断开连接
      socket.on('disconnect', () => {
        console.log('用户断开连接:', socket.id);
        
        const userInfo = userConnections.get(socket.id);
        if (userInfo && userInfo.documentId) {
          const { documentId, username, userId } = userInfo;
          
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
                return user ? { 
                  id: user.userId, 
                  username: user.username,
                  color: user.color 
                } : null;
              })
              .filter(Boolean)
          });
        }

        // 删除用户连接信息
        userConnections.delete(socket.id);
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