import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import errorHandler, { notFound } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';

const app = express();

// ----- Security and parsing middleware -----
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// Basic protection against too many requests from one IP
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use('/api/auth', authRoutes);

// ----- Routes -----
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'AI Productivity Hub API is running',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

// (Module routes will be added here in later steps)

// ----- Error handling (must come last) -----
app.use(notFound);
app.use(errorHandler);

// ----- Start server -----
// We create an http server (instead of app.listen) because
// Socket.IO for the Messages module will attach to it in Step 11.
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
};

start();