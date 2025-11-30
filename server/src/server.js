const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const projectRoutes = require('./routes/projects');
const chapterRoutes = require('./routes/chapters');
const mediaRoutes = require('./routes/media');
const exportRoutes = require('./routes/exports');
const versionRoutes = require('./routes/versions');
const notificationRoutes = require('./routes/notifications');
const aiRoutes = require('./routes/ai');
const messageRoutes = require('./routes/messages');

const app = express();
const server = createServer(app);

// Security middleware
app.use(helmet());
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// CORS configuration
const corsOptions = process.env.NODE_ENV === 'production' 
  ? {
      origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        const allowedOrigins = [
          'http://localhost:3000',
          'http://localhost:5173',
          'http://localhost:5174',
          'http://127.0.0.1:5173',
          'http://127.0.0.1:5174',
          process.env.CORS_ORIGIN
        ].filter(Boolean);
        
        if (allowedOrigins.indexOf(origin) !== -1) {
          callback(null, true);
        } else {
          console.log('CORS blocked origin:', origin);
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: [
        'Origin',
        'X-Requested-With', 
        'Content-Type', 
        'Accept', 
        'Authorization',
        'Cache-Control'
      ]
    }
  : {
      // Development: Allow all origins
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['*']
    };

app.use(cors(corsOptions));

// Additional CORS debugging middleware
app.use((req, res, next) => {
  console.log(`[CORS DEBUG] ${req.method} ${req.path} - Origin: ${req.get('origin') || 'none'}`);
  next();
});

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static upload files (try both potential locations)
const projectUploads = path.resolve(__dirname, '../../uploads');
const serverUploads = path.resolve(__dirname, '../uploads');
console.log('[STATIC] Serving uploads from:', projectUploads);
console.log('[STATIC] Also serving uploads from (fallback):', serverUploads);
app.use('/uploads', (req, res, next) => { res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); next(); });
app.use('/uploads', express.static(projectUploads));
app.use('/uploads', express.static(serverUploads));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/chapters', chapterRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api', versionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/messages', messageRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation Error',
      message: Object.values(err.errors).map(e => e.message).join(', ')
    });
  }
  
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Invalid Token',
      message: 'Please authenticate'
    });
  }
  
  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid ID',
      message: 'Invalid resource ID'
    });
  }
  
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`
  });
});

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://lumber-click:jltaguJ3kXNYOS4p@lumberclick.zw5kc84.mongodb.net/', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

mongoose.connection.on('connected', () => {
  console.log('Connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('Disconnected from MongoDB');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down server...');
  await mongoose.connection.close();
  process.exit(0);
});

// Socket.io configuration
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? [process.env.CORS_ORIGIN]
      : ["http://localhost:3000", "http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Socket.io authentication middleware
const jwt = require('jsonwebtoken');
const User = require('./models/User');

io.use(async (socket, next) => {
  try {
    console.log('=== SOCKET.IO AUTHENTICATION ===');
    console.log('Socket ID:', socket.id);
    console.log('Handshake auth:', socket.handshake.auth);
    
    const token = socket.handshake.auth.token;
    if (!token) {
      console.error('No token provided in socket handshake');
      return next(new Error('No authentication token provided'));
    }
    
    console.log('Token received:', token.substring(0, 20) + '...');
    console.log('JWT_SECRET available:', !!process.env.JWT_SECRET);
    
    const jwtSecret = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
    const decoded = jwt.verify(token, jwtSecret);
    console.log('Token decoded successfully:', { 
      id: decoded.id, 
      userId: decoded.userId, 
      iat: decoded.iat 
    });
    
    // Handle both 'id' and 'userId' fields for backward compatibility
    const userId = decoded.id || decoded.userId;
    if (!userId) {
      console.error('No user ID found in token payload');
      return next(new Error('Invalid token payload'));
    }
    
    const user = await User.findById(userId);
    if (!user) {
      console.error('User not found for ID:', userId);
      return next(new Error('User not found'));
    }
    
    console.log('User authenticated:', { id: user._id, name: user.name, email: user.email });
    
    socket.userId = user._id.toString();
    socket.user = user;
    next();
  } catch (err) {
    console.error('Socket authentication error:', err.message);
    console.error('Error details:', {
      name: err.name,
      message: err.message,
      token: socket.handshake.auth.token ? 'Present' : 'Missing'
    });
    next(new Error(`Authentication failed: ${err.message}`));
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`User ${socket.user.name} connected (${socket.userId})`);
  
  // Join project rooms
  socket.on('join-project', (projectId) => {
    socket.join(`project_${projectId}`);
    console.log(`User ${socket.user.name} joined project ${projectId}`);
  });
  
  // Leave project rooms
  socket.on('leave-project', (projectId) => {
    socket.leave(`project_${projectId}`);
    console.log(`User ${socket.user.name} left project ${projectId}`);
  });
  
  // Handle chat messages
  socket.on('send-message', async (data) => {
    try {
      const { projectId, content, type = 'text', replyTo } = data;
      
      // Verify user has access to project
      const Project = require('./models/Project');
      const project = await Project.findById(projectId);
      
      if (!project) {
        socket.emit('error', { message: 'Project not found' });
        return;
      }
      
      const isCollaborator = project.author.toString() === socket.userId ||
        project.collaborators.some(collab => 
          collab.user.toString() === socket.userId && collab.status === 'accepted'
        );
      
      if (!isCollaborator) {
        socket.emit('error', { message: 'Access denied' });
        return;
      }
      
      // Create message
      const Message = require('./models/Message');
      const message = await Message.create({
        projectId,
        userId: socket.userId,
        content,
        type,
        replyTo
      });
      
      // Populate user data
      await message.populate('userId', 'name email avatar');
      if (replyTo) {
        await message.populate('replyTo');
      }
      
      // Broadcast to project room
      io.to(`project_${projectId}`).emit('new-message', message);
      
    } catch (error) {
      console.error('Socket message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });
  
  // Handle typing indicators
  socket.on('typing', (data) => {
    socket.to(`project_${data.projectId}`).emit('user-typing', {
      userId: socket.userId,
      userName: socket.user.name,
      projectId: data.projectId
    });
  });
  
  socket.on('stop-typing', (data) => {
    socket.to(`project_${data.projectId}`).emit('user-stop-typing', {
      userId: socket.userId,
      projectId: data.projectId
    });
  });
  
  socket.on('disconnect', () => {
    console.log(`User ${socket.user.name} disconnected`);
  });
});

// Make io available to routes
app.set('io', io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log('JWT_SECRET loaded:', process.env.JWT_SECRET ? 'YES' : 'NO');
  console.log('JWT_SECRET value:', process.env.JWT_SECRET || 'USING_FALLBACK');
  console.log('Socket.io enabled for real-time messaging');
  console.log('MongoDB URI:', process.env.MONGODB_URI ? 'SET' : 'NOT_SET');
}); 