const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const initializeSockets = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication token required'));
    }
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
      socket.data.userId = payload.sub;
      socket.data.role = payload.role;
      return next();
    } catch {
      return next(new Error('Invalid or expired socket token'));
    }
  });

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.data.userId}`;
    socket.join(userRoom);

    socket.on('conversation:join', (conversationId) => {
      if (typeof conversationId === 'string' && conversationId.length > 0) {
        socket.join(`conversation:${conversationId}`);
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      if (typeof conversationId === 'string' && conversationId.length > 0) {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on('disconnect', () => {
      // Presence cleanup handled by Socket.IO rooms automatically.
    });
  });

  return io;
};

module.exports = { initializeSockets };
