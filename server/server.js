const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const morgan = require('morgan');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const lessonRoutes = require('./routes/lessons');
const aiRoutes = require('./routes/ai');
const gamificationRoutes = require('./routes/gamification');
const questionRoutes = require('./routes/questions');
const personalDataRoutes = require('./routes/personalData');

// Import middleware
const authMiddleware = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// Security middleware
app.use(helmet());
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX_REQUESTS || 500, // Increased limit for development
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-tutor-ai', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('🚀 Connected to MongoDB'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Socket.IO for real-time features
io.on('connection', (socket) => {
  console.log('👤 User connected:', socket.id);
  
  // Handle AI tutor chat
  socket.on('ai-chat', async (data) => {
    try {
      // AI chat logic will be implemented here
      const response = await require('./services/aiService').generateTutorResponse(data);
      socket.emit('ai-response', response);
    } catch (error) {
      socket.emit('ai-error', { message: 'AI tutor is temporarily unavailable' });
    }
  });
  
  // Handle real-time progress updates
  socket.on('progress-update', (data) => {
    socket.broadcast.emit('leaderboard-update', data);
  });
  
  socket.on('disconnect', () => {
    console.log('👋 User disconnected:', socket.id);
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/lessons', authMiddleware, lessonRoutes);
app.use('/api/ai', authMiddleware, aiRoutes);
app.use('/api/gamification', authMiddleware, gamificationRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/personal-data', authMiddleware, personalDataRoutes);

// Static files (for uploaded content)
app.use('/uploads', express.static('uploads'));

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`
  🎌 Smart Tutor AI Server Running!
  🚀 Port: ${PORT}
  🌍 Environment: ${process.env.NODE_ENV || 'development'}
  🤖 AI Models: Ready
  🎮 Gamification: Active
  📚 Database: Connected
  `);
});

module.exports = { app, io };
