import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import { checkEnv } from './config/checkEnv.js';
import { getAllowedOrigins } from './config/origins.js';
import errorHandler, { notFound } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import todoRoutes from './routes/todoRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import calendarRoutes from './routes/calendarRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { initSocket } from './socket/socketServer.js';

import dns from "node:dns";

// Point Node directly at Google's DNS servers, and prefer IPv4 — together
// these fix "querySrv ECONNREFUSED" when connecting to MongoDB Atlas
// (mongodb+srv://...) on some Windows networks. Must run before anything
// that connects to MongoDB.
dns.setServers(["8.8.8.8", "8.8.4.4"]);
dns.setDefaultResultOrder("ipv4first");

const app = express();
app.set("trust proxy", 1);

// On Render the server sits behind one proxy. Without this, every visitor would
// look like the same IP address and share one rate limit.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

// ----- Security and parsing middleware -----
app.use(helmet());
app.use(
  cors({
    origin: getAllowedOrigins(),
    credentials: true,
  })
);
app.use(express.json());

app.use(cors({
  origin: [
    "http://localhost:5173",
    process.env.CLIENT_URL
  ].filter(Boolean),
  credentials: true
}));

// Basic protection against too many requests from one IP
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: Number(process.env.RATE_LIMIT_MAX) || 300, // RATE_LIMIT_MAX in .env can change this
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// ----- Routes -----
app.get('/', (req, res) => {
  res.json({ message: 'AI Productivity Hub API. Try /api/health' });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'AI Productivity Hub API is running',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/todos', todoRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/users', userRoutes);

// ----- Error handling (must come last) -----
app.use(notFound);
app.use(errorHandler);

// ----- Start server -----
// We create an http server (instead of app.listen) so Socket.IO can share it
const server = http.createServer(app);
app.set('io', initSocket(server)); // controllers reach it with req.app.get('io')
const PORT = process.env.PORT || 5000;

const start = async () => {
  checkEnv();
  await connectDB();
  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    console.log(`🌐 Allowed website addresses: ${getAllowedOrigins().join(', ')}`);
  });
};

start();
