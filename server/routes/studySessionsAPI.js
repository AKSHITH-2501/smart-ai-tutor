const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const StudySession = require('../models/StudySession');
const academicAnalyticsService = require('../services/academicAnalyticsService');

// Start a new study session
router.post('/start', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { 
      subject,
      topic,
      type = 'general',
      estimatedDuration = 25,
      goals = [],
      resources = []
    } = req.body;

    // Check if user has an active session
    const activeSession = await StudySession.findOne({
      user: userId,
      status: 'active'
    });

    if (activeSession) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active study session',
        activeSession: {
          id: activeSession._id,
          subject: activeSession.subject,
          topic: activeSession.topic,
          startTime: activeSession.startTime
        }
      });
    }

    const studySession = new StudySession({
      user: userId,
      subject,
      topic,
      type,
      startTime: new Date(),
      estimatedDuration: parseInt(estimatedDuration),
      goals,
      resources,
      status: 'active',
      pomodoroSettings: {
        workDuration: req.body.workDuration || 25,
        shortBreakDuration: req.body.shortBreakDuration || 5,
        longBreakDuration: req.body.longBreakDuration || 15,
        longBreakInterval: req.body.longBreakInterval || 4
      },
      sessionMetrics: {
        focusScore: 100,
        interruptionCount: 0,
        totalBreakTime: 0,
        completedPomodoros: 0
      }
    });

    const savedSession = await studySession.save();

    res.json({
      success: true,
      message: 'Study session started successfully',
      session: savedSession
    });
  } catch (error) {
    console.error('Error starting study session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start study session',
      error: error.message
    });
  }
});

// End active study session
router.post('/end', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { 
      notes = '',
      difficulty = 3,
      satisfaction = 3,
      achievements = [],
      challenges = []
    } = req.body;

    const activeSession = await StudySession.findOne({
      user: userId,
      status: 'active'
    });

    if (!activeSession) {
      return res.status(404).json({
        success: false,
        message: 'No active study session found'
      });
    }

    const endTime = new Date();
    const actualDuration = Math.floor((endTime - activeSession.startTime) / (1000 * 60)); // in minutes

    activeSession.endTime = endTime;
    activeSession.actualDuration = actualDuration;
    activeSession.status = 'completed';
    activeSession.notes = notes;
    activeSession.difficulty = parseInt(difficulty);
    activeSession.satisfaction = parseInt(satisfaction);
    activeSession.achievements = achievements;
    activeSession.challenges = challenges;

    // Calculate productivity metrics
    const productivityScore = calculateProductivityScore(activeSession);
    activeSession.sessionMetrics.productivityScore = productivityScore;

    const savedSession = await activeSession.save();

    // Update user analytics
    await academicAnalyticsService.updateStudySessionAnalytics(userId, savedSession);

    res.json({
      success: true,
      message: 'Study session completed successfully',
      session: savedSession,
      analytics: {
        duration: actualDuration,
        productivity: productivityScore,
        focusScore: activeSession.sessionMetrics.focusScore
      }
    });
  } catch (error) {
    console.error('Error ending study session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to end study session',
      error: error.message
    });
  }
});

// Update active session (for real-time updates)
router.put('/update', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const updates = req.body;

    const activeSession = await StudySession.findOne({
      user: userId,
      status: 'active'
    });

    if (!activeSession) {
      return res.status(404).json({
        success: false,
        message: 'No active study session found'
      });
    }

    // Update allowed fields
    const allowedUpdates = ['sessionMetrics', 'notes', 'breaks', 'interruptions'];
    const actualUpdates = {};

    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        if (field === 'sessionMetrics') {
          actualUpdates[field] = { ...activeSession[field], ...updates[field] };
        } else {
          actualUpdates[field] = updates[field];
        }
      }
    });

    const updatedSession = await StudySession.findByIdAndUpdate(
      activeSession._id,
      { $set: actualUpdates },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Session updated successfully',
      session: updatedSession
    });
  } catch (error) {
    console.error('Error updating study session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update study session',
      error: error.message
    });
  }
});

// Get active study session
router.get('/active', auth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const activeSession = await StudySession.findOne({
      user: userId,
      status: 'active'
    }).populate('subject', 'name color');

    if (!activeSession) {
      return res.json({
        success: true,
        session: null,
        message: 'No active study session'
      });
    }

    res.json({
      success: true,
      session: activeSession
    });
  } catch (error) {
    console.error('Error fetching active session:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active session',
      error: error.message
    });
  }
});

// Get study session history
router.get('/history', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { 
      page = 1, 
      limit = 20, 
      subject,
      startDate,
      endDate,
      type
    } = req.query;

    const filter = { 
      user: userId,
      status: { $in: ['completed', 'paused'] }
    };

    if (subject) filter.subject = subject;
    if (type) filter.type = type;
    if (startDate || endDate) {
      filter.startTime = {};
      if (startDate) filter.startTime.$gte = new Date(startDate);
      if (endDate) filter.startTime.$lte = new Date(endDate);
    }

    const sessions = await StudySession.find(filter)
      .populate('subject', 'name color')
      .sort({ startTime: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await StudySession.countDocuments(filter);

    // Calculate summary statistics
    const stats = await StudySession.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: 1 },
          totalDuration: { $sum: '$actualDuration' },
          avgDuration: { $avg: '$actualDuration' },
          avgProductivity: { $avg: '$sessionMetrics.productivityScore' },
          avgFocusScore: { $avg: '$sessionMetrics.focusScore' },
          totalPomodoros: { $sum: '$sessionMetrics.completedPomodoros' }
        }
      }
    ]);

    res.json({
      success: true,
      sessions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      },
      statistics: stats[0] || {
        totalSessions: 0,
        totalDuration: 0,
        avgDuration: 0,
        avgProductivity: 0,
        avgFocusScore: 0,
        totalPomodoros: 0
      }
    });
  } catch (error) {
    console.error('Error fetching study session history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch study session history',
      error: error.message
    });
  }
});

// Add break to active session
router.post('/break', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { type = 'short', duration = 5 } = req.body;

    const activeSession = await StudySession.findOne({
      user: userId,
      status: 'active'
    });

    if (!activeSession) {
      return res.status(404).json({
        success: false,
        message: 'No active study session found'
      });
    }

    const breakRecord = {
      type,
      startTime: new Date(),
      duration: parseInt(duration),
      timestamp: new Date()
    };

    activeSession.breaks.push(breakRecord);
    activeSession.sessionMetrics.totalBreakTime += parseInt(duration);

    if (type === 'pomodoro_complete') {
      activeSession.sessionMetrics.completedPomodoros += 1;
    }

    const savedSession = await activeSession.save();

    res.json({
      success: true,
      message: 'Break recorded successfully',
      session: savedSession,
      break: breakRecord
    });
  } catch (error) {
    console.error('Error recording break:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record break',
      error: error.message
    });
  }
});

// Add interruption to active session
router.post('/interruption', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { source = 'unknown', description = '', duration = 1 } = req.body;

    const activeSession = await StudySession.findOne({
      user: userId,
      status: 'active'
    });

    if (!activeSession) {
      return res.status(404).json({
        success: false,
        message: 'No active study session found'
      });
    }

    const interruption = {
      source,
      description,
      duration: parseInt(duration),
      timestamp: new Date()
    };

    activeSession.interruptions.push(interruption);
    activeSession.sessionMetrics.interruptionCount += 1;

    // Reduce focus score based on interruption
    const focusReduction = Math.min(10, duration * 2);
    activeSession.sessionMetrics.focusScore = Math.max(0, 
      activeSession.sessionMetrics.focusScore - focusReduction
    );

    const savedSession = await activeSession.save();

    res.json({
      success: true,
      message: 'Interruption recorded successfully',
      session: savedSession,
      interruption
    });
  } catch (error) {
    console.error('Error recording interruption:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record interruption',
      error: error.message
    });
  }
});

// Get study session analytics
router.get('/analytics', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { period = '7d' } = req.query;

    const analytics = await academicAnalyticsService.getStudySessionAnalytics(userId, period);

    res.json({
      success: true,
      analytics
    });
  } catch (error) {
    console.error('Error fetching study session analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error.message
    });
  }
});

// Utility function to calculate productivity score
function calculateProductivityScore(session) {
  const baseScore = 100;
  const interruptionPenalty = session.sessionMetrics.interruptionCount * 5;
  const focusBonus = (session.sessionMetrics.focusScore - 50) * 0.2;
  const completionBonus = session.actualDuration >= session.estimatedDuration ? 10 : 0;
  
  return Math.max(0, Math.min(100, 
    baseScore - interruptionPenalty + focusBonus + completionBonus
  ));
}

module.exports = router;
