const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mongoose = require('mongoose');

const authMiddleware = async (req, res, next) => {
  try {
    // Check for token in Authorization header first
    let token = req.header('Authorization')?.replace('Bearer ', '');
    
    // If no header token, check query parameter (for download links)
    if (!token && req.query.auth) {
      token = req.query.auth;
    }
    
    if (!token) {
      // Development mode bypass - create dummy user
      if (process.env.NODE_ENV === 'development') {
        console.log('Development mode: bypassing auth');
        req.user = {
          _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'), // Valid ObjectId for dev
          name: 'Development User',
          email: 'dev@example.com',
          role: 'user',
          isActive: true
        };
        return next();
      }
      
      return res.status(401).json({
        error: 'Access denied',
        message: 'No token provided'
      });
    }
    
    // Handle development token (for testing)
    if (token === 'dev-token') {
      if (process.env.NODE_ENV === 'development') {
        console.log('Development mode: using dev-token');
        req.user = {
          _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439011'), // Valid ObjectId for dev
          name: 'Development User',
          email: 'dev@example.com',
          role: 'user',
          isActive: true
        };
        return next();
      }
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'User not found'
      });
    }
    
    if (!user.isActive) {
      return res.status(401).json({
        error: 'Account deactivated',
        message: 'Your account has been deactivated'
      });
    }
    
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'Token is malformed'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired',
        message: 'Please log in again'
      });
    }
    
    res.status(500).json({
      error: 'Authentication error',
      message: 'Something went wrong during authentication'
    });
  }
};

// Optional auth middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-password');
      
      if (user && user.isActive) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};

// Admin middleware
const adminMiddleware = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      error: 'Access denied',
      message: 'Authentication required'
    });
  }
  
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Access denied',
      message: 'Admin privileges required'
    });
  }
  
  next();
};

// Project ownership middleware
const projectOwnershipMiddleware = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.body.projectId;
    const userId = req.user._id;
    
    const Project = require('../models/Project');
    const project = await Project.findById(projectId);
    
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist'
      });
    }

    // Development convenience: bypass permission checks to allow testing
    if (process.env.NODE_ENV === 'development') {
      req.project = project;
      req.isOwner = true;
      return next();
    }
    
    const isOwner = project.author.toString() === userId.toString();
    const isCollaborator = project.collaborators.some(
      collab => collab.user.toString() === userId.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && !isCollaborator) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to access this project'
      });
    }
    
    req.project = project;
    req.isOwner = isOwner;
    next();
  } catch (error) {
    res.status(500).json({
      error: 'Authorization error',
      message: 'Something went wrong checking project permissions'
    });
  }
};

module.exports = {
  authMiddleware,
  optionalAuth,
  adminMiddleware,
  projectOwnershipMiddleware
}; 