const express = require('express');
const aiService = require('../services/aiService');
const Lesson = require('../models/Lesson');
const UserProgress = require('../models/UserProgress');
const gamificationService = require('../services/gamificationService');

const router = express.Router();

// Generate lesson content using AI
router.post('/generate-lesson', async (req, res) => {
  try {
    const { subject, topic, difficulty, customPrompt } = req.body;
    const userId = req.user._id;

    // Validate input
    if (!subject || !topic || !difficulty) {
      return res.status(400).json({
        success: false,
        message: 'Subject, topic, and difficulty are required'
      });
    }

    // Get user profile for personalization
    const userProfile = {
      age: req.user.age,
      learningStyle: req.user.learningStyle || 'visual',
      preferredLanguage: req.user.preferredLanguage || 'en',
      preferredDifficulty: req.user.preferredDifficulty || difficulty
    };

    // Generate lesson using AI
    const lessonContent = await aiService.generateLessonContent(
      subject, 
      topic, 
      difficulty, 
      userProfile
    );

    // Save lesson to database
    const lesson = new Lesson({
      ...lessonContent,
      createdBy: 'ai',
      isPublished: true
    });

    await lesson.save();

    // Generate quiz questions for the lesson
    const quiz = await aiService.generateQuizQuestions(lessonContent, difficulty);
    lesson.quiz = quiz;
    await lesson.save();

    res.json({
      success: true,
      message: 'Lesson generated successfully',
      data: {
        lesson: lesson,
        generatedAt: new Date(),
        personalizedFor: userId
      }
    });

  } catch (error) {
    console.error('❌ AI Lesson Generation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate lesson',
      error: error.message
    });
  }
});

// Chat with AI tutor
router.post('/chat', async (req, res) => {
  try {
    const { message, context = {} } = req.body;
    const userId = req.user._id;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    // Generate AI response
    const aiResponse = await aiService.generateTutorResponse(
      message, 
      {
        ...context,
        userId,
        userLevel: req.user.level,
        userPreferences: {
          language: req.user.preferredLanguage,
          learningStyle: req.user.learningStyle
        }
      }
    );

    // Award points for AI interaction
    const pointResult = await gamificationService.awardPoints(
      userId, 
      'tutorInteraction'
    );

    res.json({
      success: true,
      data: {
        response: aiResponse,
        pointsAwarded: pointResult.pointsAwarded
      }
    });

  } catch (error) {
    console.error('❌ AI Chat Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate AI response',
      error: error.message
    });
  }
});

// Get personalized lesson recommendations
router.get('/recommendations/:userId?', async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;
    
    // Get user's progress and preferences
    const userProgress = await UserProgress.find({ user: userId })
      .populate('lesson')
      .lean();

    // Analyze user performance
    const gameData = await gamificationService.getUserGameStatus(userId);
    const analysis = await aiService.analyzeUserPerformance(userProgress, gameData);

    // Get recommended lessons based on AI analysis
    const recommendations = await this.getPersonalizedRecommendations(
      userId, 
      analysis, 
      req.user
    );

    res.json({
      success: true,
      data: {
        analysis,
        recommendations,
        personalizedFor: userId
      }
    });

  } catch (error) {
    console.error('❌ AI Recommendations Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recommendations',
      error: error.message
    });
  }
});

// Adapt lesson content for user
router.post('/adapt-content', async (req, res) => {
  try {
    const { lessonId, adaptationType } = req.body;
    const userId = req.user._id;

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Get user's learning profile
    const userProfile = {
      learningStyle: req.user.learningStyle,
      preferredLanguage: req.user.preferredLanguage,
      level: req.user.level,
      accessibilityNeeds: req.user.accessibilityNeeds
    };

    // Adapt content using AI
    const adaptedContent = await aiService.adaptContentForUser(
      lesson.sections.find(s => s.type === 'explanation')?.content || lesson.description,
      userProfile
    );

    // Save adaptation for future use
    lesson.aiAdaptations.push({
      userLevel: req.user.level.toString(),
      learningStyle: req.user.learningStyle,
      adaptedContent: adaptedContent,
      adaptedAt: new Date()
    });

    await lesson.save();

    res.json({
      success: true,
      data: {
        originalContent: lesson.description,
        adaptedContent: adaptedContent,
        adaptedFor: userProfile
      }
    });

  } catch (error) {
    console.error('❌ AI Content Adaptation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to adapt content',
      error: error.message
    });
  }
});

// Generate quiz questions for custom content
router.post('/generate-quiz', async (req, res) => {
  try {
    const { content, difficulty = 'intermediate', questionCount = 5 } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Content is required to generate quiz'
      });
    }

    const quiz = await aiService.generateQuizQuestions(
      { title: 'Custom Quiz', description: content },
      difficulty,
      questionCount
    );

    res.json({
      success: true,
      data: {
        quiz,
        generatedAt: new Date(),
        difficulty,
        questionCount: quiz.questions.length
      }
    });

  } catch (error) {
    console.error('❌ AI Quiz Generation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate quiz',
      error: error.message
    });
  }
});

// Helper method for getting personalized recommendations
async function getPersonalizedRecommendations(userId, analysis, user) {
  try {
    // Get lessons user hasn't completed
    const completedLessons = await UserProgress.find({ 
      user: userId, 
      status: { $in: ['completed', 'mastered'] } 
    }).select('lesson');
    
    const completedLessonIds = completedLessons.map(p => p.lesson);

    // Find suitable lessons
    const recommendations = await Lesson.find({
      _id: { $nin: completedLessonIds },
      difficulty: user.preferredDifficulty || 'beginner',
      subject: { $in: user.learningGoals || [] },
      isPublished: true
    })
    .limit(5)
    .sort({ 'analytics.completionRate': -1 });

    return recommendations.map(lesson => ({
      lesson,
      reason: this.generateRecommendationReason(lesson, analysis),
      priority: this.calculatePriority(lesson, analysis, user)
    }));

  } catch (error) {
    console.error('❌ Error getting recommendations:', error);
    return [];
  }
}

function generateRecommendationReason(lesson, analysis) {
  if (analysis.improvementAreas.includes(lesson.subject)) {
    return `Recommended to strengthen your ${lesson.subject} skills`;
  }
  if (analysis.strengths.includes(lesson.subject)) {
    return `Perfect for your strong ${lesson.subject} abilities`;
  }
  return 'Great next step in your learning journey';
}

function calculatePriority(lesson, analysis, user) {
  let priority = 50; // Base priority
  
  // Higher priority for improvement areas
  if (analysis.improvementAreas.includes(lesson.subject)) {
    priority += 30;
  }
  
  // Match difficulty preference
  if (lesson.difficulty === user.preferredDifficulty) {
    priority += 20;
  }
  
  // Popular lessons get slight boost
  if (lesson.analytics.completionRate > 80) {
    priority += 10;
  }
  
  return Math.min(priority, 100);
}

// === GEMINI-SPECIFIC ROUTES ===

// Generate lesson using Gemini 2.5 Flash
router.post('/gemini/generate-lesson', async (req, res) => {
  try {
    const { subject, topic, gradeLevel, duration, includeCoding } = req.body;
    const userId = req.user._id;

    // Validate input
    if (!subject || !topic) {
      return res.status(400).json({
        success: false,
        message: 'Subject and topic are required'
      });
    }

    if (!aiService.isGeminiAvailable) {
      return res.status(503).json({
        success: false,
        message: 'Gemini service is not available. Please add GEMINI_API_KEY to environment.',
        fallback: true
      });
    }

    console.log(`🚀 Generating lesson: ${subject} - ${topic}`);

    // Generate lesson content with AI service
    const result = await aiService.generateLessonContent(
      subject,
      topic,
      difficulty || 'medium',
      { userId: req.user._id, age: req.user.age }
    );

    if (result && result.title) {
      // Save to database
      const lesson = new Lesson(result);
      await lesson.save();

      // Update user progress
      await UserProgress.findOneAndUpdate(
        { userId },
        {
          $inc: { 
            totalLessonsCompleted: 1,
            totalXPEarned: 50
          },
          $push: {
            completedLessons: {
              lessonId: lesson._id,
              completedAt: new Date(),
              score: 100
            }
          }
        },
        { upsert: true, new: true }
      );

      // Award achievement for using Gemini
      await gamificationService.checkAndAwardAchievements(userId, 'lesson_completion');

      res.json({
        success: true,
        message: 'Lesson generated successfully with Gemini 2.5 Flash!',
        lesson: lesson,
        aiModel: 'gemini-2.5-flash',
        xpEarned: 50
      });

    } else {
      throw new Error('Failed to generate lesson with Gemini');
    }

  } catch (error) {
    console.error('❌ Gemini lesson generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate lesson with Gemini',
      error: error.message,
      fallback: true
    });
  }
});

// Generate adaptive tutor response using Gemini
router.post('/gemini/tutor-response', async (req, res) => {
  try {
    const { message, topic, studentLevel, context } = req.body;
    const userId = req.user._id;

    if (!message || !topic) {
      return res.status(400).json({
        success: false,
        message: 'Message and topic are required'
      });
    }

    if (!aiService.isGeminiAvailable) {
      return res.status(503).json({
        success: false,
        message: 'Gemini service is not available',
        fallback: true
      });
    }

    console.log(`🤖 Generating tutor response for: ${message}`);

    const result = await aiService.generateTutorResponse(
      message,
      { topic, difficulty: studentLevel || 'intermediate' }
    );

    if (result && result.message) {
      // Update user interaction stats
      await UserProgress.findOneAndUpdate(
        { userId },
        {
          $inc: { 
            totalInteractions: 1,
            totalXPEarned: 5
          }
        },
        { upsert: true, new: true }
      );

      res.json({
        success: true,
        response: result.message,
        aiModel: 'gemini-1.5-flash',
        context: {
          ...context,
          topic,
          studentLevel,
          timestamp: new Date()
        },
        xpEarned: 5
      });

    } else {
      throw new Error('Failed to generate tutor response');
    }

  } catch (error) {
    console.error('❌ Gemini tutor response error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate tutor response',
      error: error.message,
      fallback: true
    });
  }
});

// Generate practice questions using Gemini
router.post('/gemini/practice-questions', async (req, res) => {
  try {
    const { topic, gradeLevel } = req.body;
    const userId = req.user._id;

    if (!topic) {
      return res.status(400).json({
        success: false,
        message: 'Topic is required'
      });
    }

    if (!aiService.isGeminiAvailable) {
      return res.status(503).json({
        success: false,
        message: 'Gemini service is not available',
        fallback: true
      });
    }

    console.log(`❓ Generating practice questions for: ${topic}`);

    // Use the quiz generation from aiService
    const lessonContent = { title: topic, description: `Practice questions for ${topic}` };
    const result = await aiService.generateQuizQuestions(
      lessonContent,
      'medium',
      5
    );

    if (result && result.questions) {
      res.json({
        success: true,
        questions: result.questions,
        aiModel: 'gemini-1.5-flash',
        topic,
        gradeLevel
      });
    } else {
      throw new Error('Failed to generate practice questions');
    }

  } catch (error) {
    console.error('❌ Gemini questions generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate practice questions',
      error: error.message,
      fallback: true
    });
  }
});

// Get AI service status
router.get('/gemini/status', async (req, res) => {
  try {
    const isAvailable = aiService.isGeminiAvailable;
    
    res.json({
      success: true,
      geminiAvailable: isAvailable,
      message: isAvailable ? 
        'Gemini 1.5 Flash is ready!' : 
        'Gemini service not available. Using fallback content.',
      timestamp: new Date()
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to check AI status',
      error: error.message
    });
  }
});

module.exports = router;
