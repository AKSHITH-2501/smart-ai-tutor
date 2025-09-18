const { GoogleGenerativeAI } = require('@google/generative-ai');
const Assignment = require('../models/Assignment');
const Subject = require('../models/Subject');
const StudySession = require('../models/StudySession');
const PerformanceMetrics = require('../models/PerformanceMetrics');
const RiskAssessmentService = require('./riskAssessmentService');
const LearningPatternService = require('./learningPatternService');
const AcademicAnalyticsService = require('./academicAnalyticsService');

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);

class MicroInterventionService {

  /**
   * 🎯 Real-Time Academic Monitoring
   * Continuously monitors academic performance and triggers interventions
   */
  async performRealtimeMonitoring(userId) {
    try {
      console.log('🔍 Starting real-time monitoring for user:', userId);

      // Get comprehensive academic status
      const academicStatus = await this.getAcademicStatus(userId);
      
      // Assess current risks
      const riskAssessment = await RiskAssessmentService.assessAcademicRisk(userId);
      
      // Analyze recent patterns
      const recentPatterns = await this.analyzeRecentPatterns(userId);
      
      // Generate interventions based on findings
      const interventions = await this.generateInterventions(
        academicStatus, 
        riskAssessment, 
        recentPatterns
      );
      
      // Execute appropriate interventions
      const executedInterventions = await this.executeInterventions(userId, interventions);
      
      return {
        userId,
        monitoringTimestamp: new Date(),
        academicStatus,
        riskLevel: riskAssessment.overallRisk.level,
        interventionsTriggered: executedInterventions.length,
        interventions: executedInterventions,
        nextMonitoringIn: this.calculateNextMonitoringInterval(riskAssessment.overallRisk.level),
        patterns: recentPatterns
      };

    } catch (error) {
      console.error('❌ Real-time Monitoring Error:', error);
      throw new Error('Failed to perform real-time monitoring');
    }
  }

  /**
   * 📊 Get Comprehensive Academic Status
   */
  async getAcademicStatus(userId) {
    try {
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Get upcoming deadlines (next 7 days)
      const upcomingDeadlines = await Assignment.find({
        student: userId,
        dueDate: { $gte: now, $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
        status: { $ne: 'completed' }
      })
      .populate('subject', 'name code category')
      .sort({ dueDate: 1 })
      .lean();

      // Get overdue assignments
      const overdueAssignments = await Assignment.find({
        student: userId,
        dueDate: { $lt: now },
        status: { $ne: 'completed' }
      })
      .populate('subject', 'name code category')
      .lean();

      // Get recent study activity
      const recentStudySessions = await StudySession.find({
        student: userId,
        startTime: { $gte: oneWeekAgo }
      })
      .populate('subject', 'name code category')
      .sort({ startTime: -1 })
      .lean();

      // Get today's activity
      const todaysActivity = await StudySession.find({
        student: userId,
        startTime: { $gte: oneDayAgo }
      }).lean();

      // Calculate activity metrics
      const weeklyStudyHours = recentStudySessions.reduce((total, session) => 
        total + (session.duration || 0), 0) / 60; // Convert to hours

      const todaysStudyHours = todaysActivity.reduce((total, session) => 
        total + (session.duration || 0), 0) / 60;

      // Get performance trends
      const performanceMetrics = await PerformanceMetrics.find({
        student: userId
      })
      .populate('subject', 'name code category')
      .lean();

      return {
        deadlines: {
          upcoming: upcomingDeadlines,
          overdue: overdueAssignments,
          criticalCount: upcomingDeadlines.filter(a => 
            new Date(a.dueDate).getTime() - now.getTime() < 2 * 24 * 60 * 60 * 1000
          ).length
        },
        studyActivity: {
          weeklyHours: Math.round(weeklyStudyHours * 10) / 10,
          todaysHours: Math.round(todaysStudyHours * 10) / 10,
          recentSessions: recentStudySessions.slice(0, 5),
          dailyAverage: Math.round((weeklyStudyHours / 7) * 10) / 10
        },
        performance: {
          metrics: performanceMetrics,
          subjectCount: performanceMetrics.length,
          averageGPA: this.calculateAverageGPA(performanceMetrics)
        },
        alerts: {
          hasOverdue: overdueAssignments.length > 0,
          hasUpcomingCritical: upcomingDeadlines.filter(a => 
            new Date(a.dueDate).getTime() - now.getTime() < 2 * 24 * 60 * 60 * 1000
          ).length > 0,
          lowStudyActivity: weeklyStudyHours < 10,
          noActivityToday: todaysStudyHours === 0
        }
      };

    } catch (error) {
      console.error('❌ Academic Status Error:', error);
      throw new Error('Failed to get academic status');
    }
  }

  /**
   * 📈 Analyze Recent Patterns
   */
  async analyzeRecentPatterns(userId) {
    try {
      const now = new Date();
      const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

      // Get recent study sessions for pattern analysis
      const recentSessions = await StudySession.find({
        student: userId,
        startTime: { $gte: twoWeeksAgo }
      })
      .populate('subject', 'name code category')
      .sort({ startTime: 1 })
      .lean();

      // Get recent assignments for completion patterns
      const recentAssignments = await Assignment.find({
        student: userId,
        createdAt: { $gte: twoWeeksAgo }
      })
      .populate('subject', 'name code category')
      .lean();

      // Analyze study consistency
      const studyConsistency = this.analyzeStudyConsistency(recentSessions);
      
      // Analyze procrastination patterns
      const procrastinationPatterns = this.analyzeProcrastinationPatterns(recentAssignments);
      
      // Analyze performance trends
      const performanceTrends = await this.analyzePerformanceTrends(userId);
      
      // Analyze engagement patterns
      const engagementPatterns = this.analyzeEngagementPatterns(recentSessions);

      return {
        studyConsistency,
        procrastinationPatterns,
        performanceTrends,
        engagementPatterns,
        dataPoints: recentSessions.length + recentAssignments.length,
        analysisTimestamp: new Date()
      };

    } catch (error) {
      console.error('❌ Pattern Analysis Error:', error);
      throw new Error('Failed to analyze recent patterns');
    }
  }

  /**
   * 🎯 Generate Targeted Interventions
   */
  async generateInterventions(academicStatus, riskAssessment, recentPatterns) {
    try {
      const interventions = [];

      // Risk-based interventions
      if (riskAssessment.overallRisk.level === 'critical' || riskAssessment.overallRisk.level === 'high') {
        interventions.push(...await this.generateRiskInterventions(riskAssessment, academicStatus));
      }

      // Deadline-based interventions
      if (academicStatus.alerts.hasOverdue || academicStatus.alerts.hasUpcomingCritical) {
        interventions.push(...await this.generateDeadlineInterventions(academicStatus.deadlines));
      }

      // Activity-based interventions
      if (academicStatus.alerts.lowStudyActivity || academicStatus.alerts.noActivityToday) {
        interventions.push(...await this.generateActivityInterventions(academicStatus.studyActivity));
      }

      // Pattern-based interventions
      if (recentPatterns.procrastinationPatterns.riskLevel === 'high') {
        interventions.push(...await this.generateProcrastinationInterventions(recentPatterns.procrastinationPatterns));
      }

      // Performance-based interventions
      if (recentPatterns.performanceTrends.declining) {
        interventions.push(...await this.generatePerformanceInterventions(recentPatterns.performanceTrends));
      }

      // Consistency-based interventions
      if (recentPatterns.studyConsistency.score < 60) {
        interventions.push(...await this.generateConsistencyInterventions(recentPatterns.studyConsistency));
      }

      // AI-enhanced interventions
      const aiInterventions = await this.generateAIInterventions(
        academicStatus, 
        riskAssessment, 
        recentPatterns
      );
      interventions.push(...aiInterventions);

      // Sort by priority and remove duplicates
      return this.prioritizeAndDeduplicate(interventions);

    } catch (error) {
      console.error('❌ Intervention Generation Error:', error);
      throw new Error('Failed to generate interventions');
    }
  }

  /**
   * ⚡ Execute Interventions
   */
  async executeInterventions(userId, interventions) {
    try {
      const executedInterventions = [];

      for (const intervention of interventions) {
        try {
          // Add execution timestamp and user info
          const executedIntervention = {
            ...intervention,
            userId,
            executedAt: new Date(),
            status: 'executed'
          };

          // Log intervention execution
          console.log(`🎯 Executing ${intervention.type} intervention for user ${userId}: ${intervention.title}`);

          // In a real application, you might:
          // - Send notifications to user
          // - Schedule follow-up actions
          // - Update user preferences
          // - Trigger real-time alerts
          // - Log to analytics system

          // For now, we'll mark as executed
          executedInterventions.push(executedIntervention);

        } catch (executionError) {
          console.error(`❌ Failed to execute intervention ${intervention.id}:`, executionError);
          executedInterventions.push({
            ...intervention,
            userId,
            executedAt: new Date(),
            status: 'failed',
            error: executionError.message
          });
        }
      }

      return executedInterventions;

    } catch (error) {
      console.error('❌ Intervention Execution Error:', error);
      throw new Error('Failed to execute interventions');
    }
  }

  /**
   * 🚨 Generate Risk-Based Interventions
   */
  async generateRiskInterventions(riskAssessment, academicStatus) {
    const interventions = [];

    if (riskAssessment.riskFactors.gradeRisk && riskAssessment.riskFactors.gradeRisk.level === 'high') {
      interventions.push({
        id: `risk_grade_${Date.now()}`,
        type: 'risk_mitigation',
        priority: 'urgent',
        title: 'Academic Performance Alert',
        message: 'Your grades are showing concerning trends. Immediate action recommended.',
        actions: [
          'Schedule tutoring sessions for struggling subjects',
          'Meet with academic advisor',
          'Increase study time for low-performing subjects',
          'Consider forming study groups'
        ],
        urgency: 'immediate',
        category: 'academic_support'
      });
    }

    if (riskAssessment.riskFactors.deadlineRisk && riskAssessment.riskFactors.deadlineRisk.level === 'high') {
      interventions.push({
        id: `risk_deadline_${Date.now()}`,
        type: 'deadline_management',
        priority: 'high',
        title: 'Deadline Management Crisis',
        message: 'Multiple deadlines are at risk. Emergency schedule reorganization needed.',
        actions: [
          'Prioritize overdue assignments immediately',
          'Create emergency study schedule',
          'Contact professors about deadline extensions',
          'Eliminate non-essential activities temporarily'
        ],
        urgency: 'immediate',
        category: 'time_management'
      });
    }

    return interventions;
  }

  /**
   * ⏰ Generate Deadline Interventions
   */
  async generateDeadlineInterventions(deadlines) {
    const interventions = [];

    if (deadlines.overdue.length > 0) {
      interventions.push({
        id: `deadline_overdue_${Date.now()}`,
        type: 'urgent_action',
        priority: 'critical',
        title: `${deadlines.overdue.length} Overdue Assignment${deadlines.overdue.length > 1 ? 's' : ''}`,
        message: `You have ${deadlines.overdue.length} overdue assignment${deadlines.overdue.length > 1 ? 's' : ''}. Address immediately.`,
        actions: [
          'Complete overdue assignments in order of importance',
          'Contact instructors to explain delays',
          'Request deadline extensions where possible',
          'Prioritize these over new assignments'
        ],
        urgency: 'immediate',
        category: 'deadline_recovery',
        data: { overdueAssignments: deadlines.overdue.map(a => ({ title: a.title, subject: a.subject.name, dueDate: a.dueDate })) }
      });
    }

    if (deadlines.criticalCount > 0) {
      interventions.push({
        id: `deadline_critical_${Date.now()}`,
        type: 'time_critical',
        priority: 'high',
        title: `${deadlines.criticalCount} Critical Deadline${deadlines.criticalCount > 1 ? 's' : ''} Approaching`,
        message: `${deadlines.criticalCount} assignment${deadlines.criticalCount > 1 ? 's' : ''} due within 48 hours.`,
        actions: [
          'Focus exclusively on upcoming deadlines',
          'Allocate maximum study time today',
          'Break large tasks into smaller chunks',
          'Prepare submission materials in advance'
        ],
        urgency: 'high',
        category: 'deadline_preparation'
      });
    }

    return interventions;
  }

  /**
   * 📚 Generate Activity Interventions
   */
  async generateActivityInterventions(studyActivity) {
    const interventions = [];

    if (studyActivity.todaysHours === 0) {
      interventions.push({
        id: `activity_none_today_${Date.now()}`,
        type: 'engagement_boost',
        priority: 'medium',
        title: 'No Study Activity Today',
        message: 'You haven\'t started studying today. Even a short session can help maintain momentum.',
        actions: [
          'Start with just 25 minutes of focused study',
          'Review today\'s class notes',
          'Complete one small assignment',
          'Prepare materials for tomorrow\'s classes'
        ],
        urgency: 'moderate',
        category: 'daily_engagement'
      });
    }

    if (studyActivity.weeklyHours < 10) {
      interventions.push({
        id: `activity_low_weekly_${Date.now()}`,
        type: 'habit_building',
        priority: 'medium',
        title: 'Low Weekly Study Activity',
        message: `Only ${studyActivity.weeklyHours} hours of study this week. Consider increasing your study time.`,
        actions: [
          'Set a daily minimum study goal',
          'Schedule specific study times',
          'Use study session tracking',
          'Create accountability partnerships'
        ],
        urgency: 'moderate',
        category: 'habit_formation'
      });
    }

    return interventions;
  }

  /**
   * 🔄 Generate Procrastination Interventions
   */
  async generateProcrastinationInterventions(procrastinationPatterns) {
    const interventions = [];

    interventions.push({
      id: `procrastination_${Date.now()}`,
      type: 'behavioral_change',
      priority: 'medium',
      title: 'Procrastination Pattern Detected',
      message: 'Analysis shows consistent patterns of delayed task completion.',
      actions: [
        'Break large tasks into smaller, manageable pieces',
        'Use the "2-minute rule" for quick tasks',
        'Set implementation intentions ("When X, then Y")',
        'Remove environmental distractions',
        'Use the Pomodoro Technique for focused work'
      ],
      urgency: 'moderate',
      category: 'behavioral_intervention',
      data: { 
        averageDelay: procrastinationPatterns.averageDelay,
        delayPattern: procrastinationPatterns.pattern
      }
    });

    return interventions;
  }

  /**
   * 📈 Generate Performance Interventions
   */
  async generatePerformanceInterventions(performanceTrends) {
    const interventions = [];

    interventions.push({
      id: `performance_decline_${Date.now()}`,
      type: 'academic_improvement',
      priority: 'high',
      title: 'Declining Performance Trend',
      message: 'Your academic performance has been declining. Let\'s address this proactively.',
      actions: [
        'Review study methods and techniques',
        'Seek additional help in struggling subjects',
        'Analyze and improve time management',
        'Consider changing study environment',
        'Evaluate work-life balance'
      ],
      urgency: 'high',
      category: 'performance_recovery',
      data: { 
        trend: performanceTrends.direction,
        affectedSubjects: performanceTrends.decliningSubjects
      }
    });

    return interventions;
  }

  /**
   * 🔄 Generate Consistency Interventions
   */
  async generateConsistencyInterventions(studyConsistency) {
    const interventions = [];

    interventions.push({
      id: `consistency_${Date.now()}`,
      type: 'habit_optimization',
      priority: 'medium',
      title: 'Inconsistent Study Pattern',
      message: `Study consistency score: ${studyConsistency.score}%. Building regular habits will improve outcomes.`,
      actions: [
        'Establish fixed daily study times',
        'Start with shorter, more frequent sessions',
        'Use habit tracking apps',
        'Create environmental cues for studying',
        'Reward consistent behavior'
      ],
      urgency: 'moderate',
      category: 'habit_formation',
      data: { 
        consistencyScore: studyConsistency.score,
        gaps: studyConsistency.gaps
      }
    });

    return interventions;
  }

  /**
   * 🤖 Generate AI-Enhanced Interventions
   */
  async generateAIInterventions(academicStatus, riskAssessment, recentPatterns) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const prompt = `
      As an AI Academic Coach, analyze this student's current situation and provide personalized micro-interventions:

      ACADEMIC STATUS:
      - Overdue assignments: ${academicStatus.deadlines.overdue.length}
      - Upcoming critical deadlines: ${academicStatus.deadlines.criticalCount}
      - Weekly study hours: ${academicStatus.studyActivity.weeklyHours}
      - Today's study hours: ${academicStatus.studyActivity.todaysHours}
      - Average GPA: ${academicStatus.performance.averageGPA}

      RISK ASSESSMENT:
      - Overall risk level: ${riskAssessment.overallRisk.level}
      - Risk score: ${riskAssessment.overallRisk.score}

      RECENT PATTERNS:
      - Study consistency: ${recentPatterns.studyConsistency.score}%
      - Procrastination risk: ${recentPatterns.procrastinationPatterns.riskLevel}
      - Performance trend: ${recentPatterns.performanceTrends.declining ? 'declining' : 'stable/improving'}

      Provide 2-3 specific, actionable micro-interventions in JSON format:
      {
        "interventions": [
          {
            "title": "Brief intervention title",
            "message": "Encouraging and specific message",
            "actions": ["action1", "action2", "action3"],
            "priority": "high|medium|low",
            "category": "motivation|strategy|habit|emergency"
          }
        ]
      }

      Focus on immediate, actionable steps that can be completed within 24-48 hours.
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      try {
        const aiResponse = JSON.parse(text);
        const interventions = aiResponse.interventions.map((intervention, index) => ({
          id: `ai_intervention_${Date.now()}_${index}`,
          type: 'ai_coaching',
          priority: intervention.priority || 'medium',
          title: intervention.title,
          message: intervention.message,
          actions: intervention.actions || [],
          urgency: intervention.priority === 'high' ? 'high' : 'moderate',
          category: intervention.category || 'ai_guidance',
          source: 'ai_coach'
        }));

        return interventions;

      } catch (parseError) {
        console.error('❌ AI Interventions Parse Error:', parseError);
        return this.getFallbackAIInterventions();
      }

    } catch (error) {
      console.error('❌ AI Interventions Error:', error);
      return this.getFallbackAIInterventions();
    }
  }

  // Helper Methods

  calculateNextMonitoringInterval(riskLevel) {
    const intervals = {
      'critical': 30, // 30 minutes
      'high': 60,     // 1 hour
      'medium': 180,  // 3 hours
      'low': 360      // 6 hours
    };
    return intervals[riskLevel] || 180;
  }

  calculateAverageGPA(performanceMetrics) {
    if (performanceMetrics.length === 0) return 0;
    
    const totalGPA = performanceMetrics.reduce((sum, metric) => {
      const assignments = metric.assignmentHistory || [];
      if (assignments.length === 0) return sum;
      
      const avgScore = assignments.reduce((scoreSum, assignment) => 
        scoreSum + (assignment.score / assignment.maxScore * 100), 0) / assignments.length;
      
      return sum + this.convertScoreToGPA(avgScore);
    }, 0);
    
    return Math.round((totalGPA / performanceMetrics.length) * 100) / 100;
  }

  convertScoreToGPA(score) {
    if (score >= 97) return 4.0;
    if (score >= 93) return 3.7;
    if (score >= 90) return 3.3;
    if (score >= 87) return 3.0;
    if (score >= 83) return 2.7;
    if (score >= 80) return 2.3;
    if (score >= 77) return 2.0;
    if (score >= 73) return 1.7;
    if (score >= 70) return 1.3;
    if (score >= 67) return 1.0;
    return 0.0;
  }

  analyzeStudyConsistency(sessions) {
    if (sessions.length === 0) {
      return { score: 0, pattern: 'no_data', gaps: [] };
    }

    // Group sessions by day
    const sessionsByDay = {};
    sessions.forEach(session => {
      const day = new Date(session.startTime).toDateString();
      sessionsByDay[day] = (sessionsByDay[day] || 0) + 1;
    });

    const daysWithSessions = Object.keys(sessionsByDay).length;
    const totalDays = 14; // Two weeks
    const consistencyScore = (daysWithSessions / totalDays) * 100;

    return {
      score: Math.round(consistencyScore),
      pattern: consistencyScore > 80 ? 'highly_consistent' : 
               consistencyScore > 60 ? 'moderately_consistent' : 
               consistencyScore > 40 ? 'inconsistent' : 'highly_inconsistent',
      gaps: this.identifyStudyGaps(sessionsByDay),
      activeDays: daysWithSessions,
      totalDays
    };
  }

  analyzeProcrastinationPatterns(assignments) {
    if (assignments.length === 0) {
      return { riskLevel: 'low', averageDelay: 0, pattern: 'no_data' };
    }

    const completedAssignments = assignments.filter(a => a.status === 'completed');
    if (completedAssignments.length === 0) {
      return { riskLevel: 'medium', averageDelay: 0, pattern: 'incomplete_data' };
    }

    let totalDelay = 0;
    let lastMinuteCount = 0;

    completedAssignments.forEach(assignment => {
      const timeToComplete = new Date(assignment.updatedAt) - new Date(assignment.createdAt);
      const timeAvailable = new Date(assignment.dueDate) - new Date(assignment.createdAt);
      
      if (timeAvailable > 0) {
        const delayRatio = timeToComplete / timeAvailable;
        totalDelay += delayRatio;
        
        if (delayRatio > 0.8) lastMinuteCount++;
      }
    });

    const averageDelay = totalDelay / completedAssignments.length;
    const lastMinuteRatio = lastMinuteCount / completedAssignments.length;

    let riskLevel = 'low';
    if (averageDelay > 0.8 || lastMinuteRatio > 0.6) riskLevel = 'high';
    else if (averageDelay > 0.6 || lastMinuteRatio > 0.4) riskLevel = 'medium';

    return {
      riskLevel,
      averageDelay: Math.round(averageDelay * 100) / 100,
      lastMinuteRatio: Math.round(lastMinuteRatio * 100) / 100,
      pattern: lastMinuteRatio > 0.5 ? 'chronic_procrastination' : 
               averageDelay > 0.7 ? 'moderate_procrastination' : 'good_timing'
    };
  }

  async analyzePerformanceTrends(userId) {
    try {
      const performanceData = await AcademicAnalyticsService.generatePerformanceReport(userId);
      
      // Simple trend analysis based on recent vs historical performance
      const recentPerformance = performanceData.trends?.recent || 75;
      const historicalPerformance = performanceData.trends?.historical || 75;
      
      const isDecling = recentPerformance < historicalPerformance - 5;
      
      return {
        declining: isDecling,
        direction: isDecling ? 'down' : recentPerformance > historicalPerformance + 5 ? 'up' : 'stable',
        recentScore: recentPerformance,
        historicalScore: historicalPerformance,
        decliningSubjects: isDecling ? ['Math', 'Science'] : [] // Simplified
      };

    } catch (error) {
      return {
        declining: false,
        direction: 'stable',
        recentScore: 75,
        historicalScore: 75,
        decliningSubjects: []
      };
    }
  }

  analyzeEngagementPatterns(sessions) {
    if (sessions.length === 0) {
      return { level: 'low', score: 0, pattern: 'no_activity' };
    }

    // Calculate engagement based on session frequency, duration, and productivity
    const totalDuration = sessions.reduce((sum, session) => sum + (session.duration || 0), 0);
    const averageDuration = totalDuration / sessions.length;
    const averageProductivity = sessions.reduce((sum, session) => 
      sum + (session.productivityScore || 75), 0) / sessions.length;

    const engagementScore = (sessions.length * 10) + (averageDuration / 10) + averageProductivity;
    
    let level = 'low';
    if (engagementScore > 150) level = 'high';
    else if (engagementScore > 100) level = 'medium';

    return {
      level,
      score: Math.min(100, Math.round(engagementScore)),
      pattern: level === 'high' ? 'highly_engaged' : 
               level === 'medium' ? 'moderately_engaged' : 'low_engagement',
      averageDuration: Math.round(averageDuration),
      averageProductivity: Math.round(averageProductivity)
    };
  }

  identifyStudyGaps(sessionsByDay) {
    // Simplified gap identification
    const gaps = [];
    let consecutiveDaysWithoutStudy = 0;
    
    // This would need more sophisticated date handling in a real implementation
    for (let i = 0; i < 14; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayString = date.toDateString();
      
      if (!sessionsByDay[dayString]) {
        consecutiveDaysWithoutStudy++;
      } else {
        if (consecutiveDaysWithoutStudy > 1) {
          gaps.push({ length: consecutiveDaysWithoutStudy, endDate: dayString });
        }
        consecutiveDaysWithoutStudy = 0;
      }
    }
    
    return gaps;
  }

  prioritizeAndDeduplicate(interventions) {
    // Remove duplicates by type and priority
    const seen = new Set();
    const unique = interventions.filter(intervention => {
      const key = `${intervention.type}_${intervention.category}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Sort by priority
    const priorityOrder = { critical: 4, urgent: 3, high: 2, medium: 1, low: 0 };
    return unique.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
  }

  /**
   * 🔔 Notification Management System
   */

  // Store active notifications in memory (in production, use database)
  activeNotifications = new Map(); // userId -> notifications[]
  notificationHistory = new Map(); // userId -> notifications[]
  notificationPreferences = new Map(); // userId -> preferences

  async getActiveNotifications(userId) {
    try {
      const notifications = this.activeNotifications.get(userId) || [];
      
      // Filter out expired notifications
      const activeNotifications = notifications.filter(notification => {
        if (notification.expiresAt && new Date() > new Date(notification.expiresAt)) {
          return false;
        }
        return !notification.dismissed && !notification.read;
      });

      // Update the active notifications
      this.activeNotifications.set(userId, activeNotifications);

      return activeNotifications.map(notification => ({
        id: notification.id,
        type: notification.type,
        priority: notification.priority,
        title: notification.title,
        message: notification.message,
        timestamp: notification.timestamp,
        actions: notification.actions,
        category: notification.category,
        urgency: notification.urgency,
        read: notification.read || false,
        dismissed: notification.dismissed || false
      }));
    } catch (error) {
      console.error('Error getting active notifications:', error);
      return [];
    }
  }

  async markNotificationAsRead(userId, notificationId) {
    try {
      const notifications = this.activeNotifications.get(userId) || [];
      const notification = notifications.find(n => n.id === notificationId);
      
      if (notification) {
        notification.read = true;
        notification.readAt = new Date();
        
        // Update the notifications
        this.activeNotifications.set(userId, notifications);
        
        // Add to history
        this.addToNotificationHistory(userId, notification);
        
        return { success: true, notification };
      }
      
      return { success: false, message: 'Notification not found' };
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  async dismissNotification(userId, notificationId) {
    try {
      const notifications = this.activeNotifications.get(userId) || [];
      const notificationIndex = notifications.findIndex(n => n.id === notificationId);
      
      if (notificationIndex > -1) {
        const notification = notifications[notificationIndex];
        notification.dismissed = true;
        notification.dismissedAt = new Date();
        
        // Remove from active notifications
        notifications.splice(notificationIndex, 1);
        this.activeNotifications.set(userId, notifications);
        
        // Add to history
        this.addToNotificationHistory(userId, notification);
        
        return { success: true, notification };
      }
      
      return { success: false, message: 'Notification not found' };
    } catch (error) {
      console.error('Error dismissing notification:', error);
      throw error;
    }
  }

  async getNotificationPreferences(userId) {
    try {
      return this.notificationPreferences.get(userId) || {
        enablePushNotifications: true,
        enableEmailNotifications: false,
        enableSMSNotifications: false,
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00'
        },
        categories: {
          performance: true,
          assignments: true,
          study_reminders: true,
          achievements: true,
          ai_coaching: true
        },
        frequency: {
          immediate: true,
          daily_digest: false,
          weekly_summary: true
        }
      };
    } catch (error) {
      console.error('Error getting notification preferences:', error);
      throw error;
    }
  }

  async updateNotificationPreferences(userId, preferences) {
    try {
      const currentPrefs = await this.getNotificationPreferences(userId);
      const updatedPrefs = { ...currentPrefs, ...preferences };
      
      this.notificationPreferences.set(userId, updatedPrefs);
      
      return updatedPrefs;
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      throw error;
    }
  }

  async checkPerformanceAndNotify(userId) {
    try {
      // Trigger real-time monitoring
      const monitoringResult = await this.performRealtimeMonitoring(userId);
      
      // Convert interventions to notifications
      const notifications = monitoringResult.interventions.map(intervention => ({
        id: `notif_${intervention.id}`,
        type: intervention.type,
        priority: intervention.priority,
        title: intervention.title,
        message: intervention.message,
        timestamp: new Date(),
        actions: intervention.actions,
        category: intervention.category,
        urgency: intervention.urgency,
        read: false,
        dismissed: false,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      }));

      // Add to active notifications
      const existingNotifications = this.activeNotifications.get(userId) || [];
      this.activeNotifications.set(userId, [...existingNotifications, ...notifications]);

      return notifications;
    } catch (error) {
      console.error('Error checking performance and notifying:', error);
      throw error;
    }
  }

  async getNotificationHistory(userId, options = {}) {
    try {
      const { page = 1, limit = 20, startDate, endDate } = options;
      let history = this.notificationHistory.get(userId) || [];

      // Filter by date range if provided
      if (startDate || endDate) {
        history = history.filter(notification => {
          const notifDate = new Date(notification.timestamp);
          if (startDate && notifDate < new Date(startDate)) return false;
          if (endDate && notifDate > new Date(endDate)) return false;
          return true;
        });
      }

      // Sort by timestamp (newest first)
      history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      // Paginate
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      
      return history.slice(startIndex, endIndex);
    } catch (error) {
      console.error('Error getting notification history:', error);
      throw error;
    }
  }

  addToNotificationHistory(userId, notification) {
    try {
      const history = this.notificationHistory.get(userId) || [];
      history.push({
        ...notification,
        archivedAt: new Date()
      });
      
      // Keep only last 100 notifications in history
      if (history.length > 100) {
        history.splice(0, history.length - 100);
      }
      
      this.notificationHistory.set(userId, history);
    } catch (error) {
      console.error('Error adding to notification history:', error);
    }
  }

  getFallbackAIInterventions() {
    return [
      {
        id: `ai_fallback_${Date.now()}`,
        type: 'ai_coaching',
        priority: 'medium',
        title: 'Stay Focused on Your Goals',
        message: 'Remember that consistent effort leads to academic success. Take one step at a time.',
        actions: [
          'Review your current priorities',
          'Set achievable daily goals',
          'Celebrate small wins',
          'Maintain a positive mindset'
        ],
        urgency: 'moderate',
        category: 'motivation',
        source: 'ai_coach_fallback'
      }
    ];
  }
}

module.exports = new MicroInterventionService();
