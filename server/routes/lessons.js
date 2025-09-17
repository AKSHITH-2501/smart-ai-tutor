const express = require('express');
const Lesson = require('../models/Lesson');
const TopicLessonPlan = require('../models/TopicLessonPlan');
const UserProgress = require('../models/UserProgress');
const gamificationService = require('../services/gamificationService');
const aiService = require('../services/aiService');

const router = express.Router();

// Get all lessons with user progress
router.get('/', async (req, res) => {
  try {
    const userId = req.user._id;
    const { subject, difficulty, page = 1, limit = 20 } = req.query;

    // Build filter
    const filter = { isPublished: true };
    if (subject) filter.subject = subject;
    if (difficulty) filter.difficulty = difficulty;

    // Get lessons with pagination
    const lessons = await Lesson.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    // Get user progress for these lessons
    const lessonIds = lessons.map(l => l._id);
    const userProgress = await UserProgress.find({
      user: userId,
      lesson: { $in: lessonIds }
    }).lean();

    // Merge lessons with progress
    const lessonsWithProgress = lessons.map(lesson => {
      const progress = userProgress.find(p => p.lesson.toString() === lesson._id.toString());
      return {
        ...lesson,
        userProgress: progress || {
          status: 'not-started',
          progress: 0,
          bestScore: 0
        }
      };
    });

    // Get total count for pagination
    const total = await Lesson.countDocuments(filter);

    res.json({
      success: true,
      data: {
        lessons: lessonsWithProgress,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('❌ Get Lessons Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get lessons',
      error: error.message
    });
  }
});

// Get lesson plans
router.get('/plans', async (req, res) => {
  try {
    const userId = req.user._id;
    const { topic, difficulty, limit = 20, page = 1 } = req.query;

    // Build filter - user can see their own plans and public plans
    const filter = {
      $or: [
        { createdBy: userId },
        { isPublic: true }
      ]
    };

    if (topic) {
      filter.mainTopic = { $regex: new RegExp(topic, 'i') };
    }
    if (difficulty) {
      filter.difficulty = difficulty;
    }

    const skip = (page - 1) * limit;
    const plans = await TopicLessonPlan.find(filter)
      .populate('createdBy', 'username')
      .sort({ generatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await TopicLessonPlan.countDocuments(filter);

    res.json({
      success: true,
      data: plans,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Get Lesson Plans Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get lesson plans',
      error: error.message
    });
  }
});

// Get recent lessons
router.get('/recent', async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = parseInt(req.query.limit) || 5;

    // Get user with recent lessons
    const User = require('../models/User');
    const user = await User.findById(userId)
      .select('recentLessons')
      .populate('recentLessons.lessonPlanId', 'mainTopic difficulty totalLessons')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Format recent lessons for frontend
    const recentLessons = user.recentLessons.slice(0, limit).map(lesson => ({
      id: lesson.lessonPlanId?._id || lesson.lessonPlanId || `temp_${Date.now()}`,
      title: lesson.mainTopic,
      subject: lesson.subject || 'General',
      difficulty: lesson.difficulty || 'intermediate',
      progress: lesson.progress || 0,
      lastAccessed: lesson.lastAccessed,
      status: lesson.status || 'not-started',
      completedLessons: lesson.completedLessons || 0,
      totalLessons: lesson.totalLessons || 1
    }));

    res.json({
      success: true,
      lessons: recentLessons
    });
  } catch (error) {
    console.error('❌ Get Recent Lessons Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recent lessons',
      error: error.message
    });
  }
});

// Track learning activity (reading, quiz, practice)
router.post('/track-activity', async (req, res) => {
  try {
    const userId = req.user._id;
    const { sessionType, duration, topicId, score, questionsAnswered, correctAnswers, topicCompleted } = req.body;

    if (!sessionType) {
      return res.status(400).json({
        success: false,
        message: 'sessionType is required'
      });
    }

    const User = require('../models/User');
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Track the learning activity and get XP earned
    const result = user.trackLearningActivity({
      sessionType,
      duration: duration || 0,
      topicId,
      score: score || 0,
      questionsAnswered: questionsAnswered || 0,
      correctAnswers: correctAnswers || 0,
      topicCompleted: topicCompleted || false
    });

    await user.save();

    res.json({
      success: true,
      message: 'Activity tracked successfully',
      data: {
        xpEarned: result.xpEarned,
        totalXP: result.totalXP,
        newLevel: user.level,
        totalActiveTime: user.getTotalActiveStudyTime(),
        xpBreakdown: user.getXPBreakdown()
      }
    });
  } catch (error) {
    console.error('❌ Track Activity Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to track activity',
      error: error.message
    });
  }
});

// Get user learning stats
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user._id;
    const User = require('../models/User');
    
    const user = await User.findById(userId).select('learningActivity experience level');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const stats = {
      totalActiveTime: user.getTotalActiveStudyTime(),
      xpBreakdown: user.getXPBreakdown(),
      learningActivity: user.learningActivity || {
        topicsCompleted: 0,
        quizzesCompleted: 0,
        correctAnswers: 0,
        totalAnswers: 0,
        practiceSessionsCompleted: 0,
        activeReadingTime: 0,
        quizTime: 0,
        practiceTime: 0
      },
      accuracy: user.learningActivity?.totalAnswers > 0 
        ? Math.round((user.learningActivity.correctAnswers / user.learningActivity.totalAnswers) * 100)
        : 0,
      currentLevel: user.level,
      totalExperience: user.experience
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('❌ Get Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get learning stats',
      error: error.message
    });
  }
});

// Add or update a recent lesson
router.post('/recent', async (req, res) => {
  try {
    const userId = req.user._id;
    const { lessonPlanId, mainTopic, subject, difficulty, progress, completedLessons, totalLessons, status } = req.body;

    if (!mainTopic) {
      return res.status(400).json({
        success: false,
        message: 'mainTopic is required'
      });
    }

    const User = require('../models/User');
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Add or update recent lesson
    user.addRecentLesson({
      lessonPlanId,
      mainTopic,
      subject: subject || 'General',
      difficulty: difficulty || 'intermediate',
      progress: progress || 0,
      completedLessons: completedLessons || 0,
      totalLessons: totalLessons || 1,
      status: status || 'not-started'
    });

    await user.save();

    res.json({
      success: true,
      message: 'Recent lesson updated',
      recentLessons: user.recentLessons.slice(0, 5)
    });
  } catch (error) {
    console.error('❌ Add Recent Lesson Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add recent lesson',
      error: error.message
    });
  }
});

// Save lesson plan
// This endpoint was moved below with proper error handling

// Delete lesson plan
router.delete('/plans/:planId', async (req, res) => {
  try {
    // For now, return success but don't actually delete
    res.json({
      success: false,
      message: 'Lesson plan deletion not implemented yet'
    });
  } catch (error) {
    console.error('❌ Delete Lesson Plan Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete lesson plan',
      error: error.message
    });
  }
});

// Update lesson plan
router.put('/plans/:planId', async (req, res) => {
  try {
    // For now, return success but don't actually update
    res.json({
      success: false,
      message: 'Lesson plan update not implemented yet'
    });
  } catch (error) {
    console.error('❌ Update Lesson Plan Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lesson plan',
      error: error.message
    });
  }
});

// Record lesson activity
router.post('/:lessonId/activity', async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { activityType } = req.body;
    const userId = req.user._id;

    // Skip if lessonId is a temp ID (not a valid ObjectId)
    if (lessonId.startsWith('temp_') || lessonId.startsWith('fallback_') || !lessonId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.json({
        success: true,
        message: 'Activity recorded (temp lesson, skipping database)'
      });
    }

    // Find or create user progress
    let progress = await UserProgress.findOne({
      user: userId,
      lesson: lessonId
    });

    if (!progress) {
      progress = new UserProgress({
        user: userId,
        lesson: lessonId,
        status: 'in-progress',
        progress: 0
      });
    }

    progress.updatedAt = new Date();
    await progress.save();

    res.json({
      success: true,
      message: 'Activity recorded successfully'
    });
  } catch (error) {
    console.error('❌ Record Activity Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record activity',
      error: error.message
    });
  }
});

// Get specific lesson details
router.get('/:lessonId', async (req, res) => {
  try {
    const { lessonId } = req.params;
    const userId = req.user._id;

    const lesson = await Lesson.findById(lessonId)
      .populate('recommendedCharacters');

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Get user's progress for this lesson
    const userProgress = await UserProgress.findOne({
      user: userId,
      lesson: lessonId
    });

    // Get personalized content adaptation
    const personalizedContent = lesson.getPersonalizedContent(req.user);

    res.json({
      success: true,
      data: {
        lesson,
        userProgress,
        personalizedContent,
        recommendedCharacters: lesson.recommendedCharacters
      }
    });

  } catch (error) {
    console.error('❌ Get Lesson Details Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get lesson details',
      error: error.message
    });
  }
});

// Start a lesson
router.post('/:lessonId/start', async (req, res) => {
  try {
    const { lessonId } = req.params;
    const userId = req.user._id;

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Create or update user progress
    let userProgress = await UserProgress.findOne({
      user: userId,
      lesson: lessonId
    });

    if (!userProgress) {
      userProgress = new UserProgress({
        user: userId,
        lesson: lessonId,
        status: 'in-progress',
        startedAt: new Date()
      });
    } else {
      userProgress.status = 'in-progress';
      userProgress.attempts += 1;
    }

    userProgress.lastAccessedAt = new Date();
    await userProgress.save();

    // Update lesson analytics
    lesson.analytics.totalAttempts += 1;
    await lesson.save();

    // Award points for starting lesson
    const pointResult = await gamificationService.awardPoints(userId, 'lessonStart');

    res.json({
      success: true,
      message: 'Lesson started successfully',
      data: {
        userProgress,
        pointsAwarded: pointResult.pointsAwarded,
        startedAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Start Lesson Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start lesson',
      error: error.message
    });
  }
});

// Update lesson progress
router.post('/:lessonId/progress', async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { progress, sectionId, timeSpent = 0, score } = req.body;
    const userId = req.user._id;

    let userProgress = await UserProgress.findOne({
      user: userId,
      lesson: lessonId
    });

    if (!userProgress) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not started yet'
      });
    }

    // Update progress
    userProgress.updateProgress(progress, score);
    userProgress.timeSpent += timeSpent;

    // Update section progress if provided
    if (sectionId) {
      const sectionProgress = userProgress.sectionProgress.find(s => s.sectionId === sectionId);
      if (sectionProgress) {
        sectionProgress.completed = progress >= 100;
        sectionProgress.timeSpent += timeSpent;
      } else {
        userProgress.sectionProgress.push({
          sectionId,
          completed: progress >= 100,
          score: score || 0,
          timeSpent,
          attempts: 1
        });
      }
    }

    await userProgress.save();

    // Award points if lesson completed
    let gamificationResult = null;
    if (userProgress.status === 'completed' || userProgress.status === 'mastered') {
      gamificationResult = await gamificationService.awardPoints(
        userId, 
        'lessonComplete', 
        { 
          score: userProgress.bestScore,
          timeSpent: userProgress.timeSpent,
          subject: (await Lesson.findById(lessonId)).subject
        }
      );

      // Check for badges
      const newBadges = await gamificationService.checkAndAwardBadges(
        userId, 
        'lesson_complete',
        { subject: (await Lesson.findById(lessonId)).subject }
      );

      gamificationResult.newBadges = newBadges;
    }

    res.json({
      success: true,
      message: 'Progress updated successfully',
      data: {
        userProgress,
        gamification: gamificationResult
      }
    });

  } catch (error) {
    console.error('❌ Update Progress Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update progress',
      error: error.message
    });
  }
});

// Submit quiz answers
router.post('/:lessonId/quiz', async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { answers, timeSpent = 0 } = req.body;
    const userId = req.user._id;

    const lesson = await Lesson.findById(lessonId);
    const userProgress = await UserProgress.findOne({
      user: userId,
      lesson: lessonId
    });

    if (!lesson || !userProgress) {
      return res.status(404).json({
        success: false,
        message: 'Lesson or progress not found'
      });
    }

    // Grade quiz
    const gradeResult = this.gradeQuiz(lesson.quiz.questions, answers);
    
    // Update user progress
    const attemptNumber = userProgress.quizAttempts.length + 1;
    userProgress.quizAttempts.push({
      attemptNumber,
      score: gradeResult.score,
      answers: gradeResult.detailedResults,
      completedAt: new Date(),
      timeSpent
    });

    userProgress.updateProgress(gradeResult.score, gradeResult.score);
    await userProgress.save();

    // Award points based on performance
    const action = gradeResult.score === 100 ? 'quizPerfect' : 
                   gradeResult.score >= 80 ? 'quizGood' : 'quizPass';
    
    const pointResult = await gamificationService.awardPoints(
      userId, 
      action, 
      { 
        score: gradeResult.score,
        timeSpent,
        attemptNumber
      }
    );

    // Check for badges
    const newBadges = await gamificationService.checkAndAwardBadges(
      userId,
      'quiz_complete',
      { 
        score: gradeResult.score, 
        timeSpent,
        subject: lesson.subject
      }
    );

    res.json({
      success: true,
      message: 'Quiz submitted successfully',
      data: {
        gradeResult,
        pointsAwarded: pointResult.pointsAwarded,
        newBadges,
        leveledUp: pointResult.leveledUp,
        userProgress
      }
    });

  } catch (error) {
    console.error('❌ Submit Quiz Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit quiz',
      error: error.message
    });
  }
});

// Get user's learning analytics
router.get('/analytics/my-progress', async (req, res) => {
  try {
    const userId = req.user._id;
    
    const userProgress = await UserProgress.find({ user: userId })
      .populate('lesson', 'title subject difficulty')
      .sort({ lastAccessedAt: -1 });

    const analytics = {
      totalLessons: userProgress.length,
      completedLessons: userProgress.filter(p => p.status === 'completed' || p.status === 'mastered').length,
      totalStudyTime: userProgress.reduce((sum, p) => sum + (p.timeSpent || 0), 0),
      averageAccuracy: userProgress.reduce((sum, p) => sum + (p.accuracy || 0), 0) / userProgress.length || 0,
      subjectBreakdown: this.getSubjectBreakdown(userProgress),
      weeklyProgress: this.getWeeklyProgress(userProgress),
      strengths: this.identifyStrengths(userProgress),
      improvements: this.identifyImprovements(userProgress)
    };

    res.json({
      success: true,
      data: analytics
    });

  } catch (error) {
    console.error('❌ Get Analytics Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get analytics',
      error: error.message
    });
  }
});

// Helper methods
function gradeQuiz(questions, userAnswers) {
  let correctAnswers = 0;
  const detailedResults = [];

  questions.forEach((question, index) => {
    const userAnswer = userAnswers[index];
    const isCorrect = userAnswer === question.correctAnswer;
    
    if (isCorrect) correctAnswers++;
    
    detailedResults.push({
      questionId: question._id || index.toString(),
      userAnswer,
      correctAnswer: question.correctAnswer,
      isCorrect,
      explanation: question.explanation
    });
  });

  const score = Math.round((correctAnswers / questions.length) * 100);
  
  return {
    score,
    correctAnswers,
    totalQuestions: questions.length,
    detailedResults,
    passed: score >= 60
  };
}

function getSubjectBreakdown(userProgress) {
  const subjects = {};
  
  userProgress.forEach(progress => {
    if (progress.lesson && progress.lesson.subject) {
      const subject = progress.lesson.subject;
      if (!subjects[subject]) {
        subjects[subject] = {
          total: 0,
          completed: 0,
          averageScore: 0,
          totalTime: 0
        };
      }
      
      subjects[subject].total += 1;
      if (progress.status === 'completed' || progress.status === 'mastered') {
        subjects[subject].completed += 1;
      }
      subjects[subject].averageScore += progress.bestScore || 0;
      subjects[subject].totalTime += progress.timeSpent || 0;
    }
  });

  // Calculate averages
  Object.keys(subjects).forEach(subject => {
    subjects[subject].averageScore = subjects[subject].averageScore / subjects[subject].total;
    subjects[subject].completionRate = (subjects[subject].completed / subjects[subject].total) * 100;
  });

  return subjects;
}

function getWeeklyProgress(userProgress) {
  const weeklyData = {};
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  userProgress.forEach(progress => {
    if (progress.lastAccessedAt >= oneWeekAgo) {
      const date = progress.lastAccessedAt.toDateString();
      if (!weeklyData[date]) {
        weeklyData[date] = {
          lessons: 0,
          timeSpent: 0,
          points: 0
        };
      }
      
      weeklyData[date].lessons += 1;
      weeklyData[date].timeSpent += progress.timeSpent || 0;
      weeklyData[date].points += progress.pointsEarned || 0;
    }
  });

  return weeklyData;
}

function identifyStrengths(userProgress) {
  const subjectPerformance = {};
  
  userProgress.forEach(progress => {
    if (progress.lesson && progress.lesson.subject && progress.bestScore > 0) {
      const subject = progress.lesson.subject;
      if (!subjectPerformance[subject]) {
        subjectPerformance[subject] = [];
      }
      subjectPerformance[subject].push(progress.bestScore);
    }
  });

  return Object.keys(subjectPerformance)
    .filter(subject => {
      const avg = subjectPerformance[subject].reduce((a, b) => a + b, 0) / subjectPerformance[subject].length;
      return avg >= 80;
    })
    .map(subject => ({
      subject,
      averageScore: Math.round(subjectPerformance[subject].reduce((a, b) => a + b, 0) / subjectPerformance[subject].length)
    }));
}

function identifyImprovements(userProgress) {
  const subjectPerformance = {};
  
  userProgress.forEach(progress => {
    if (progress.lesson && progress.lesson.subject && progress.bestScore > 0) {
      const subject = progress.lesson.subject;
      if (!subjectPerformance[subject]) {
        subjectPerformance[subject] = [];
      }
      subjectPerformance[subject].push(progress.bestScore);
    }
  });

  return Object.keys(subjectPerformance)
    .filter(subject => {
      const avg = subjectPerformance[subject].reduce((a, b) => a + b, 0) / subjectPerformance[subject].length;
      return avg < 70;
    })
    .map(subject => ({
      subject,
      averageScore: Math.round(subjectPerformance[subject].reduce((a, b) => a + b, 0) / subjectPerformance[subject].length),
      needsImprovement: true
    }));
}

// Lesson Plan Management Routes

// Get all lesson plans for user
router.get('/plans', async (req, res) => {
  try {
    const userId = req.user._id;
    const { subject, page = 1, limit = 20 } = req.query;

    // Build filter
    const filter = { createdBy: userId };
    if (subject) filter.subject = subject;

    // Get lesson plans with pagination
    const plans = await TopicLessonPlan.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    // Get total count for pagination
    const total = await TopicLessonPlan.countDocuments(filter);

    res.json({
      success: true,
      plans,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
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

// Save/create lesson plan
router.post('/plans', async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Clean the data and remove any invalid _id
    const { _id, ...cleanData } = req.body;
    
    const planData = {
      ...cleanData,
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      // Ensure required fields are present
      mainTopic: cleanData.mainTopic || cleanData.topic || 'Untitled Topic',
      subject: cleanData.subject || 'General',
      gradeLevel: cleanData.gradeLevel || 'Not Specified'
    };

    const newPlan = new TopicLessonPlan(planData);
    const savedPlan = await newPlan.save();

    // Award XP for creating lesson plan
    await gamificationService.awardPoints(userId, 'lessonComplete', { source: 'lesson_plan_created' });

    res.status(201).json({
      success: true,
      message: 'Lesson plan saved successfully',
      plan: savedPlan
    });
  } catch (error) {
    console.error('Error saving lesson plan:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save lesson plan',
      error: error.message
    });
  }
});

// Update lesson plan
router.put('/plans/:planId', async (req, res) => {
  try {
    const userId = req.user._id;
    const { planId } = req.params;

    const plan = await TopicLessonPlan.findOne({
      _id: planId,
      createdBy: userId
    });

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Lesson plan not found or not authorized'
      });
    }

    // Update plan
    const updatedPlan = await TopicLessonPlan.findByIdAndUpdate(
      planId,
      { ...req.body, updatedAt: new Date() },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Lesson plan updated successfully',
      plan: updatedPlan
    });
  } catch (error) {
    console.error('Error updating lesson plan:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lesson plan',
      error: error.message
    });
  }
});

// Delete lesson plan
router.delete('/plans/:planId', async (req, res) => {
  try {
    const userId = req.user._id;
    const { planId } = req.params;

    const plan = await TopicLessonPlan.findOne({
      _id: planId,
      createdBy: userId
    });

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Lesson plan not found or not authorized'
      });
    }

    await TopicLessonPlan.findByIdAndDelete(planId);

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

// Get single lesson plan
router.get('/plans/:planId', async (req, res) => {
  try {
    const userId = req.user._id;
    const { planId } = req.params;

    const plan = await TopicLessonPlan.findOne({
      _id: planId,
      createdBy: userId
    });

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Lesson plan not found or not authorized'
      });
    }

    res.json({
      success: true,
      plan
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

module.exports = router;
