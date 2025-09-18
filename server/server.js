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

// Academic Success Coaching Agent routes
const subjectRoutes = require('./routes/subjects');
const assignmentRoutes = require('./routes/assignments');
const studySessionRoutes = require('./routes/studySessions');
const studySessionAPIRoutes = require('./routes/studySessionsAPI');
const performanceRoutes = require('./routes/performance');
const scheduleRoutes = require('./routes/schedules');
const interventionRoutes = require('./routes/interventions');
const notificationRoutes = require('./routes/notifications');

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
const monitoringService = require('./services/realtimeMonitoringService');

io.on('connection', (socket) => {
  console.log('👤 User connected:', socket.id);
  
  // Handle user authentication for monitoring
  socket.on('authenticate', (data) => {
    try {
      const { userId, token } = data;
      // In a real app, you'd verify the token here
      if (userId) {
        console.log(`🔐 User authenticated for monitoring: ${userId}`);
        socket.userId = userId;
        socket.emit('authentication-success', { userId, socketId: socket.id });
      }
    } catch (error) {
      socket.emit('authentication-error', { message: 'Authentication failed' });
    }
  });

  // Handle real-time monitoring start
  socket.on('start-monitoring', async (data) => {
    try {
      const userId = socket.userId || data.userId;
      if (!userId) {
        socket.emit('monitoring-error', { message: 'User not authenticated' });
        return;
      }
      
      console.log(`🔄 Starting monitoring for user: ${userId}`);
      const result = await monitoringService.startMonitoring(userId, data.options);
      socket.emit('monitoring-started', result);
    } catch (error) {
      socket.emit('monitoring-error', { message: 'Failed to start monitoring' });
    }
  });

  // Handle monitoring stop
  socket.on('stop-monitoring', () => {
    try {
      const userId = socket.userId;
      if (userId) {
        const result = monitoringService.stopMonitoring(userId);
        socket.emit('monitoring-stopped', result);
      }
    } catch (error) {
      socket.emit('monitoring-error', { message: 'Failed to stop monitoring' });
    }
  });

  // Handle manual intervention requests
  socket.on('request-intervention', async (data) => {
    try {
      const userId = socket.userId;
      if (!userId) {
        socket.emit('intervention-error', { message: 'User not authenticated' });
        return;
      }

      const { interventionType, context } = data;
      console.log(`🎯 Manual intervention requested by user ${userId}: ${interventionType}`);
      
      socket.emit('intervention-requested', { 
        interventionType, 
        message: 'Intervention request received',
        timestamp: new Date()
      });
    } catch (error) {
      socket.emit('intervention-error', { message: 'Failed to process intervention request' });
    }
  });
  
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
    // Clean up monitoring when user disconnects
    const userId = socket.userId;
    if (userId) {
      monitoringService.stopMonitoring(userId);
    }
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

// Academic Success Coaching Agent routes
app.use('/api/subjects', subjectRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/study-sessions', studySessionRoutes);
app.use('/api/study-sessions-api', authMiddleware, studySessionAPIRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/interventions', interventionRoutes);
app.use('/api/notifications', authMiddleware, notificationRoutes);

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
