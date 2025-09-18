const express = require('express');
const StudySession = require('../models/StudySession');
const Subject = require('../models/Subject');
const Assignment = require('../models/Assignment');
const PerformanceMetrics = require('../models/PerformanceMetrics');
const auth = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(auth);

// GET /api/study-sessions - Get all study sessions for the authenticated user
router.get('/', async (req, res) => {
  try {
    const { 
      subject, 
      assignment,
      startDate, 
      endDate,
      environment,
      page = 1, 
      limit = 20,
      sortBy = 'startTime',
      sortOrder = 'desc'
    } = req.query;
    
    const userId = req.user._id;
    let query = { student: userId };

    // Apply filters
    if (subject) query.subject = subject;
    if (assignment) query.assignment = assignment;
    if (environment) query.environment = environment;

    // Date range filter
    if (startDate || endDate) {
      query.startTime = {};
      if (startDate) query.startTime.$gte = new Date(startDate);
      if (endDate) query.startTime.$lte = new Date(endDate);
    }

    // Sorting
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const maxLimit = Math.min(parseInt(limit), 100);

    const studySessions = await StudySession.find(query)
      .populate('subject', 'name code category color')
      .populate('assignment', 'title type dueDate')
      .sort(sortOptions)
      .skip(skip)
      .limit(maxLimit)
      .lean();

    const totalCount = await StudySession.countDocuments(query);

    // Add computed fields
    const sessionsWithStats = studySessions.map(session => ({
      ...session,
      efficiency: session.actualDuration > 0 
        ? Math.round((session.focusTime / session.actualDuration) * 100)
        : 0,
      productivityScore: calculateProductivityScore(session)
    }));

    res.json({
      success: true,
      data: sessionsWithStats,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / maxLimit),
        totalCount,
        hasNext: skip + maxLimit < totalCount,
        hasPrev: parseInt(page) > 1
      }
    });

  } catch (error) {
    console.error('❌ Get Study Sessions Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch study sessions',
      error: error.message
    });
  }
});

// GET /api/study-sessions/:id - Get specific study session with detailed information
router.get('/:id', async (req, res) => {
  try {
    const sessionId = req.params.id;
    const userId = req.user._id;

    const studySession = await StudySession.findOne({
      _id: sessionId,
      student: userId
    })
    .populate('subject', 'name code category color')
    .populate('assignment', 'title type dueDate status')
    .lean();

    if (!studySession) {
      return res.status(404).json({
        success: false,
        message: 'Study session not found'
      });
    }

    // Calculate additional metrics
    const sessionData = {
      ...studySession,
      efficiency: studySession.actualDuration > 0 
        ? Math.round((studySession.focusTime / studySession.actualDuration) * 100)
        : 0,
      productivityScore: calculateProductivityScore(studySession),
      breakEfficiency: studySession.breaks.length > 0
        ? calculateBreakEfficiency(studySession.breaks)
        : null
    };

    res.json({
      success: true,
      data: sessionData
    });

  } catch (error) {
    console.error('❌ Get Study Session Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch study session',
      error: error.message
    });
  }
});

// POST /api/study-sessions - Create new study session
router.post('/', async (req, res) => {
  try {
    const userId = req.user._id;
    const sessionData = {
      ...req.body,
      student: userId
    };

    // Validate required fields
    if (!sessionData.subject || !sessionData.startTime) {
      return res.status(400).json({
        success: false,
        message: 'Subject and start time are required'
      });
    }

    // Verify subject exists and belongs to user
    const subject = await Subject.findOne({
      _id: sessionData.subject,
      createdBy: userId
    });

    if (!subject) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subject'
      });
    }

    // Verify assignment if provided
    if (sessionData.assignment) {
      const assignment = await Assignment.findOne({
        _id: sessionData.assignment,
        student: userId
      });

      if (!assignment) {
        return res.status(400).json({
          success: false,
          message: 'Invalid assignment'
        });
      }
    }

    const studySession = new StudySession(sessionData);
    await studySession.save();

    // Populate related fields for response
    await studySession.populate('subject', 'name code category color');
    if (studySession.assignment) {
      await studySession.populate('assignment', 'title type dueDate');
    }

    res.status(201).json({
      success: true,
      message: 'Study session created successfully',
      data: studySession
    });

  } catch (error) {
    console.error('❌ Create Study Session Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create study session',
      error: error.message
    });
  }
});

// PUT /api/study-sessions/:id - Update study session
router.put('/:id', async (req, res) => {
  try {
    const sessionId = req.params.id;
    const userId = req.user._id;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.student;
    delete updateData._id;

    const studySession = await StudySession.findOneAndUpdate(
      { _id: sessionId, student: userId },
      updateData,
      { new: true, runValidators: true }
    )
    .populate('subject', 'name code category color')
    .populate('assignment', 'title type dueDate');

    if (!studySession) {
      return res.status(404).json({
        success: false,
        message: 'Study session not found'
      });
    }

    res.json({
      success: true,
      message: 'Study session updated successfully',
      data: studySession
    });

  } catch (error) {
    console.error('❌ Update Study Session Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update study session',
      error: error.message
    });
  }
});

// DELETE /api/study-sessions/:id - Delete study session
router.delete('/:id', async (req, res) => {
  try {
    const sessionId = req.params.id;
    const userId = req.user._id;

    const studySession = await StudySession.findOneAndDelete({
      _id: sessionId,
      student: userId
    });

    if (!studySession) {
      return res.status(404).json({
        success: false,
        message: 'Study session not found'
      });
    }

    res.json({
      success: true,
      message: 'Study session deleted successfully',
      data: studySession
    });

  } catch (error) {
    console.error('❌ Delete Study Session Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete study session',
      error: error.message
    });
  }
});

// POST /api/study-sessions/:id/end - End an active study session
router.post('/:id/end', async (req, res) => {
  try {
    const sessionId = req.params.id;
    const userId = req.user._id;
    const { 
      endTime, 
      focusLevel, 
      distractions, 
      accomplishments, 
      notes,
      resourcesUsed 
    } = req.body;

    const studySession = await StudySession.findOne({
      _id: sessionId,
      student: userId
    });

    if (!studySession) {
      return res.status(404).json({
        success: false,
        message: 'Study session not found'
      });
    }

    if (studySession.endTime) {
      return res.status(400).json({
        success: false,
        message: 'Study session already ended'
      });
    }

    // Update session with end details
    studySession.endTime = endTime || new Date();
    studySession.actualDuration = Math.round(
      (studySession.endTime - studySession.startTime) / (1000 * 60)
    ); // Duration in minutes

    if (focusLevel !== undefined) studySession.focusLevel = focusLevel;
    if (distractions !== undefined) studySession.distractions = distractions;
    if (accomplishments) studySession.accomplishments = accomplishments;
    if (notes) studySession.notes = notes;
    if (resourcesUsed) studySession.resourcesUsed = resourcesUsed;

    // Calculate focus time (actual duration minus break time)
    const totalBreakTime = studySession.breaks.reduce((total, breakItem) => 
      total + (breakItem.duration || 0), 0
    );
    studySession.focusTime = Math.max(0, studySession.actualDuration - totalBreakTime);

    await studySession.save();

    // Update performance metrics
    await updateStudyMetrics(userId, studySession.subject, studySession);

    // Calculate productivity score for response
    const productivityScore = calculateProductivityScore(studySession);

    res.json({
      success: true,
      message: 'Study session ended successfully',
      data: {
        ...studySession.toObject(),
        productivityScore,
        efficiency: studySession.actualDuration > 0 
          ? Math.round((studySession.focusTime / studySession.actualDuration) * 100)
          : 0
      }
    });

  } catch (error) {
    console.error('❌ End Study Session Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to end study session',
      error: error.message
    });
  }
});

// POST /api/study-sessions/:id/break - Add break to study session
router.post('/:id/break', async (req, res) => {
  try {
    const sessionId = req.params.id;
    const userId = req.user._id;
    const { startTime, endTime, type = 'short', reason } = req.body;

    if (!startTime) {
      return res.status(400).json({
        success: false,
        message: 'Break start time is required'
      });
    }

    const studySession = await StudySession.findOne({
      _id: sessionId,
      student: userId
    });

    if (!studySession) {
      return res.status(404).json({
        success: false,
        message: 'Study session not found'
      });
    }

    const breakData = {
      startTime: new Date(startTime),
      type,
      reason
    };

    if (endTime) {
      breakData.endTime = new Date(endTime);
      breakData.duration = Math.round(
        (breakData.endTime - breakData.startTime) / (1000 * 60)
      ); // Duration in minutes
    }

    studySession.breaks.push(breakData);
    await studySession.save();

    res.json({
      success: true,
      message: 'Break added successfully',
      data: studySession.breaks[studySession.breaks.length - 1]
    });

  } catch (error) {
    console.error('❌ Add Break Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add break',
      error: error.message
    });
  }
});

// PUT /api/study-sessions/:id/break/:breakId - End break
router.put('/:id/break/:breakId', async (req, res) => {
  try {
    const { id: sessionId, breakId } = req.params;
    const userId = req.user._id;
    const { endTime } = req.body;

    const studySession = await StudySession.findOne({
      _id: sessionId,
      student: userId
    });

    if (!studySession) {
      return res.status(404).json({
        success: false,
        message: 'Study session not found'
      });
    }

    const breakItem = studySession.breaks.id(breakId);
    if (!breakItem) {
      return res.status(404).json({
        success: false,
        message: 'Break not found'
      });
    }

    breakItem.endTime = endTime ? new Date(endTime) : new Date();
    breakItem.duration = Math.round(
      (breakItem.endTime - breakItem.startTime) / (1000 * 60)
    );

    await studySession.save();

    res.json({
      success: true,
      message: 'Break ended successfully',
      data: breakItem
    });

  } catch (error) {
    console.error('❌ End Break Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to end break',
      error: error.message
    });
  }
});

// GET /api/study-sessions/dashboard/overview - Get study sessions dashboard
router.get('/dashboard/overview', async (req, res) => {
  try {
    const userId = req.user._id;
    const { period = '7' } = req.query;
    
    const daysBack = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    // Get study sessions in period
    const studySessions = await StudySession.find({
      student: userId,
      startTime: { $gte: startDate }
    })
    .populate('subject', 'name code color')
    .populate('assignment', 'title type')
    .sort({ startTime: -1 })
    .lean();

    // Calculate statistics
    const totalSessions = studySessions.length;
    const totalStudyTime = studySessions.reduce((sum, session) => 
      sum + (session.actualDuration || 0), 0
    );
    const totalFocusTime = studySessions.reduce((sum, session) => 
      sum + (session.focusTime || 0), 0
    );
    const averageFocusLevel = studySessions.length > 0
      ? studySessions.reduce((sum, session) => sum + (session.focusLevel || 0), 0) / studySessions.length
      : 0;

    // Study time by subject
    const timeBySubject = studySessions.reduce((acc, session) => {
      if (session.subject) {
        const subjectName = session.subject.name;
        acc[subjectName] = (acc[subjectName] || 0) + (session.actualDuration || 0);
      }
      return acc;
    }, {});

    // Daily study patterns
    const dailyPatterns = studySessions.reduce((acc, session) => {
      const date = session.startTime.toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, totalTime: 0, sessions: 0, averageFocus: 0 };
      }
      acc[date].totalTime += session.actualDuration || 0;
      acc[date].sessions += 1;
      acc[date].averageFocus += session.focusLevel || 0;
      return acc;
    }, {});

    // Calculate average focus for each day
    Object.values(dailyPatterns).forEach(day => {
      day.averageFocus = day.sessions > 0 ? day.averageFocus / day.sessions : 0;
    });

    // Get recent sessions
    const recentSessions = studySessions.slice(0, 10);

    res.json({
      success: true,
      data: {
        statistics: {
          totalSessions,
          totalStudyTime,
          totalFocusTime,
          averageFocusLevel: Math.round(averageFocusLevel * 10) / 10,
          efficiency: totalStudyTime > 0 ? Math.round((totalFocusTime / totalStudyTime) * 100) : 0,
          averageSessionLength: totalSessions > 0 ? Math.round(totalStudyTime / totalSessions) : 0
        },
        timeBySubject,
        dailyPatterns: Object.values(dailyPatterns).sort((a, b) => a.date.localeCompare(b.date)),
        recentSessions,
        period: `${daysBack} days`
      }
    });

  } catch (error) {
    console.error('❌ Get Study Sessions Dashboard Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch study sessions dashboard',
      error: error.message
    });
  }
});

// GET /api/study-sessions/analytics/productivity - Get productivity analytics
router.get('/analytics/productivity', async (req, res) => {
  try {
    const userId = req.user._id;
    const { period = '30', subject } = req.query;
    
    const daysBack = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    let matchQuery = {
      student: userId,
      startTime: { $gte: startDate },
      endTime: { $exists: true }
    };

    if (subject) {
      matchQuery.subject = subject;
    }

    // Productivity trends over time
    const productivityTrends = await StudySession.aggregate([
      { $match: matchQuery },
      { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$startTime' } },
          averageFocusLevel: { $avg: '$focusLevel' },
          totalStudyTime: { $sum: '$actualDuration' },
          totalFocusTime: { $sum: '$focusTime' },
          sessionCount: { $sum: 1 }
      }},
      { $addFields: {
          efficiency: { $multiply: [{ $divide: ['$totalFocusTime', '$totalStudyTime'] }, 100] }
      }},
      { $sort: { _id: 1 } }
    ]);

    // Study patterns by time of day
    const timePatterns = await StudySession.aggregate([
      { $match: matchQuery },
      { $addFields: {
          hour: { $hour: '$startTime' }
      }},
      { $group: {
          _id: '$hour',
          averageFocusLevel: { $avg: '$focusLevel' },
          totalSessions: { $sum: 1 },
          averageDuration: { $avg: '$actualDuration' }
      }},
      { $sort: { _id: 1 } }
    ]);

    // Environment effectiveness
    const environmentStats = await StudySession.aggregate([
      { $match: matchQuery },
      { $group: {
          _id: '$environment',
          averageFocusLevel: { $avg: '$focusLevel' },
          totalSessions: { $sum: 1 },
          averageDuration: { $avg: '$actualDuration' },
          efficiency: { $avg: { $divide: ['$focusTime', '$actualDuration'] } }
      }},
      { $sort: { averageFocusLevel: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        productivityTrends,
        timePatterns,
        environmentStats,
        period: `${daysBack} days`
      }
    });

  } catch (error) {
    console.error('❌ Get Productivity Analytics Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch productivity analytics',
      error: error.message
    });
  }
});

// Helper function to calculate productivity score
function calculateProductivityScore(session) {
  if (!session.actualDuration || session.actualDuration === 0) return 0;

  let score = 0;
  
  // Focus level component (40%)
  score += (session.focusLevel || 0) * 0.4;
  
  // Efficiency component (30%) - focus time vs actual duration
  const efficiency = session.focusTime / session.actualDuration;
  score += efficiency * 100 * 0.3;
  
  // Duration component (20%) - optimal range is 25-90 minutes
  let durationScore = 0;
  if (session.actualDuration >= 25 && session.actualDuration <= 90) {
    durationScore = 100;
  } else if (session.actualDuration < 25) {
    durationScore = (session.actualDuration / 25) * 100;
  } else {
    durationScore = Math.max(50, 100 - ((session.actualDuration - 90) / 10));
  }
  score += durationScore * 0.2;
  
  // Break pattern component (10%)
  const breaks = session.breaks || [];
  let breakScore = 100;
  if (session.actualDuration > 60 && breaks.length === 0) {
    breakScore = 50; // Penalize long sessions without breaks
  }
  score += breakScore * 0.1;

  return Math.min(100, Math.max(0, Math.round(score)));
}

// Helper function to calculate break efficiency
function calculateBreakEfficiency(breaks) {
  if (!breaks.length) return null;

  let totalBreakTime = 0;
  let optimalBreaks = 0;

  breaks.forEach(breakItem => {
    totalBreakTime += breakItem.duration || 0;
    
    // Optimal break: 5-15 minutes
    if (breakItem.duration >= 5 && breakItem.duration <= 15) {
      optimalBreaks++;
    }
  });

  return {
    totalBreaks: breaks.length,
    totalBreakTime,
    optimalBreaks,
    efficiency: breaks.length > 0 ? Math.round((optimalBreaks / breaks.length) * 100) : 0
  };
}

// Helper function to update study metrics
async function updateStudyMetrics(userId, subjectId, studySession) {
  try {
    let performanceMetrics = await PerformanceMetrics.findOne({
      student: userId,
      subject: subjectId
    });

    if (!performanceMetrics) {
      performanceMetrics = new PerformanceMetrics({
        student: userId,
        subject: subjectId,
        academicPeriod: {
          year: new Date().getFullYear(),
          semester: getCurrentSemester()
        }
      });
    }

    // Add study session to metrics
    performanceMetrics.studySessionHistory.push({
      sessionId: studySession._id,
      duration: studySession.actualDuration,
      focusLevel: studySession.focusLevel,
      date: studySession.startTime
    });

    await performanceMetrics.save();
  } catch (error) {
    console.error('❌ Update Study Metrics Error:', error);
  }
}

// Helper function to get current semester
function getCurrentSemester() {
  const month = new Date().getMonth() + 1;
  if (month >= 1 && month <= 3) return 'winter';
  if (month >= 4 && month <= 6) return 'spring';
  if (month >= 7 && month <= 9) return 'summer';
  return 'fall';
}

module.exports = router;
