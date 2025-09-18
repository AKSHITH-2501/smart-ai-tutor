const express = require('express');
const Assignment = require('../models/Assignment');
const Subject = require('../models/Subject');
const StudySession = require('../models/StudySession');
const PerformanceMetrics = require('../models/PerformanceMetrics');
const auth = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(auth);

// GET /api/assignments - Get all assignments for the authenticated user
router.get('/', async (req, res) => {
  try {
    const { 
      status, 
      subject, 
      type, 
      priority, 
      startDate, 
      endDate,
      page = 1, 
      limit = 20,
      sortBy = 'dueDate',
      sortOrder = 'asc'
    } = req.query;
    
    const userId = req.user._id;
    let query = { student: userId };

    // Apply filters
    if (status) query.status = status;
    if (subject) query.subject = subject;
    if (type) query.type = type;
    if (priority) query.priority = priority;

    // Date range filter
    if (startDate || endDate) {
      query.dueDate = {};
      if (startDate) query.dueDate.$gte = new Date(startDate);
      if (endDate) query.dueDate.$lte = new Date(endDate);
    }

    // Sorting
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const maxLimit = Math.min(parseInt(limit), 100); // Cap at 100

    const assignments = await Assignment.find(query)
      .populate('subject', 'name code category color')
      .sort(sortOptions)
      .skip(skip)
      .limit(maxLimit)
      .lean();

    const totalCount = await Assignment.countDocuments(query);

    // Add computed fields
    const assignmentsWithStats = assignments.map(assignment => ({
      ...assignment,
      isOverdue: assignment.status !== 'completed' && new Date() > new Date(assignment.dueDate),
      timeRemaining: assignment.status !== 'completed' 
        ? Math.max(0, new Date(assignment.dueDate) - new Date()) 
        : 0,
      completionPercentage: assignment.progress ? assignment.progress.completionPercentage : 0
    }));

    res.json({
      success: true,
      data: assignmentsWithStats,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / maxLimit),
        totalCount,
        hasNext: skip + maxLimit < totalCount,
        hasPrev: parseInt(page) > 1
      }
    });

  } catch (error) {
    console.error('❌ Get Assignments Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assignments',
      error: error.message
    });
  }
});

// GET /api/assignments/:id - Get specific assignment with detailed information
router.get('/:id', async (req, res) => {
  try {
    const assignmentId = req.params.id;
    const userId = req.user._id;

    const assignment = await Assignment.findOne({
      _id: assignmentId,
      student: userId
    })
    .populate('subject', 'name code category color gradingSystem')
    .lean();

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    // Get related study sessions
    const studySessions = await StudySession.find({
      assignment: assignmentId,
      student: userId
    })
    .sort({ startTime: -1 })
    .limit(10)
    .lean();

    // Calculate total time spent
    const totalTimeSpent = studySessions.reduce((total, session) => 
      total + (session.actualDuration || 0), 0
    );

    const assignmentData = {
      ...assignment,
      studySessions,
      totalTimeSpent,
      isOverdue: assignment.status !== 'completed' && new Date() > new Date(assignment.dueDate),
      timeRemaining: assignment.status !== 'completed' 
        ? Math.max(0, new Date(assignment.dueDate) - new Date()) 
        : 0
    };

    res.json({
      success: true,
      data: assignmentData
    });

  } catch (error) {
    console.error('❌ Get Assignment Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assignment',
      error: error.message
    });
  }
});

// POST /api/assignments - Create new assignment
router.post('/', async (req, res) => {
  try {
    const userId = req.user._id;
    const assignmentData = {
      ...req.body,
      student: userId
    };

    // Validate required fields
    if (!assignmentData.title || !assignmentData.subject || !assignmentData.dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Title, subject, and due date are required'
      });
    }

    // Verify subject exists and belongs to user
    const subject = await Subject.findOne({
      _id: assignmentData.subject,
      createdBy: userId
    });

    if (!subject) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subject'
      });
    }

    const assignment = new Assignment(assignmentData);
    await assignment.save();

    // Populate subject information for response
    await assignment.populate('subject', 'name code category color');

    res.status(201).json({
      success: true,
      message: 'Assignment created successfully',
      data: assignment
    });

  } catch (error) {
    console.error('❌ Create Assignment Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create assignment',
      error: error.message
    });
  }
});

// PUT /api/assignments/:id - Update assignment
router.put('/:id', async (req, res) => {
  try {
    const assignmentId = req.params.id;
    const userId = req.user._id;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.student;
    delete updateData._id;

    const assignment = await Assignment.findOneAndUpdate(
      { _id: assignmentId, student: userId },
      updateData,
      { new: true, runValidators: true }
    )
    .populate('subject', 'name code category color');

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    res.json({
      success: true,
      message: 'Assignment updated successfully',
      data: assignment
    });

  } catch (error) {
    console.error('❌ Update Assignment Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update assignment',
      error: error.message
    });
  }
});

// DELETE /api/assignments/:id - Delete assignment
router.delete('/:id', async (req, res) => {
  try {
    const assignmentId = req.params.id;
    const userId = req.user._id;

    const assignment = await Assignment.findOneAndDelete({
      _id: assignmentId,
      student: userId
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    res.json({
      success: true,
      message: 'Assignment deleted successfully',
      data: assignment
    });

  } catch (error) {
    console.error('❌ Delete Assignment Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete assignment',
      error: error.message
    });
  }
});

// PUT /api/assignments/:id/progress - Update assignment progress
router.put('/:id/progress', async (req, res) => {
  try {
    const assignmentId = req.params.id;
    const userId = req.user._id;
    const { completionPercentage, notes, timeSpent } = req.body;

    if (completionPercentage < 0 || completionPercentage > 100) {
      return res.status(400).json({
        success: false,
        message: 'Completion percentage must be between 0 and 100'
      });
    }

    const assignment = await Assignment.findOne({
      _id: assignmentId,
      student: userId
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    // Update progress
    assignment.progress.completionPercentage = completionPercentage;
    if (notes) assignment.progress.notes = notes;
    if (timeSpent) assignment.progress.timeSpent += timeSpent;
    assignment.progress.lastUpdated = new Date();

    // Auto-update status based on completion
    if (completionPercentage === 100) {
      assignment.status = 'completed';
      assignment.completedAt = new Date();
    } else if (completionPercentage > 0) {
      assignment.status = 'in_progress';
    }

    await assignment.save();

    res.json({
      success: true,
      message: 'Assignment progress updated successfully',
      data: assignment.progress
    });

  } catch (error) {
    console.error('❌ Update Assignment Progress Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update assignment progress',
      error: error.message
    });
  }
});

// POST /api/assignments/:id/submit - Submit assignment with grade
router.post('/:id/submit', async (req, res) => {
  try {
    const assignmentId = req.params.id;
    const userId = req.user._id;
    const { grade, feedback, submissionNotes } = req.body;

    const assignment = await Assignment.findOne({
      _id: assignmentId,
      student: userId
    })
    .populate('subject');

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    if (assignment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Assignment already submitted'
      });
    }

    // Update assignment with submission details
    assignment.status = 'completed';
    assignment.completedAt = new Date();
    assignment.progress.completionPercentage = 100;
    
    if (grade !== undefined) {
      assignment.grade = {
        score: grade,
        maxScore: assignment.grade?.maxScore || 100,
        feedback: feedback || '',
        gradedAt: new Date()
      };
    }

    if (submissionNotes) {
      assignment.progress.notes = submissionNotes;
    }

    await assignment.save();

    // Update performance metrics if grade is provided
    if (grade !== undefined) {
      await updatePerformanceMetrics(userId, assignment.subject._id, assignment);
    }

    res.json({
      success: true,
      message: 'Assignment submitted successfully',
      data: assignment
    });

  } catch (error) {
    console.error('❌ Submit Assignment Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit assignment',
      error: error.message
    });
  }
});

// GET /api/assignments/dashboard/overview - Get assignments dashboard overview
router.get('/dashboard/overview', async (req, res) => {
  try {
    const userId = req.user._id;
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Get assignments due this week
    const dueThisWeek = await Assignment.find({
      student: userId,
      dueDate: { $gte: today, $lte: nextWeek },
      status: { $ne: 'completed' }
    })
    .populate('subject', 'name code color')
    .sort({ dueDate: 1 })
    .lean();

    // Get overdue assignments
    const overdue = await Assignment.find({
      student: userId,
      dueDate: { $lt: today },
      status: { $ne: 'completed' }
    })
    .populate('subject', 'name code color')
    .sort({ dueDate: 1 })
    .lean();

    // Get recent completions (last 7 days)
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const recentCompletions = await Assignment.find({
      student: userId,
      status: 'completed',
      completedAt: { $gte: weekAgo }
    })
    .populate('subject', 'name code color')
    .sort({ completedAt: -1 })
    .lean();

    // Get statistics
    const totalAssignments = await Assignment.countDocuments({ student: userId });
    const completedAssignments = await Assignment.countDocuments({ 
      student: userId, 
      status: 'completed' 
    });
    const inProgressAssignments = await Assignment.countDocuments({ 
      student: userId, 
      status: 'in_progress' 
    });

    // Calculate average grade
    const gradesAggregate = await Assignment.aggregate([
      { $match: { student: userId, 'grade.score': { $exists: true } } },
      { $group: { _id: null, averageGrade: { $avg: '$grade.score' } } }
    ]);
    
    const averageGrade = gradesAggregate.length > 0 ? gradesAggregate[0].averageGrade : null;

    res.json({
      success: true,
      data: {
        dueThisWeek,
        overdue,
        recentCompletions,
        statistics: {
          total: totalAssignments,
          completed: completedAssignments,
          inProgress: inProgressAssignments,
          completionRate: totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 0,
          averageGrade: averageGrade ? Math.round(averageGrade * 100) / 100 : null
        }
      }
    });

  } catch (error) {
    console.error('❌ Get Assignments Dashboard Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assignments dashboard',
      error: error.message
    });
  }
});

// GET /api/assignments/analytics/performance - Get assignment performance analytics
router.get('/analytics/performance', async (req, res) => {
  try {
    const userId = req.user._id;
    const { period = '30', subject } = req.query;
    
    const daysBack = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    let matchQuery = {
      student: userId,
      completedAt: { $gte: startDate },
      status: 'completed'
    };

    if (subject) {
      matchQuery.subject = subject;
    }

    // Performance by subject
    const performanceBySubject = await Assignment.aggregate([
      { $match: matchQuery },
      { $lookup: {
          from: 'subjects',
          localField: 'subject',
          foreignField: '_id',
          as: 'subjectInfo'
      }},
      { $unwind: '$subjectInfo' },
      { $group: {
          _id: '$subject',
          subjectName: { $first: '$subjectInfo.name' },
          totalAssignments: { $sum: 1 },
          averageGrade: { $avg: '$grade.score' },
          totalTimeSpent: { $sum: '$progress.timeSpent' }
      }},
      { $sort: { averageGrade: -1 } }
    ]);

    // Grade trends over time
    const gradeTrends = await Assignment.aggregate([
      { $match: matchQuery },
      { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          averageGrade: { $avg: '$grade.score' },
          count: { $sum: 1 }
      }},
      { $sort: { _id: 1 } }
    ]);

    // Assignment type performance
    const typePerformance = await Assignment.aggregate([
      { $match: matchQuery },
      { $group: {
          _id: '$type',
          totalAssignments: { $sum: 1 },
          averageGrade: { $avg: '$grade.score' },
          completionRate: { $avg: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
      }},
      { $sort: { averageGrade: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        performanceBySubject,
        gradeTrends,
        typePerformance,
        period: `${daysBack} days`
      }
    });

  } catch (error) {
    console.error('❌ Get Assignment Analytics Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assignment analytics',
      error: error.message
    });
  }
});

// Helper function to update performance metrics
async function updatePerformanceMetrics(userId, subjectId, assignment) {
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

    // Add assignment to performance history
    performanceMetrics.assignmentHistory.push({
      assignment: assignment._id,
      score: assignment.grade.score,
      maxScore: assignment.grade.maxScore || 100,
      submittedAt: assignment.completedAt,
      type: assignment.type
    });

    await performanceMetrics.save();
  } catch (error) {
    console.error('❌ Update Performance Metrics Error:', error);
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
