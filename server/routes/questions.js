/**
 * Topic-based Lesson Generation API Routes
 */

const express = require('express');
const TopicLessonGenerator = require('../services/notebookQuestionGeneration.js');
const TopicLessonPlan = require('../models/TopicLessonPlan.js');
const authMiddleware = require('../middleware/auth.js');

const router = express.Router();
const lessonGenerator = new TopicLessonGenerator();

/**
 * Generate comprehensive lessons for a topic (streaming/chunked)
 * POST /api/questions/generate-topic-lessons
 */
router.post('/generate-topic-lessons', authMiddleware, async (req, res) => {
  try {
    const { topicName, difficulty = 'intermediate' } = req.body;

    if (!topicName) {
      return res.status(400).json({
        success: false,
        message: 'Topic name is required'
      });
    }

    console.log(`Starting chunked generation for topic: ${topicName}`);

    // Check if lesson plan already exists
    let existingPlan;
    try {
      existingPlan = await lessonGenerator.checkExistingPlan(topicName);
    } catch (dbError) {
      console.log('⚠️ Database check timeout, proceeding with generation');
      existingPlan = null;
    }

    if (existingPlan) {
      return res.json({
        success: true,
        message: 'Existing lesson plan retrieved successfully',
        data: existingPlan
      });
    }

    // Start chunked generation
    const chunkGenerator = lessonGenerator.generateTopicLessonsChunked(topicName, difficulty);

    let lessonPlan = null;

    // Process the generated lesson plan - wait for the final complete plan
    for await (const generatedPlan of chunkGenerator) {
      if (generatedPlan) {
        // Skip progress updates, wait for the final lesson plan
        if (generatedPlan.type === 'progress') {
          console.log(`📊 Progress: ${generatedPlan.completed}/${generatedPlan.total} lessons generated`);
          continue;
        }
        
        // This should be the final complete lesson plan
        lessonPlan = generatedPlan;
        
        // Ensure required fields are set
        if (!lessonPlan.mainTopic) {
          lessonPlan.mainTopic = topicName;
          console.log(`⚠️ Fixed missing mainTopic: ${topicName}`);
        }
        if (!lessonPlan.difficulty) {
          lessonPlan.difficulty = difficulty;
        }
        
        console.log(`✅ Generated lesson plan for: ${lessonPlan.mainTopic} with ${lessonPlan.totalLessons || lessonPlan.lessons?.length || 0} lessons`);
        break; // Now we have the complete plan
      }
    }

    // Ensure we have a valid lesson plan
    if (!lessonPlan) {
      throw new Error('Failed to generate lesson plan');
    }

    // Check if already saved by generator
    if (lessonPlan.alreadySaved && lessonPlan._id) {
      console.log(`✅ Lesson plan already saved to database with ID: ${lessonPlan._id}`);
    } else {
      console.log('⚠️ Lesson plan was not saved by generator, attempting save now...');
      try {
        const savedPlan = await lessonGenerator.saveLessonPlan(lessonPlan);
        if (savedPlan._id) {
          lessonPlan._id = savedPlan._id;
          console.log(`✅ Successfully saved to database with ID: ${savedPlan._id} (via route handler)`);
        }
      } catch (dbError) {
        console.error('Database save error (proceeding without save):', dbError.message);
        lessonPlan._id = lessonPlan._id || 'temp_' + Date.now();
      }
    }

    // Add to user's recent lessons if authenticated
    if (req.user) {
      try {
        const User = require('../models/User');
        const user = await User.findById(req.user._id);
        if (user) {
          user.addRecentLesson({
            lessonPlanId: lessonPlan._id,
            mainTopic: lessonPlan.mainTopic,
            subject: 'AI Generated',
            difficulty: lessonPlan.difficulty,
            progress: 0,
            completedLessons: 0,
            totalLessons: lessonPlan.totalLessons || lessonPlan.lessons?.length || 1,
            status: 'not-started'
          });
          await user.save();
          console.log(`✅ Added "${lessonPlan.mainTopic}" to user's recent lessons`);
        }
      } catch (userUpdateError) {
        console.log('⚠️ Failed to add to recent lessons:', userUpdateError.message);
      }
    }

    res.json({
      success: true,
      message: 'Topic lessons generated successfully',
      data: lessonPlan
    });

  } catch (error) {
    console.error('Topic lesson generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate topic lessons',
      error: error.message
    });
  }
});

/**
 * Get lesson plans with pagination and filtering
 * GET /api/questions/lessons?page=1&limit=10&topic=optional
 */
router.get('/lessons', authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const topic = req.query.topic;
    const skip = (page - 1) * limit;

    console.log(`Fetching lesson plans for user: ${userId}, page: ${page}, limit: ${limit}`);

    // Build query - include lessons without createdBy field for backwards compatibility
    let query = {
      $or: [
        { createdBy: userId },
        { createdBy: { $exists: false } },
        { isPublic: true }
      ]
    };

    if (topic) {
      query.mainTopic = { $regex: topic, $options: 'i' };
    }

    console.log('🔍 Database query:', JSON.stringify(query, null, 2));

    // Get total count for pagination
    const totalCount = await TopicLessonPlan.countDocuments(query);
    console.log(`📊 Found ${totalCount} lesson plans matching query`);

    // Fetch lesson plans - INCLUDE the lessons field!
    const lessonPlans = await TopicLessonPlan.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('mainTopic difficulty totalLessons createdAt generatedAt metadata isPublic lessons')
      .populate('createdBy', 'name email')
      .lean();

    console.log(`✅ Retrieved ${lessonPlans.length} lesson plans for response`);

    // Debug: Log the actual lesson content to see what's in the database
    if (lessonPlans.length > 0) {
      const firstPlan = lessonPlans[0];
      console.log('🔍 First lesson plan details:');
      console.log('- Main Topic:', firstPlan.mainTopic);
      console.log('- Total Lessons:', firstPlan.totalLessons);
      console.log('- Has lessons array:', !!firstPlan.lessons);
      if (firstPlan.lessons && firstPlan.lessons.length > 0) {
        console.log('- First lesson title:', firstPlan.lessons[0].title);
        console.log('- First lesson content preview:', firstPlan.lessons[0].content?.substring(0, 100) + '...');
      }
    }

    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      success: true,
      data: {
        lessonPlans,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Error fetching lesson plans:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson plans',
      error: error.message
    });
  }
});

/**
 * Get single lesson plan by ID
 * GET /api/questions/lesson/:id
 */
router.get('/lesson/:id', authMiddleware, async (req, res) => {
  try {
    const lessonId = req.params.id;
    const userId = req.user?.id;

    console.log(`🔍 Fetching lesson plan: ${lessonId} for user: ${userId}`);

    const lessonPlan = await TopicLessonPlan.findOne({
      _id: lessonId,
      $or: [
        { createdBy: userId },
        { createdBy: { $exists: false } },
        { isPublic: true }
      ]
    }).populate('createdBy', 'name email');

    if (!lessonPlan) {
      return res.status(404).json({
        success: false,
        message: 'Lesson plan not found or access denied'
      });
    }

    console.log(`✅ Found lesson plan: ${lessonPlan.mainTopic}`);

    res.json({
      success: true,
      data: lessonPlan
    });

  } catch (error) {
    console.error('Error fetching lesson plan:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson plan',
      error: error.message
    });
  }
});

/**
 * Get recent lesson plans from database
 * GET /api/questions/recent-lessons
 */
router.get('/recent-lessons', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const recentLessons = await lessonGenerator.getRecentLessonPlans(limit);

    res.json({
      success: true,
      message: 'Recent lessons retrieved successfully',
      data: recentLessons
    });

  } catch (error) {
    console.error('Recent lessons retrieval error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve recent lessons',
      error: error.message
    });
  }
});

/**
 * Get all lesson plans from database
 * GET /api/questions/all-lessons
 */
router.get('/all-lessons', async (req, res) => {
  try {
    const allLessons = await lessonGenerator.getAllLessonPlans();

    res.json({
      success: true,
      message: 'All lessons retrieved successfully',
      data: allLessons
    });

  } catch (error) {
    console.error('All lessons retrieval error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve lessons',
      error: error.message
    });
  }
});

/**
 * Record lesson study activity
 * POST /api/questions/record-activity
 */
router.post('/record-activity', async (req, res) => {
  try {
    const { planId, action } = req.body;

    if (!planId) {
      return res.status(400).json({
        success: false,
        message: 'Plan ID is required'
      });
    }

    await lessonGenerator.recordLessonActivity(planId, action);

    res.json({
      success: true,
      message: 'Activity recorded successfully'
    });

  } catch (error) {
    console.error('Activity recording error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record activity',
      error: error.message
    });
  }
});

/**
 * Generate single lesson for a subtopic
 * POST /api/questions/generate-single-lesson
 */
router.post('/generate-single-lesson', async (req, res) => {
  try {
    const { subtopic, mainTopic, difficulty = 'intermediate' } = req.body;

    if (!subtopic || !mainTopic) {
      return res.status(400).json({
        success: false,
        message: 'Subtopic and main topic are required'
      });
    }

    console.log(`Generating single lesson: ${subtopic} for ${mainTopic}`);

    const lesson = await lessonGenerator.generateComprehensiveLesson(
      subtopic, 
      mainTopic, 
      difficulty, 
      1
    );

    res.json({
      success: true,
      message: 'Single lesson generated successfully',
      data: lesson
    });

  } catch (error) {
    console.error('Single lesson generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate lesson',
      error: error.message
    });
  }
});

/**
 * Get available topic templates
 * GET /api/questions/topic-templates
 */
router.get('/topic-templates', authMiddleware, async (req, res) => {
  try {
    const templates = {
      "oop in python": {
        title: "Object-Oriented Programming in Python",
        description: "Complete OOP concepts with classes, inheritance, polymorphism, and more",
        estimatedLessons: 8,
        difficulty: ["beginner", "intermediate", "advanced"]
      },
      "data structures": {
        title: "Data Structures and Algorithms",
        description: "Comprehensive coverage of arrays, lists, trees, graphs, and algorithms",
        estimatedLessons: 8,
        difficulty: ["beginner", "intermediate", "advanced"]
      },
      "web development": {
        title: "Modern Web Development",
        description: "Full-stack web development from HTML/CSS to backend frameworks",
        estimatedLessons: 8,
        difficulty: ["beginner", "intermediate", "advanced"]
      },
      "machine learning": {
        title: "Machine Learning Fundamentals",
        description: "ML concepts from basics to advanced neural networks",
        estimatedLessons: 8,
        difficulty: ["beginner", "intermediate", "advanced"]
      },
      "database design": {
        title: "Database Design and SQL",
        description: "Database concepts, normalization, and advanced SQL queries",
        estimatedLessons: 6,
        difficulty: ["beginner", "intermediate", "advanced"]
      }
    };

    res.json({
      success: true,
      data: {
        templates,
        total: Object.keys(templates).length
      }
    });
  } catch (error) {
    console.error('Template retrieval error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve templates',
      error: error.message
    });
  }
});

/**
 * Get question generation history
 * GET /api/questions/history
 */
router.get('/history', authMiddleware, async (req, res) => {
  try {
    // This would typically query a database
    // For now, return empty array
    res.json({
      success: true,
      data: {
        history: [],
        total: 0
      }
    });
  } catch (error) {
    console.error('History retrieval error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve history',
      error: error.message
    });
  }
});

/**
 * Test the lesson generation service
 * GET /api/questions/test-lesson-generation
 */
router.get('/test-lesson-generation', authMiddleware, async (req, res) => {
  try {
    console.log('Testing lesson generation with OOP in Python...');

    const testLesson = await lessonGenerator.generateComprehensiveLesson(
      'Classes and Objects',
      'OOP in Python', 
      'beginner',
      1
    );

    res.json({
      success: true,
      message: 'Test lesson generated successfully',
      data: testLesson,
      service_status: 'operational'
    });

  } catch (error) {
    console.error('Test lesson generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Test failed',
      error: error.message,
      service_status: 'error'
    });
  }
});

/**
 * Delete a lesson plan
 * DELETE /api/questions/lesson/:id
 */
router.delete('/lesson/:id', authMiddleware, async (req, res) => {
  try {
    const lessonId = req.params.id;
    const userId = req.user?.id;

    console.log(`🗑️ Attempting to delete lesson plan: ${lessonId} for user: ${userId}`);

    // Find the lesson plan first to check ownership
    const lessonPlan = await TopicLessonPlan.findById(lessonId);

    if (!lessonPlan) {
      return res.status(404).json({
        success: false,
        message: 'Lesson plan not found'
      });
    }

    // Check if user has permission to delete (owner or no owner set)
    if (lessonPlan.createdBy && lessonPlan.createdBy.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this lesson plan'
      });
    }

    // Delete the lesson plan
    await TopicLessonPlan.findByIdAndDelete(lessonId);

    console.log(`✅ Successfully deleted lesson plan: ${lessonPlan.mainTopic}`);

    res.json({
      success: true,
      message: 'Lesson plan deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting lesson plan:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete lesson plan',
      error: error.message
    });
  }
});

/**
 * Record lesson activity (view, complete, etc.)
 * POST /api/questions/lesson/:id/activity
 */
router.post('/lesson/:id/activity', authMiddleware, async (req, res) => {
  try {
    const lessonId = req.params.id;
    const { action } = req.body;
    const userId = req.user?.id;

    console.log(`📊 Recording activity: ${action} for lesson: ${lessonId} by user: ${userId}`);

    // Update the lesson plan with activity info
    await TopicLessonPlan.findByIdAndUpdate(lessonId, {
      $inc: { 'metadata.viewCount': action === 'view' ? 1 : 0 },
      $set: { 'metadata.lastAccessed': new Date() }
    });

    res.json({
      success: true,
      message: 'Activity recorded successfully'
    });

  } catch (error) {
    console.error('Error recording activity:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record activity',
      error: error.message
    });
  }
});

module.exports = router;
