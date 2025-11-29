import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const SOCKET_SERVER_URL = process.env.NODE_ENV === 'production' 
      ? process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002'
      : 'http://localhost:3002';

    console.log('正在连接到WebSocket服务器:', SOCKET_SERVER_URL);
    
    socket = io(SOCKET_SERVER_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000
    });

    socket.on('connect', () => {
      console.log('WebSocket连接成功，ID:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('WebSocket断开连接:', reason);
    });

    socket.on('connect_error', (error) => {
      console.error('WebSocket连接错误:', error);
    });

    socket.on('error', (error) => {
      console.error('WebSocket错误:', error);
    });
  }

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};