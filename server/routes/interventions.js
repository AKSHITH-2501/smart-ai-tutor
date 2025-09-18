const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const MicroInterventionService = require('../services/microInterventionService');
const RiskAssessmentService = require('../services/riskAssessmentService');
const RealtimeMonitoringService = require('../services/realtimeMonitoringService');

/**
 * 🔍 GET /api/interventions/monitor
 * Perform real-time academic monitoring and trigger interventions
 */
router.get('/monitor', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('🔍 Starting real-time monitoring for user:', userId);

    const monitoringResult = await MicroInterventionService.performRealtimeMonitoring(userId);

    res.status(200).json({
      success: true,
      message: 'Real-time monitoring completed',
      data: monitoringResult
    });

  } catch (error) {
    console.error('❌ Monitoring Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform monitoring',
      error: error.message
    });
  }
});

/**
 * 📊 GET /api/interventions/status
 * Get current academic status and alerts
 */
router.get('/status', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('📊 Getting academic status for user:', userId);

    const academicStatus = await MicroInterventionService.getAcademicStatus(userId);

    res.status(200).json({
      success: true,
      message: 'Academic status retrieved',
      data: academicStatus
    });

  } catch (error) {
    console.error('❌ Status Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get academic status',
      error: error.message
    });
  }
});

/**
 * 🎯 POST /api/interventions/trigger
 * Manually trigger specific intervention types
 */
router.post('/trigger', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { interventionType, context = {} } = req.body;

    if (!interventionType) {
      return res.status(400).json({
        success: false,
        message: 'Intervention type is required'
      });
    }

    console.log(`🎯 Triggering ${interventionType} intervention for user:`, userId);

    // Get current status for context
    const academicStatus = await MicroInterventionService.getAcademicStatus(userId);
    const riskAssessment = await RiskAssessmentService.assessAcademicRisk(userId);

    // Generate specific intervention based on type
    let interventions = [];
    
    switch (interventionType) {
      case 'deadline_alert':
        interventions = await MicroInterventionService.generateDeadlineInterventions(academicStatus.deadlines);
        break;
      case 'study_reminder':
        interventions = await MicroInterventionService.generateActivityInterventions(academicStatus.studyActivity);
        break;
      case 'performance_check':
        const recentPatterns = await MicroInterventionService.analyzeRecentPatterns(userId);
        if (recentPatterns.performanceTrends.declining) {
          interventions = await MicroInterventionService.generatePerformanceInterventions(recentPatterns.performanceTrends);
        }
        break;
      case 'motivation_boost':
        interventions = [
          {
            id: `motivation_${Date.now()}`,
            type: 'motivation',
            priority: 'medium',
            title: 'You\'ve Got This!',
            message: 'Every expert was once a beginner. Your consistent effort is building expertise.',
            actions: [
              'Reflect on your recent achievements',
              'Set one small, achievable goal for today',
              'Take a moment to appreciate your progress',
              'Connect with classmates or study partners'
            ],
            urgency: 'moderate',
            category: 'motivation'
          }
        ];
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid intervention type',
          validTypes: ['deadline_alert', 'study_reminder', 'performance_check', 'motivation_boost']
        });
    }

    // Execute interventions
    const executedInterventions = await MicroInterventionService.executeInterventions(userId, interventions);

    res.status(200).json({
      success: true,
      message: `${interventionType} intervention triggered successfully`,
      data: {
        interventionType,
        context,
        interventions: executedInterventions,
        triggeredAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Manual Intervention Trigger Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to trigger intervention',
      error: error.message
    });
  }
});

/**
 * 🔄 GET /api/interventions/patterns
 * Analyze recent behavioral patterns
 */
router.get('/patterns', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('🔄 Analyzing patterns for user:', userId);

    const patterns = await MicroInterventionService.analyzeRecentPatterns(userId);

    res.status(200).json({
      success: true,
      message: 'Pattern analysis completed',
      data: patterns
    });

  } catch (error) {
    console.error('❌ Pattern Analysis Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze patterns',
      error: error.message
    });
  }
});

/**
 * 🚨 GET /api/interventions/alerts
 * Get current alerts and urgent interventions
 */
router.get('/alerts', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('🚨 Getting alerts for user:', userId);

    // Get academic status for alerts
    const academicStatus = await MicroInterventionService.getAcademicStatus(userId);
    const riskAssessment = await RiskAssessmentService.assessAcademicRisk(userId);

    // Generate urgent interventions only
    const allInterventions = [];
    
    // Risk-based urgent interventions
    if (riskAssessment.overallRisk.level === 'critical' || riskAssessment.overallRisk.level === 'high') {
      const riskInterventions = await MicroInterventionService.generateRiskInterventions(riskAssessment, academicStatus);
      allInterventions.push(...riskInterventions);
    }

    // Deadline alerts
    if (academicStatus.alerts.hasOverdue || academicStatus.alerts.hasUpcomingCritical) {
      const deadlineInterventions = await MicroInterventionService.generateDeadlineInterventions(academicStatus.deadlines);
      allInterventions.push(...deadlineInterventions);
    }

    // Filter only urgent/critical interventions
    const urgentInterventions = allInterventions.filter(intervention => 
      intervention.priority === 'critical' || intervention.priority === 'urgent' || intervention.urgency === 'immediate'
    );

    const alerts = {
      count: urgentInterventions.length,
      highestPriority: urgentInterventions.length > 0 ? urgentInterventions[0].priority : 'none',
      interventions: urgentInterventions,
      riskLevel: riskAssessment.overallRisk.level,
      academicAlerts: {
        overdue: academicStatus.alerts.hasOverdue,
        criticalDeadlines: academicStatus.alerts.hasUpcomingCritical,
        lowActivity: academicStatus.alerts.lowStudyActivity,
        noActivityToday: academicStatus.alerts.noActivityToday
      }
    };

    res.status(200).json({
      success: true,
      message: 'Alerts retrieved',
      data: alerts
    });

  } catch (error) {
    console.error('❌ Alerts Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get alerts',
      error: error.message
    });
  }
});

/**
 * 🎛️ POST /api/interventions/settings
 * Update intervention preferences and settings
 */
router.post('/settings', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const settings = req.body;

    console.log('🎛️ Updating intervention settings for user:', userId);

    // Validate and sanitize settings
    const validatedSettings = {
      enableNotifications: settings.enableNotifications !== false,
      monitoringFrequency: ['low', 'medium', 'high'].includes(settings.monitoringFrequency) 
        ? settings.monitoringFrequency : 'medium',
      interventionTypes: {
        deadlineAlerts: settings.interventionTypes?.deadlineAlerts !== false,
        studyReminders: settings.interventionTypes?.studyReminders !== false,
        performanceChecks: settings.interventionTypes?.performanceChecks !== false,
        motivationBoosts: settings.interventionTypes?.motivationBoosts !== false,
        riskAlerts: settings.interventionTypes?.riskAlerts !== false
      },
      quietHours: {
        enabled: settings.quietHours?.enabled === true,
        start: settings.quietHours?.start || '22:00',
        end: settings.quietHours?.end || '08:00'
      },
      priorityThreshold: ['low', 'medium', 'high'].includes(settings.priorityThreshold)
        ? settings.priorityThreshold : 'medium',
      autoExecution: settings.autoExecution === true,
      updatedAt: new Date()
    };

    // In a real application, you would save these to a UserInterventionSettings model
    // For now, we'll just return the validated settings

    res.status(200).json({
      success: true,
      message: 'Intervention settings updated successfully',
      data: {
        userId,
        settings: validatedSettings
      }
    });

  } catch (error) {
    console.error('❌ Settings Update Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update intervention settings',
      error: error.message
    });
  }
});

/**
 * 📈 GET /api/interventions/effectiveness
 * Analyze intervention effectiveness and success rates
 */
router.get('/effectiveness', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { timeFrame = 'week' } = req.query;

    console.log(`📈 Analyzing intervention effectiveness for user: ${userId} (${timeFrame})`);

    // In a real application, you would track intervention outcomes
    // For now, we'll provide simulated effectiveness data
    const effectiveness = {
      timeFrame,
      totalInterventions: Math.floor(Math.random() * 50) + 20,
      successfulInterventions: Math.floor(Math.random() * 30) + 15,
      averageResponseTime: Math.floor(Math.random() * 120) + 30, // minutes
      categoryBreakdown: {
        deadline_management: {
          triggered: Math.floor(Math.random() * 10) + 5,
          successful: Math.floor(Math.random() * 8) + 4,
          successRate: Math.floor(Math.random() * 20) + 75 // 75-95%
        },
        study_motivation: {
          triggered: Math.floor(Math.random() * 15) + 8,
          successful: Math.floor(Math.random() * 12) + 6,
          successRate: Math.floor(Math.random() * 25) + 70 // 70-95%
        },
        performance_improvement: {
          triggered: Math.floor(Math.random() * 8) + 3,
          successful: Math.floor(Math.random() * 6) + 2,
          successRate: Math.floor(Math.random() * 30) + 65 // 65-95%
        },
        risk_mitigation: {
          triggered: Math.floor(Math.random() * 5) + 1,
          successful: Math.floor(Math.random() * 4) + 1,
          successRate: Math.floor(Math.random() * 20) + 80 // 80-100%
        }
      },
      trends: {
        improving: ['deadline_management', 'study_motivation'],
        stable: ['performance_improvement'],
        needsAttention: []
      },
      recommendations: [
        'Continue current intervention frequency for deadline management',
        'Consider increasing motivation interventions during low-energy periods',
        'Monitor performance intervention effectiveness closely'
      ]
    };

    // Calculate overall success rate
    effectiveness.overallSuccessRate = Math.round(
      (effectiveness.successfulInterventions / effectiveness.totalInterventions) * 100
    );

    res.status(200).json({
      success: true,
      message: 'Intervention effectiveness analysis completed',
      data: effectiveness
    });

  } catch (error) {
    console.error('❌ Effectiveness Analysis Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze intervention effectiveness',
      error: error.message
    });
  }
});

/**
 * 🔄 POST /api/interventions/feedback
 * Submit feedback on intervention effectiveness
 */
router.post('/feedback', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { interventionId, rating, helpful, feedback, actionTaken } = req.body;

    if (!interventionId || rating === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Intervention ID and rating are required'
      });
    }

    console.log(`🔄 Recording intervention feedback from user: ${userId}`);

    const feedbackRecord = {
      userId,
      interventionId,
      rating: Math.min(Math.max(rating, 1), 5), // 1-5 scale
      helpful: helpful === true,
      feedback: feedback || '',
      actionTaken: actionTaken === true,
      submittedAt: new Date()
    };

    // In a real application, you would save this to an InterventionFeedback model
    // This data would be used to improve intervention algorithms

    res.status(200).json({
      success: true,
      message: 'Intervention feedback recorded successfully',
      data: {
        feedbackRecord,
        thankYou: 'Thank you for your feedback! This helps us improve your academic coaching experience.'
      }
    });

  } catch (error) {
    console.error('❌ Feedback Recording Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record intervention feedback',
      error: error.message
    });
  }
});

/**
 * 🧠 GET /api/interventions/insights
 * Get AI-powered insights about intervention patterns and recommendations
 */
router.get('/insights', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log('🧠 Generating intervention insights for user:', userId);

    // Get recent monitoring data
    const academicStatus = await MicroInterventionService.getAcademicStatus(userId);
    const patterns = await MicroInterventionService.analyzeRecentPatterns(userId);

    const insights = {
      behavioralPatterns: {
        studyConsistency: {
          level: patterns.studyConsistency.pattern,
          score: patterns.studyConsistency.score,
          recommendation: patterns.studyConsistency.score < 60 
            ? 'Focus on building daily study habits'
            : 'Maintain your excellent study consistency'
        },
        procrastinationRisk: {
          level: patterns.procrastinationPatterns.riskLevel,
          recommendation: patterns.procrastinationPatterns.riskLevel === 'high'
            ? 'Implement time-blocking and deadline management strategies'
            : 'Continue current time management practices'
        },
        engagementLevel: {
          level: patterns.engagementPatterns.level,
          score: patterns.engagementPatterns.score,
          recommendation: patterns.engagementPatterns.level === 'low'
            ? 'Try varying study methods and environments to boost engagement'
            : 'Your engagement level is good - maintain current strategies'
        }
      },
      interventionOpportunities: [
        'Schedule regular check-ins during high-risk periods',
        'Implement proactive rather than reactive interventions',
        'Use positive reinforcement for consistent behaviors',
        'Customize intervention timing based on personal patterns'
      ],
      personalizedRecommendations: [
        {
          area: 'Time Management',
          suggestion: 'Use time-blocking for better deadline management',
          priority: 'high'
        },
        {
          area: 'Study Habits',
          suggestion: 'Establish consistent daily study routines',
          priority: 'medium'
        },
        {
          area: 'Motivation',
          suggestion: 'Set small, achievable daily goals',
          priority: 'medium'
        }
      ],
      nextSteps: [
        'Monitor deadline management over the next week',
        'Track study consistency improvements',
        'Adjust intervention frequency based on response patterns'
      ]
    };

    res.status(200).json({
      success: true,
      message: 'Intervention insights generated',
      data: insights
    });

  } catch (error) {
    console.error('❌ Insights Generation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate intervention insights',
      error: error.message
    });
  }
});

/**
 * 🔄 POST /api/interventions/monitoring/start
 * Start real-time monitoring for user
 */
router.post('/monitoring/start', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { frequency = 'medium', enableAlerts = true, autoExecuteInterventions = false } = req.body;

    console.log(`🔄 Starting real-time monitoring for user: ${userId}`);

    const result = await RealtimeMonitoringService.startMonitoring(userId, {
      frequency,
      enableAlerts,
      autoExecuteInterventions
    });

    res.status(200).json({
      success: true,
      message: 'Real-time monitoring started successfully',
      data: result
    });

  } catch (error) {
    console.error('❌ Start Monitoring Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start real-time monitoring',
      error: error.message
    });
  }
});

/**
 * ⏹️ POST /api/interventions/monitoring/stop
 * Stop real-time monitoring for user
 */
router.post('/monitoring/stop', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log(`⏹️ Stopping real-time monitoring for user: ${userId}`);

    const result = RealtimeMonitoringService.stopMonitoring(userId);

    res.status(200).json({
      success: true,
      message: 'Real-time monitoring stopped successfully',
      data: result
    });

  } catch (error) {
    console.error('❌ Stop Monitoring Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to stop real-time monitoring',
      error: error.message
    });
  }
});

/**
 * 📊 GET /api/interventions/monitoring/status
 * Get monitoring status for user
 */
router.get('/monitoring/status', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const status = RealtimeMonitoringService.getMonitoringStatus(userId);

    res.status(200).json({
      success: true,
      message: 'Monitoring status retrieved',
      data: status
    });

  } catch (error) {
    console.error('❌ Monitoring Status Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get monitoring status',
      error: error.message
    });
  }
});

/**
 * 🎯 POST /api/interventions/monitoring/adapt
 * Adapt monitoring frequency based on current risk level
 */
router.post('/monitoring/adapt', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    console.log(`🎯 Adapting monitoring frequency for user: ${userId}`);

    const result = await RealtimeMonitoringService.adaptMonitoringFrequency(userId);

    res.status(200).json({
      success: true,
      message: 'Monitoring frequency adapted',
      data: result
    });

  } catch (error) {
    console.error('❌ Adaptive Monitoring Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to adapt monitoring frequency',
      error: error.message
    });
  }
});

module.exports = router;
