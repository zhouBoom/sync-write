import { Server } from 'socket.io';

// Mock document storage
const documents: { [key: string]: { id: string; title: string; content: string; updatedAt: string } } = {
  'demo': {
    id: 'demo',
    title: '示例文档',
    content: '<h1>欢迎使用 SyncWrite</h1><p>这是一个示例文档，您可以在此处开始编辑。</p>',
    updatedAt: new Date().toISOString()
  },
  'sample-document': {
    id: 'sample-document',
    title: '未命名文档',
    content: '',
    updatedAt: new Date().toISOString()
  }
};

// Track active users per document
const activeUsers: { [key: string]: { [userId: string]: { username: string; cursorPosition: number; selection?: any } } } = {};

// Create a new Socket.IO server instance
const io = new Server({ cors: { origin: '*' } });

// Handle new connections
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Join document room
    socket.on('join-document', (documentId: string, user: { id: string; name: string }) => {
      if (!user || !user.id || !user.name) {
        socket.emit('error', { message: 'User object must contain id and name fields' });
        return;
      }
    socket.join(documentId);
    console.log(`User ${user.name} joined document ${documentId}`);

    // Initialize active users for the document if not exists
    if (!activeUsers[documentId]) {
      activeUsers[documentId] = {};
    }

    // Add user to active users
    activeUsers[documentId][user.id] = { username: user.name, cursorPosition: 0 };

    // Send active users list to all users in the document
    io.to(documentId).emit('active-users', activeUsers[documentId]);

    // Send current document content to the new user
    socket.emit('document-content', documents[documentId] || {
      id: documentId,
      title: '未命名文档',
      content: '',
      updatedAt: new Date().toISOString()
    });

    // Handle cursor position updates
    socket.on('cursor-position', (position: number) => {
      if (activeUsers[documentId] && activeUsers[documentId][user.id]) {
        activeUsers[documentId][user.id].cursorPosition = position;
        io.to(documentId).emit('active-users', activeUsers[documentId]);
      }
    });

    // Handle selection change updates
    socket.on('selection-change', ({ documentId, userId, selection }) => {
      if (activeUsers[documentId] && activeUsers[documentId][userId]) {
        activeUsers[documentId][userId].selection = selection;
        io.to(documentId).emit('active-users', activeUsers[documentId]);
      }
    });

    // Handle document content updates
    socket.on('document-update', (updatedContent: string) => {
      if (documents[documentId]) {
        documents[documentId].content = updatedContent;
        documents[documentId].updatedAt = new Date().toISOString();
        socket.to(documentId).emit('document-update', updatedContent);
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User ${user.name} left document ${documentId}`);
      if (activeUsers[documentId] && activeUsers[documentId][user.id]) {
        delete activeUsers[documentId][user.id];
        io.to(documentId).emit('active-users', activeUsers[documentId]);
      }
    });
  });
});

// Start the Socket.IO server
io.listen(3001);
console.log('Socket.IO server running on port 3001');