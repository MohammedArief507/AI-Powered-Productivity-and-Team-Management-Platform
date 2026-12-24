import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { isTokenStale } from '../utils/tokenAge.js';
import { getAllowedOrigins } from '../config/origins.js';

// Real-time connection for the Messages module.
// Messages are SENT with normal REST calls (validated and saved there).
// Socket.IO is only used to PUSH new messages to the people who should get them.
export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
  });

  // Check the login token before allowing the connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) throw new Error('No token');

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id passwordChangedAt');
      if (!user || isTokenStale(user, decoded)) throw new Error('No such user');

      socket.data.userId = String(user._id);
      next();
    } catch (error) {
      next(new Error('Not authorized'));
    }
  });

  io.on('connection', (socket) => {
    // Everything for this person (all their tabs) goes to one private room
    socket.join(`user:${socket.data.userId}`);
  });

  return io;
};
