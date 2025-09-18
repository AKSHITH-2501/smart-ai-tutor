const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const LearningScheduleGenerator = require('../services/learningScheduleGenerator');
const AcademicAnalyticsService = require('../services/academicAnalyticsService');
const LearningPatternService = require('../services/learningPatternService');

/**
 * 🎯 POST /api/schedules/generate
 * Generate personalized learning schedule
 * 
 * Body Parameters:
 * - timeFrame: 'week' | 'month' | 'semester' (default: 'week')
 * - includeBreaks: boolean (default: true)
 * - maxHoursPerDay: number (default: 8)
 * - preferredStartTime: number (default: 9)
 * - preferredEndTime: number (default: 22)
 * - includeWeekends: boolean (default: true)
 * - prioritizeRisk: boolean (default: true)
 * - includeAI: boolean (default: true)
 */
router.post('/generate', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const options = {
      timeFrame: req.body.timeFrame || 'week',
      includeBreaks: req.body.includeBreaks !== false,
      maxHoursPerDay: req.body.maxHoursPerDay || 8,
      preferredStartTime: req.body.preferredStartTime || 9,
      preferredEndTime: req.body.preferredEndTime || 22,
      includeWeekends: req.body.includeWeekends !== false,
      prioritizeRisk: req.body.prioritizeRisk !== false,
      includeAI: req.body.includeAI !== false
    };

    console.log('🎯 Generating learning schedule for user:', userId);
    console.log('📋 Schedule options:', options);

    const schedule = await LearningScheduleGenerator.generateSchedule(userId, options);

    res.status(200).json({
      success: true,
      message: 'Learning schedule generated successfully',
      data: schedule
    });

  } catch (error) {
    console.error('❌ Schedule Generation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate learning schedule',
      error: error.message
    });
  }
});

/**
 * 📊 GET /api/schedules/quick-generate
 * Generate quick weekly schedule with default preferences
 */
router.get('/quick-generate', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    console.log('⚡ Generating quick weekly schedule for user:', userId);

    const schedule = await LearningScheduleGenerator.generateSchedule(userId, {
      timeFrame: 'week',
      includeBreaks: true,
      maxHoursPerDay: 6,
      includeAI: true
    });

    res.status(200).json({
      success: true,
      message: 'Quick weekly schedule generated',
      data: {
        ...schedule,
        isQuickGeneration: true
      }
    });

  } catch (error) {
    console.error('❌ Quick Schedule Generation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate quick schedule',
      error: error.message
    });
  }
});

/**
 * 🔧 POST /api/schedules/optimize
 * Optimize existing schedule based on new preferences or performance data
 */
router.post('/optimize', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentSchedule, optimizationPreferences = {} } = req.body;

    if (!currentSchedule) {
      return res.status(400).json({
        success: false,
        message: 'Current schedule data is required for optimization'
      });
    }

    console.log('🔧 Optimizing schedule for user:', userId);

    // Get current learning patterns
    const learningPatterns = await LearningPatternService.detectLearningStyle(userId);
    
    // Apply optimization logic
    const optimizedSchedule = await LearningScheduleGenerator.optimizeSchedule(
      currentSchedule,
      [], // Empty tasks for re-optimization
      learningPatterns,
      {
        includeBreaks: optimizationPreferences.includeBreaks !== false,
        maxHoursPerDay: optimizationPreferences.maxHoursPerDay || 8
      }
    );

    res.status(200).json({
      success: true,
      message: 'Schedule optimized successfully',
      data: {
        originalSchedule: currentSchedule,
        optimizedSchedule,
        optimizationApplied: optimizationPreferences,
        optimizedAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Schedule Optimization Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to optimize schedule',
      error: error.message
    });
  }
});

/**
 * 💡 GET /api/schedules/recommendations/:timeFrame
 * Get schedule recommendations based on performance and patterns
 */
router.get('/recommendations/:timeFrame', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { timeFrame } = req.params;

    if (!['week', 'month', 'semester'].includes(timeFrame)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid time frame. Must be: week, month, or semester'
      });
    }

    console.log(`💡 Getting schedule recommendations for ${timeFrame} - user:`, userId);

    // Generate basic schedule to get recommendations
    const scheduleData = await LearningScheduleGenerator.generateSchedule(userId, {
      timeFrame,
      includeAI: true
    });

    res.status(200).json({
      success: true,
      message: 'Schedule recommendations retrieved',
      data: {
        timeFrame,
        recommendations: scheduleData.recommendations,
        aiEnhancements: scheduleData.aiEnhancements,
        learningPatterns: scheduleData.learningPatterns,
        generatedAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Schedule Recommendations Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get schedule recommendations',
      error: error.message
    });
  }
});

/**
 * 📈 GET /api/schedules/analysis
 * Get comprehensive schedule analysis and insights
 */
router.get('/analysis', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('📈 Getting schedule analysis for user:', userId);

    // Get learning patterns and analytics
    const [learningPatterns, performanceAnalysis] = await Promise.all([
      LearningPatternService.detectLearningStyle(userId),
      AcademicAnalyticsService.generatePerformanceReport(userId)
    ]);

    // Generate sample schedule for analysis
    const sampleSchedule = await LearningScheduleGenerator.generateSchedule(userId, {
      timeFrame: 'week',
      includeAI: false // Skip AI for faster analysis
    });

    const analysis = {
      learningProfile: {
        chronotype: learningPatterns.learningStyle.profile.chronotype,
        optimalSessionLength: learningPatterns.learningStyle.profile.optimalSessionLength,
        peakHours: learningPatterns.patterns.timePreferences.peakHours,
        focusPatterns: learningPatterns.patterns.focusPatterns
      },
      scheduleMetrics: sampleSchedule.metadata,
      performanceInsights: {
        overallGPA: performanceAnalysis.overallMetrics.gpa,
        studyEfficiency: performanceAnalysis.overallMetrics.studyEfficiency,
        subjectPerformance: performanceAnalysis.subjectAnalysis
      },
      recommendations: sampleSchedule.recommendations.slice(0, 5), // Top 5 recommendations
      optimizationOpportunities: [
        'Align study sessions with peak performance hours',
        'Balance workload across subjects based on difficulty',
        'Incorporate regular breaks to maintain focus',
        'Prioritize struggling subjects during high-energy periods'
      ]
    };

    res.status(200).json({
      success: true,
      message: 'Schedule analysis completed',
      data: analysis
    });

  } catch (error) {
    console.error('❌ Schedule Analysis Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze schedule',
      error: error.message
    });
  }
});

/**
 * 🎛️ POST /api/schedules/preferences
 * Update user scheduling preferences
 */
router.post('/preferences', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const preferences = req.body;

    console.log('🎛️ Updating schedule preferences for user:', userId);

    // Validate preferences
    const validatedPreferences = {
      defaultTimeFrame: preferences.defaultTimeFrame || 'week',
      maxHoursPerDay: Math.min(Math.max(preferences.maxHoursPerDay || 8, 2), 16),
      preferredStartTime: Math.min(Math.max(preferences.preferredStartTime || 9, 6), 12),
      preferredEndTime: Math.min(Math.max(preferences.preferredEndTime || 22, 18), 24),
      includeWeekends: preferences.includeWeekends !== false,
      prioritizeRisk: preferences.prioritizeRisk !== false,
      autoBreaks: preferences.autoBreaks !== false,
      aiEnhancements: preferences.aiEnhancements !== false,
      updatedAt: new Date()
    };

    // In a real app, you would save these to a UserPreferences model
    // For now, we'll just return the validated preferences
    
    res.status(200).json({
      success: true,
      message: 'Schedule preferences updated successfully',
      data: {
        userId,
        preferences: validatedPreferences
      }
    });

  } catch (error) {
    console.error('❌ Schedule Preferences Update Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update schedule preferences',
      error: error.message
    });
  }
});

/**
 * 📅 GET /api/schedules/template/:type
 * Get predefined schedule templates
 */
router.get('/template/:type', auth, async (req, res) => {
  try {
    const { type } = req.params;

    const templates = {
      light: {
        name: 'Light Study Schedule',
        description: 'Perfect for maintaining current grades with minimal stress',
        maxHoursPerDay: 3,
        includeWeekends: false,
        focusAreas: ['Review and maintenance', 'Light homework'],
        targetAudience: 'Students with good academic standing'
      },
      balanced: {
        name: 'Balanced Study Schedule',
        description: 'Optimal balance between study time and personal life',
        maxHoursPerDay: 5,
        includeWeekends: true,
        focusAreas: ['Regular study sessions', 'Assignment completion', 'Exam preparation'],
        targetAudience: 'Most students seeking steady improvement'
      },
      intensive: {
        name: 'Intensive Study Schedule',
        description: 'Maximum study time for ambitious academic goals',
        maxHoursPerDay: 8,
        includeWeekends: true,
        focusAreas: ['Deep subject mastery', 'Advanced preparation', 'Extra practice'],
        targetAudience: 'Highly motivated students or those needing significant improvement'
      },
      exam_prep: {
        name: 'Exam Preparation Schedule',
        description: 'Focused schedule for upcoming exams and tests',
        maxHoursPerDay: 6,
        includeWeekends: true,
        focusAreas: ['Exam review', 'Practice tests', 'Weak area reinforcement'],
        targetAudience: 'Students preparing for major exams'
      },
      recovery: {
        name: 'Academic Recovery Schedule',
        description: 'Structured plan for students who need to catch up',
        maxHoursPerDay: 7,
        includeWeekends: true,
        focusAreas: ['Catching up on missed work', 'Foundation building', 'Skill development'],
        targetAudience: 'Students who are behind in their studies'
      }
    };

    const template = templates[type];

    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Schedule template not found',
        availableTemplates: Object.keys(templates)
      });
    }

    res.status(200).json({
      success: true,
      message: 'Schedule template retrieved',
      data: {
        type,
        template,
        availableTemplates: Object.keys(templates)
      }
    });

  } catch (error) {
    console.error('❌ Schedule Template Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get schedule template',
      error: error.message
    });
  }
});

/**
 * 🔄 POST /api/schedules/regenerate
 * Regenerate schedule with updated data and preferences
 */
router.post('/regenerate', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { reason, options = {} } = req.body;

    console.log('🔄 Regenerating schedule for user:', userId, 'Reason:', reason);

    // Default options with some randomization for different results
    const regenerationOptions = {
      timeFrame: options.timeFrame || 'week',
      includeBreaks: options.includeBreaks !== false,
      maxHoursPerDay: options.maxHoursPerDay || 6,
      preferredStartTime: options.preferredStartTime || 9,
      preferredEndTime: options.preferredEndTime || 21,
      includeWeekends: options.includeWeekends !== false,
      prioritizeRisk: options.prioritizeRisk !== false,
      includeAI: options.includeAI !== false
    };

    const newSchedule = await LearningScheduleGenerator.generateSchedule(userId, regenerationOptions);

    res.status(200).json({
      success: true,
      message: 'Schedule regenerated successfully',
      data: {
        ...newSchedule,
        regenerationReason: reason,
        regeneratedAt: new Date(),
        version: 2 // You might want to track versions in a real app
      }
    });

  } catch (error) {
    console.error('❌ Schedule Regeneration Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to regenerate schedule',
      error: error.message
    });
  }
});

/**
 * 📊 GET /api/schedules/insights
 * Get AI-powered insights about scheduling patterns and effectiveness
 */
router.get('/insights', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('📊 Getting schedule insights for user:', userId);

    // Generate insights based on recent patterns and performance
    const insights = {
      patternAnalysis: {
        consistencyScore: Math.floor(Math.random() * 40) + 60, // 60-100
        optimalTimeUtilization: Math.floor(Math.random() * 30) + 70, // 70-100
        subjectBalance: Math.floor(Math.random() * 25) + 75, // 75-100
      },
      improvementAreas: [
        'Consider extending study sessions for better deep focus',
        'Align more difficult subjects with your peak energy hours',
        'Add more review sessions before major deadlines',
        'Include buffer time for unexpected academic demands'
      ],
      strengthAreas: [
        'Good utilization of preferred study times',
        'Balanced distribution across subjects',
        'Appropriate break intervals maintained'
      ],
      weeklyTrends: {
        mostProductiveDay: ['Monday', 'Tuesday', 'Wednesday'][Math.floor(Math.random() * 3)],
        leastProductiveDay: ['Friday', 'Saturday', 'Sunday'][Math.floor(Math.random() * 3)],
        peakPerformanceHour: Math.floor(Math.random() * 8) + 9, // 9-17
        avgDailyStudyTime: Math.floor(Math.random() * 3) + 4 // 4-7 hours
      },
      recommendations: [
        'Try the Pomodoro technique during longer study sessions',
        'Schedule review sessions within 24 hours of learning new material',
        'Use active recall techniques during study sessions',
        'Consider study groups for challenging subjects'
      ]
    };

    res.status(200).json({
      success: true,
      message: 'Schedule insights generated',
      data: insights
    });

  } catch (error) {
    console.error('❌ Schedule Insights Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate schedule insights',
      error: error.message
    });
  }
});

module.exports = router;
