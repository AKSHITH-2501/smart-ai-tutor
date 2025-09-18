const express = require('express');
const Subject = require('../models/Subject');
const Assignment = require('../models/Assignment');
const PerformanceMetrics = require('../models/PerformanceMetrics');
const auth = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(auth);

// GET /api/subjects - Get all subjects for the authenticated user
router.get('/', async (req, res) => {
  try {
    const { category, isActive = true } = req.query;
    const userId = req.user._id;

    let query = { createdBy: userId };
    
    if (category) {
      query.category = category;
    }
    
    if (isActive !== 'all') {
      query.isActive = isActive === 'true';
    }

    const subjects = await Subject.find(query)
      .sort({ weightage: -1, name: 1 })
      .lean();

    // Add completion percentage to each subject
    const subjectsWithStats = subjects.map(subject => ({
      ...subject,
      completionPercentage: subject.topics.length > 0 
        ? Math.round((subject.topics.filter(t => t.isCompleted).length / subject.topics.length) * 100)
        : 0
    }));

    res.json({
      success: true,
      data: subjectsWithStats,
      count: subjectsWithStats.length
    });

  } catch (error) {
    console.error('❌ Get Subjects Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subjects',
      error: error.message
    });
  }
});

// GET /api/subjects/:id - Get specific subject with detailed information
router.get('/:id', async (req, res) => {
  try {
    const subjectId = req.params.id;
    const userId = req.user._id;

    const subject = await Subject.findOne({ 
      _id: subjectId, 
      createdBy: userId 
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    // Get recent assignments for this subject
    const recentAssignments = await Assignment.find({
      subject: subjectId,
      student: userId
    })
    .sort({ dueDate: -1 })
    .limit(5)
    .lean();

    // Get performance metrics
    const performanceMetrics = await PerformanceMetrics.findOne({
      subject: subjectId,
      student: userId
    });

    const subjectData = {
      ...subject.toObject(),
      recentAssignments,
      performanceMetrics: performanceMetrics || null,
      upcomingDeadlines: await subject.getUpcomingDeadlines()
    };

    res.json({
      success: true,
      data: subjectData
    });

  } catch (error) {
    console.error('❌ Get Subject Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subject',
      error: error.message
    });
  }
});

// POST /api/subjects - Create new subject
router.post('/', async (req, res) => {
  try {
    const userId = req.user._id;
    const subjectData = {
      ...req.body,
      createdBy: userId
    };

    // Validate required fields
    if (!subjectData.name || !subjectData.code || !subjectData.category) {
      return res.status(400).json({
        success: false,
        message: 'Name, code, and category are required'
      });
    }

    // Check if subject code already exists for this user
    const existingSubject = await Subject.findOne({
      code: subjectData.code.toUpperCase(),
      createdBy: userId
    });

    if (existingSubject) {
      return res.status(400).json({
        success: false,
        message: 'Subject with this code already exists'
      });
    }

    const subject = new Subject(subjectData);
    await subject.save();

    // Create initial performance metrics for this subject
    const performanceMetrics = new PerformanceMetrics({
      student: userId,
      subject: subject._id,
      academicPeriod: {
        year: new Date().getFullYear(),
        semester: getCurrentSemester()
      }
    });
    await performanceMetrics.save();

    res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      data: subject
    });

  } catch (error) {
    console.error('❌ Create Subject Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create subject',
      error: error.message
    });
  }
});

// PUT /api/subjects/:id - Update subject
router.put('/:id', async (req, res) => {
  try {
    const subjectId = req.params.id;
    const userId = req.user._id;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.createdBy;
    delete updateData._id;

    const subject = await Subject.findOneAndUpdate(
      { _id: subjectId, createdBy: userId },
      updateData,
      { new: true, runValidators: true }
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    res.json({
      success: true,
      message: 'Subject updated successfully',
      data: subject
    });

  } catch (error) {
    console.error('❌ Update Subject Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update subject',
      error: error.message
    });
  }
});

// DELETE /api/subjects/:id - Delete subject (soft delete by setting isActive to false)
router.delete('/:id', async (req, res) => {
  try {
    const subjectId = req.params.id;
    const userId = req.user._id;

    const subject = await Subject.findOneAndUpdate(
      { _id: subjectId, createdBy: userId },
      { isActive: false, isArchived: true },
      { new: true }
    );

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    res.json({
      success: true,
      message: 'Subject archived successfully',
      data: subject
    });

  } catch (error) {
    console.error('❌ Delete Subject Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to archive subject',
      error: error.message
    });
  }
});

// POST /api/subjects/:id/topics - Add topic to subject
router.post('/:id/topics', async (req, res) => {
  try {
    const subjectId = req.params.id;
    const userId = req.user._id;
    const topicData = req.body;

    if (!topicData.name) {
      return res.status(400).json({
        success: false,
        message: 'Topic name is required'
      });
    }

    const subject = await Subject.findOne({
      _id: subjectId,
      createdBy: userId
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    subject.topics.push(topicData);
    await subject.save();

    res.status(201).json({
      success: true,
      message: 'Topic added successfully',
      data: subject.topics[subject.topics.length - 1]
    });

  } catch (error) {
    console.error('❌ Add Topic Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add topic',
      error: error.message
    });
  }
});

// PUT /api/subjects/:id/topics/:topicId - Update topic completion status
router.put('/:id/topics/:topicId', async (req, res) => {
  try {
    const { id: subjectId, topicId } = req.params;
    const userId = req.user._id;
    const { isCompleted } = req.body;

    const subject = await Subject.findOne({
      _id: subjectId,
      createdBy: userId
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    const topic = subject.topics.id(topicId);
    if (!topic) {
      return res.status(404).json({
        success: false,
        message: 'Topic not found'
      });
    }

    topic.isCompleted = isCompleted;
    if (isCompleted) {
      topic.completedAt = new Date();
    } else {
      topic.completedAt = undefined;
    }

    await subject.save();

    res.json({
      success: true,
      message: 'Topic updated successfully',
      data: topic
    });

  } catch (error) {
    console.error('❌ Update Topic Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update topic',
      error: error.message
    });
  }
});

// GET /api/subjects/categories - Get all available subject categories
router.get('/meta/categories', async (req, res) => {
  try {
    const categories = [
      'Mathematics',
      'Science', 
      'English',
      'History',
      'Computer Science',
      'Physics',
      'Chemistry',
      'Biology',
      'Geography',
      'Art',
      'Music',
      'Physical Education',
      'Other'
    ];

    res.json({
      success: true,
      data: categories
    });

  } catch (error) {
    console.error('❌ Get Categories Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
});

// GET /api/subjects/analytics/summary - Get subjects analytics summary
router.get('/analytics/summary', async (req, res) => {
  try {
    const userId = req.user._id;

    const subjects = await Subject.find({
      createdBy: userId,
      isActive: true
    });

    const totalSubjects = subjects.length;
    const totalTopics = subjects.reduce((sum, subject) => sum + subject.topics.length, 0);
    const completedTopics = subjects.reduce((sum, subject) => 
      sum + subject.topics.filter(topic => topic.isCompleted).length, 0
    );

    const completionRate = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    // Get subjects by category
    const subjectsByCategory = subjects.reduce((acc, subject) => {
      acc[subject.category] = (acc[subject.category] || 0) + 1;
      return acc;
    }, {});

    // Get upcoming deadlines across all subjects
    const upcomingDeadlines = [];
    for (const subject of subjects) {
      const deadlines = await subject.getUpcomingDeadlines();
      upcomingDeadlines.push(...deadlines);
    }

    res.json({
      success: true,
      data: {
        totalSubjects,
        totalTopics,
        completedTopics,
        completionRate,
        subjectsByCategory,
        upcomingDeadlines: upcomingDeadlines.slice(0, 10) // Limit to 10 most urgent
      }
    });

  } catch (error) {
    console.error('❌ Get Subjects Analytics Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch subjects analytics',
      error: error.message
    });
  }
});

// Helper function to determine current semester
function getCurrentSemester() {
  const month = new Date().getMonth() + 1; // getMonth() returns 0-11
  
  if (month >= 1 && month <= 3) return 'winter';
  if (month >= 4 && month <= 6) return 'spring';
  if (month >= 7 && month <= 9) return 'summer';
  return 'fall';
}

module.exports = router;
