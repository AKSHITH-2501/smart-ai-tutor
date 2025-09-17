const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const GameData = require('../models/GameData');
const gamificationService = require('../services/gamificationService');

const router = express.Router();

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, preferences = {} } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Create new user
    const user = new User({
      name,
      email: email.toLowerCase(),
      password,
      ...preferences
    });

    await user.save();

    // Get Sakura character to set as default
    const Character = require('../models/Character');
    const sakuraCharacter = await Character.findOne({ name: 'Sakura' });

    // Create initial game data with Sakura as default character
    const gameData = new GameData({
      user: user._id,
      currentLevel: 1,
      coins: 100,
      gems: 5,
      selectedCharacter: sakuraCharacter ? sakuraCharacter._id : null,
      characterCollection: sakuraCharacter ? [{
        character: sakuraCharacter._id,
        isUnlocked: true,
        bondLevel: 0,
        unlockedAt: new Date()
      }] : []
    });
    await gameData.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          level: user.level,
          totalPoints: user.totalPoints
        }
      }
    });

  } catch (error) {
    console.error('❌ Registration Error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user and include password for comparison
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Process daily login for gamification
    const loginResult = await gamificationService.processDailyLogin(user._id);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          level: user.level,
          totalPoints: user.totalPoints,
          currentStreak: user.currentStreak,
          avatar: user.avatar
        },
        gamification: loginResult
      }
    });

  } catch (error) {
    console.error('❌ Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
});

// Get current user profile
router.get('/me', async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get user with populated data
    const user = await User.findById(userId)
      .populate('selectedCharacter')
      .select('-password');
    
    const gameStatus = await gamificationService.getUserGameStatus(userId);

    res.json({
      success: true,
      data: {
        user,
        gameStatus
      }
    });

  } catch (error) {
    console.error('❌ Get Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile',
      error: error.message
    });
  }
});

// Get current user profile (alternative endpoint for frontend compatibility)
router.get('/profile', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        level: user.level,
        totalPoints: user.totalPoints,
        currentStreak: user.currentStreak,
        avatar: user.avatar
      }
    });

  } catch (error) {
    console.error('❌ Profile Error:', error);
    res.status(401).json({
      success: false,
      message: 'Failed to get profile',
      error: error.message
    });
  }
});

// Verify token
router.get('/verify', async (req, res) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          level: user.level,
          totalPoints: user.totalPoints
        }
      }
    });

  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
});

// Logout (client-side token removal, but we can track it)
router.post('/logout', (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
});

module.exports = router;
