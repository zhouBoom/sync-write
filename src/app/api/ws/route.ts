import { NextRequest } from 'next/server';
import { WebSocketServer, WebSocket } from 'ws';

// Store active connections
type Connection = {
  socket: WebSocket;
  documentId: string;
  userId: string;
  username: string;
};

const connections: Connection[] = [];

// Map document IDs to list of user IDs
const documentUsers: Record<string, string[]> = {};

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const documentId = url.searchParams.get('documentId');
  const token = url.searchParams.get('token');
  
  if (!documentId || !token) {
    return new Response('Missing documentId or token', { status: 400 });
  }

  // Verify token
  let userId: string, username: string;
  try {
    // In a real app, you should verify the token properly
    const decoded = JSON.parse(atob(token.split('.')[1]));
    userId = decoded.id;
    username = decoded.username;
  } catch (error) {
    return new Response('Invalid token', { status: 401 });
  }

  // Upgrade the HTTP request to a WebSocket connection
  const upgradeHeader = request.headers.get('upgrade');
  if (!upgradeHeader || upgradeHeader.toLowerCase() !== 'websocket') {
    return new Response('Expected Upgrade: websocket header', { status: 426 });
  }

  // Create WebSocket server if not exists
  let wss = (global as any).wss as WebSocketServer;
  if (!wss) {
    wss = new WebSocketServer({ noServer: true });
    (global as any).wss = wss;

    // Handle WebSocket connections
    wss.on('connection', (socket: WebSocket, request: Request) => {
      // Get user and documentId from request
      const url = new URL(request.url || '', `http://${request.headers.get('host')}`);
      const documentId = url.searchParams.get('documentId') || (request as any).documentId;
      const token = url.searchParams.get('token');
      let userId: string, username: string;
      
      // Verify token
      try {
        if (!token) throw new Error('No token provided');
        const decoded = JSON.parse(atob(token.split('.')[1]));
        userId = decoded.id;
        username = decoded.username;
      } catch (error) {
        socket.close(1008, 'Invalid token');
        return;
      }

      if (!documentId || !userId || !username) {
        socket.close(1008, 'Missing documentId, userId, or username');
        return;
      }

      // Add to connections
      const connection: Connection = { socket, documentId, userId, username };
      connections.push(connection);

      // Add to document users
      if (!documentUsers[documentId]) {
        documentUsers[documentId] = [];
      }
      if (!documentUsers[documentId].includes(userId)) {
        documentUsers[documentId].push(userId);
      }

      // Broadcast user joined to others in the same document
      broadcastUserList(documentId);

      // Handle messages
      socket.on('message', (data) => {
        const message = JSON.parse(data.toString());

        // Broadcast to all users in the same document except sender
        connections.forEach(conn => {
          if (
            conn.documentId === documentId && 
            conn.userId !== userId && 
            conn.socket.readyState === WebSocket.OPEN
          ) {
            conn.socket.send(JSON.stringify({
              ...message,
              userId,
              username
            }));
          }
        });
      });

      // Handle disconnection
      socket.on('close', () => {
        // Remove from connections
        const index = connections.findIndex(conn => conn.socket === socket);
        if (index !== -1) {
          connections.splice(index, 1);
        }

        // Remove from document users
        if (documentUsers[documentId]) {
          const userIndex = documentUsers[documentId].findIndex(id => id === userId);
          if (userIndex !== -1) {
            documentUsers[documentId].splice(userIndex, 1);
          }

          // Broadcast updated user list
          broadcastUserList(documentId);
        }
      });
    });
  }

  // Handle upgrade
  const response = new Response(null, { status: 101 });
  
  // @ts-ignore - Upgrade is not defined in Response type
  response.upgrade = (socket: WebSocket, request: Request, head: Buffer) => {
    // Add user information and documentId to the request
    (request as any).user = { id: userId, username: username };
    (request as any).documentId = documentId;
    
    wss.handleUpgrade(request, request.socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  };

  return response;
}

// Broadcast user list to all users in a document
function broadcastUserList(documentId: string) {
  const users = documentUsers[documentId] || [];
  const userList = users.map(userId => {
    const connection = connections.find(conn => conn.userId === userId);
    return connection ? { id: connection.userId, username: connection.username } : null;
  }).filter(user => user !== null);

  // Broadcast to all users in the document
  connections.forEach(conn => {
    if (conn.documentId === documentId && conn.socket.readyState === WebSocket.OPEN) {
      conn.socket.send(JSON.stringify({
        type: 'userList',
        users: userList
      }));
    }
  });
}
