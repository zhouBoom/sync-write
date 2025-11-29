import { Server as SocketIOServer } from 'socket.io';

let io: SocketIOServer | null = null;

export function setSocketIO(socketIO: SocketIOServer) {
  io = socketIO;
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