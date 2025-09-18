const { GoogleGenerativeAI } = require('@google/generative-ai');
const Assignment = require('../models/Assignment');
const StudySession = require('../models/StudySession');
const Subject = require('../models/Subject');
const PerformanceMetrics = require('../models/PerformanceMetrics');
const User = require('../models/User');

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);

class RiskAssessmentService {
  
  /**
   * 🚨 Comprehensive Academic Risk Assessment
   * Analyzes multiple risk factors and generates intervention recommendations
   */
  async assessAcademicRisk(userId, options = {}) {
    try {
      const { includeAI = true, urgencyThreshold = 'medium' } = options;
      
      // Gather comprehensive risk data
      const riskData = await this.gatherRiskData(userId);
      
      // Calculate individual risk factors
      const gradeRisk = await this.calculateGradeRisk(riskData);
      const studyHabitRisk = await this.calculateStudyHabitRisk(riskData);
      const engagementRisk = await this.calculateEngagementRisk(riskData);
      const deadlineRisk = await this.calculateDeadlineRisk(riskData);
      const consistencyRisk = await this.calculateConsistencyRisk(riskData);
      const progressionRisk = await this.calculateProgressionRisk(riskData);

      // Calculate overall risk score
      const overallRisk = this.calculateOverallRisk([
        gradeRisk, studyHabitRisk, engagementRisk, 
        deadlineRisk, consistencyRisk, progressionRisk
      ]);

      // Generate intervention recommendations
      const interventions = await this.generateInterventions(overallRisk, [
        gradeRisk, studyHabitRisk, engagementRisk, 
        deadlineRisk, consistencyRisk, progressionRisk
      ]);

      // AI-powered risk insights
      let aiInsights = null;
      if (includeAI) {
        aiInsights = await this.generateAIRiskInsights(overallRisk, riskData);
      }

      // Generate alerts based on urgency
      const alerts = this.generateRiskAlerts(overallRisk, urgencyThreshold);

      return {
        userId,
        assessmentDate: new Date(),
        overallRisk,
        riskFactors: {
          gradeRisk,
          studyHabitRisk,
          engagementRisk,
          deadlineRisk,
          consistencyRisk,
          progressionRisk
        },
        interventions,
        alerts,
        aiInsights,
        recommendations: this.prioritizeRecommendations(interventions, overallRisk.level)
      };

    } catch (error) {
      console.error('❌ Risk Assessment Error:', error);
      throw new Error('Failed to assess academic risk');
    }
  }

  /**
   * 📊 Gather Comprehensive Risk Data
   */
  async gatherRiskData(userId) {
    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // Get user profile
      const user = await User.findById(userId).lean();

      // Get all active subjects
      const subjects = await Subject.find({ 
        createdBy: userId, 
        isActive: true 
      }).lean();

      // Get assignments (all, recent, and upcoming)
      const allAssignments = await Assignment.find({ student: userId })
        .populate('subject', 'name code category')
        .lean();

      const recentAssignments = await Assignment.find({
        student: userId,
        createdAt: { $gte: thirtyDaysAgo }
      })
      .populate('subject', 'name code category')
      .lean();

      const upcomingAssignments = await Assignment.find({
        student: userId,
        dueDate: { $gte: now },
        status: { $ne: 'completed' }
      })
      .populate('subject', 'name code category')
      .sort({ dueDate: 1 })
      .lean();

      const overdueAssignments = await Assignment.find({
        student: userId,
        dueDate: { $lt: now },
        status: { $ne: 'completed' }
      })
      .populate('subject', 'name code category')
      .lean();

      // Get study sessions (all and recent)
      const allStudySessions = await StudySession.find({ student: userId })
        .populate('subject', 'name code category')
        .lean();

      const recentStudySessions = await StudySession.find({
        student: userId,
        startTime: { $gte: thirtyDaysAgo }
      })
      .populate('subject', 'name code category')
      .lean();

      const lastWeekSessions = await StudySession.find({
        student: userId,
        startTime: { $gte: sevenDaysAgo }
      })
      .populate('subject', 'name code category')
      .lean();

      // Get performance metrics
      const performanceMetrics = await PerformanceMetrics.find({ student: userId })
        .populate('subject', 'name code category')
        .lean();

      return {
        user,
        subjects,
        assignments: {
          all: allAssignments,
          recent: recentAssignments,
          upcoming: upcomingAssignments,
          overdue: overdueAssignments
        },
        studySessions: {
          all: allStudySessions,
          recent: recentStudySessions,
          lastWeek: lastWeekSessions
        },
        performanceMetrics,
        timeFrames: {
          now,
          sevenDaysAgo,
          thirtyDaysAgo
        }
      };

    } catch (error) {
      console.error('❌ Risk Data Gathering Error:', error);
      throw new Error('Failed to gather risk assessment data');
    }
  }

  /**
   * 📉 Calculate Grade Performance Risk
   */
  async calculateGradeRisk(riskData) {
    const { assignments } = riskData;
    const completedAssignments = assignments.all.filter(a => 
      a.status === 'completed' && a.grade && a.grade.score !== undefined
    );

    if (completedAssignments.length === 0) {
      return {
        score: 50,
        level: 'medium',
        severity: 'moderate',
        factors: ['Insufficient grade data'],
        trend: 'unknown',
        recommendations: ['Complete assignments to establish grade baseline']
      };
    }

    // Calculate current GPA
    const grades = completedAssignments.map(a => 
      (a.grade.score / (a.grade.maxScore || 100)) * 100
    );
    const currentGPA = grades.reduce((sum, grade) => sum + grade, 0) / grades.length;

    // Calculate grade trend (recent vs historical)
    let gradeTrend = 'stable';
    if (completedAssignments.length >= 6) {
      const recentGrades = grades.slice(-3);
      const olderGrades = grades.slice(0, 3);
      const recentAvg = recentGrades.reduce((sum, g) => sum + g, 0) / recentGrades.length;
      const olderAvg = olderGrades.reduce((sum, g) => sum + g, 0) / olderGrades.length;
      
      if (recentAvg < olderAvg - 5) gradeTrend = 'declining';
      else if (recentAvg > olderAvg + 5) gradeTrend = 'improving';
    }

    // Risk factors analysis
    const failingGrades = grades.filter(g => g < 60).length;
    const belowAverageGrades = grades.filter(g => g < 75).length;
    const failingRate = failingGrades / grades.length;
    const strugglingRate = belowAverageGrades / grades.length;

    // Calculate risk score
    let riskScore = 0;
    
    // GPA component (40% weight)
    if (currentGPA < 50) riskScore += 40;
    else if (currentGPA < 60) riskScore += 35;
    else if (currentGPA < 70) riskScore += 25;
    else if (currentGPA < 80) riskScore += 15;
    else riskScore += 5;

    // Trend component (25% weight)
    if (gradeTrend === 'declining') riskScore += 25;
    else if (gradeTrend === 'stable' && currentGPA < 70) riskScore += 10;

    // Consistency component (20% weight)
    const gradeVariance = this.calculateVariance(grades);
    if (gradeVariance > 400) riskScore += 20; // High variance
    else if (gradeVariance > 225) riskScore += 10; // Moderate variance

    // Failing rate component (15% weight)
    riskScore += failingRate * 15;

    // Determine risk level and severity
    let level = 'low';
    let severity = 'minor';
    
    if (riskScore >= 75) {
      level = 'critical';
      severity = 'severe';
    } else if (riskScore >= 60) {
      level = 'high';
      severity = 'major';
    } else if (riskScore >= 40) {
      level = 'medium';
      severity = 'moderate';
    }

    // Generate risk factors
    const factors = [];
    if (currentGPA < 60) factors.push('Low overall GPA');
    if (failingRate > 0.2) factors.push('High rate of failing grades');
    if (gradeTrend === 'declining') factors.push('Declining grade trend');
    if (gradeVariance > 400) factors.push('Inconsistent grade performance');

    return {
      score: Math.round(riskScore),
      level,
      severity,
      factors,
      trend: gradeTrend,
      metrics: {
        currentGPA: Math.round(currentGPA * 100) / 100,
        failingRate: Math.round(failingRate * 100),
        strugglingRate: Math.round(strugglingRate * 100),
        gradeVariance: Math.round(gradeVariance)
      },
      recommendations: this.generateGradeRiskRecommendations(currentGPA, gradeTrend, factors)
    };
  }

  /**
   * 📚 Calculate Study Habit Risk
   */
  async calculateStudyHabitRisk(riskData) {
    const { studySessions } = riskData;
    const { recent, lastWeek } = studySessions;

    if (recent.length === 0) {
      return {
        score: 80,
        level: 'high',
        severity: 'major',
        factors: ['No recent study activity'],
        trend: 'concerning',
        recommendations: ['Establish regular study schedule immediately']
      };
    }

    // Calculate study metrics
    const totalStudyTime = recent.reduce((sum, session) => sum + (session.actualDuration || 0), 0);
    const averageSessionLength = totalStudyTime / recent.length;
    const studyDays = new Set(recent.map(session => 
      new Date(session.startTime).toDateString()
    )).size;
    const weeklyStudyTime = lastWeek.reduce((sum, session) => sum + (session.actualDuration || 0), 0);

    // Focus and productivity metrics
    const focusLevels = recent
      .filter(session => session.focusLevel !== undefined)
      .map(session => session.focusLevel);
    const averageFocus = focusLevels.length > 0 
      ? focusLevels.reduce((sum, level) => sum + level, 0) / focusLevels.length 
      : 0;

    // Calculate risk factors
    let riskScore = 0;
    const factors = [];

    // Weekly study time (30% weight)
    if (weeklyStudyTime < 120) { // Less than 2 hours per week
      riskScore += 30;
      factors.push('Insufficient weekly study time');
    } else if (weeklyStudyTime < 300) { // Less than 5 hours per week
      riskScore += 15;
    }

    // Study consistency (25% weight)
    const expectedStudyDays = 7;
    const consistencyRate = studyDays / expectedStudyDays;
    if (consistencyRate < 0.3) {
      riskScore += 25;
      factors.push('Poor study schedule consistency');
    } else if (consistencyRate < 0.5) {
      riskScore += 15;
    }

    // Session length (20% weight)
    if (averageSessionLength < 15) {
      riskScore += 20;
      factors.push('Very short study sessions');
    } else if (averageSessionLength < 25) {
      riskScore += 10;
    }

    // Focus quality (15% weight)
    if (averageFocus < 4) {
      riskScore += 15;
      factors.push('Poor focus during study sessions');
    } else if (averageFocus < 6) {
      riskScore += 8;
    }

    // Session frequency (10% weight)
    const dailySessionRate = recent.length / 30; // Sessions per day over last 30 days
    if (dailySessionRate < 0.2) { // Less than 1 session per 5 days
      riskScore += 10;
      factors.push('Infrequent study sessions');
    }

    // Determine level and severity
    let level = 'low';
    let severity = 'minor';
    
    if (riskScore >= 70) {
      level = 'critical';
      severity = 'severe';
    } else if (riskScore >= 50) {
      level = 'high';
      severity = 'major';
    } else if (riskScore >= 30) {
      level = 'medium';
      severity = 'moderate';
    }

    return {
      score: Math.round(riskScore),
      level,
      severity,
      factors,
      trend: this.calculateStudyTrend(recent),
      metrics: {
        weeklyStudyTime: Math.round(weeklyStudyTime),
        averageSessionLength: Math.round(averageSessionLength),
        consistencyRate: Math.round(consistencyRate * 100),
        averageFocus: Math.round(averageFocus * 10) / 10
      },
      recommendations: this.generateStudyHabitRecommendations(riskScore, factors)
    };
  }

  /**
   * 🎯 Calculate Engagement Risk
   */
  async calculateEngagementRisk(riskData) {
    const { studySessions, assignments } = riskData;
    const { recent: recentSessions } = studySessions;
    const { recent: recentAssignments } = assignments;

    let riskScore = 0;
    const factors = [];

    // Assignment engagement (40% weight)
    const inProgressAssignments = recentAssignments.filter(a => a.status === 'in_progress');
    const completedAssignments = recentAssignments.filter(a => a.status === 'completed');
    const assignmentEngagementRate = recentAssignments.length > 0 
      ? (inProgressAssignments.length + completedAssignments.length) / recentAssignments.length 
      : 0;

    if (assignmentEngagementRate < 0.3) {
      riskScore += 40;
      factors.push('Low assignment engagement');
    } else if (assignmentEngagementRate < 0.6) {
      riskScore += 20;
    }

    // Study session engagement (30% weight)
    const activeStudySessions = recentSessions.filter(session => 
      (session.actualDuration || 0) >= 15 && (session.focusLevel || 0) >= 5
    );
    const sessionEngagementRate = recentSessions.length > 0 
      ? activeStudySessions.length / recentSessions.length 
      : 0;

    if (sessionEngagementRate < 0.4) {
      riskScore += 30;
      factors.push('Low study session engagement');
    } else if (sessionEngagementRate < 0.7) {
      riskScore += 15;
    }

    // Focus quality trends (20% weight)
    const focusLevels = recentSessions
      .filter(session => session.focusLevel !== undefined)
      .map(session => session.focusLevel);
    
    if (focusLevels.length >= 3) {
      const recentFocus = focusLevels.slice(-3).reduce((sum, f) => sum + f, 0) / 3;
      if (recentFocus < 4) {
        riskScore += 20;
        factors.push('Declining focus levels');
      } else if (recentFocus < 6) {
        riskScore += 10;
      }
    }

    // Time investment (10% weight)
    const totalTimeInvested = recentSessions.reduce((sum, session) => 
      sum + (session.actualDuration || 0), 0
    );
    
    if (totalTimeInvested < 300) { // Less than 5 hours in 30 days
      riskScore += 10;
      factors.push('Minimal time investment');
    }

    // Determine level and severity
    let level = 'low';
    let severity = 'minor';
    
    if (riskScore >= 70) {
      level = 'critical';
      severity = 'severe';
    } else if (riskScore >= 50) {
      level = 'high';
      severity = 'major';
    } else if (riskScore >= 30) {
      level = 'medium';
      severity = 'moderate';
    }

    return {
      score: Math.round(riskScore),
      level,
      severity,
      factors,
      trend: this.calculateEngagementTrend(recentSessions, recentAssignments),
      metrics: {
        assignmentEngagementRate: Math.round(assignmentEngagementRate * 100),
        sessionEngagementRate: Math.round(sessionEngagementRate * 100),
        totalTimeInvested: Math.round(totalTimeInvested)
      },
      recommendations: this.generateEngagementRecommendations(riskScore, factors)
    };
  }

  /**
   * ⏰ Calculate Deadline Risk
   */
  async calculateDeadlineRisk(riskData) {
    const { assignments, timeFrames } = riskData;
    const { upcoming, overdue } = assignments;
    const { now } = timeFrames;

    let riskScore = 0;
    const factors = [];

    // Overdue assignments (50% weight)
    if (overdue.length > 0) {
      riskScore += Math.min(50, overdue.length * 15);
      factors.push(`${overdue.length} overdue assignment(s)`);
    }

    // Upcoming deadlines (30% weight)
    const urgentDeadlines = upcoming.filter(assignment => {
      const daysUntilDue = Math.ceil((new Date(assignment.dueDate) - now) / (1000 * 60 * 60 * 24));
      return daysUntilDue <= 3;
    });

    const nearDeadlines = upcoming.filter(assignment => {
      const daysUntilDue = Math.ceil((new Date(assignment.dueDate) - now) / (1000 * 60 * 60 * 24));
      return daysUntilDue > 3 && daysUntilDue <= 7;
    });

    if (urgentDeadlines.length > 0) {
      riskScore += Math.min(30, urgentDeadlines.length * 10);
      factors.push(`${urgentDeadlines.length} urgent deadline(s) within 3 days`);
    }

    if (nearDeadlines.length > 2) {
      riskScore += 15;
      factors.push(`${nearDeadlines.length} deadlines within a week`);
    }

    // Workload concentration (20% weight)
    const nextWeekDeadlines = upcoming.filter(assignment => {
      const daysUntilDue = Math.ceil((new Date(assignment.dueDate) - now) / (1000 * 60 * 60 * 24));
      return daysUntilDue <= 7;
    });

    if (nextWeekDeadlines.length > 3) {
      riskScore += 20;
      factors.push('High workload concentration in next week');
    }

    // Determine level and severity
    let level = 'low';
    let severity = 'minor';
    
    if (riskScore >= 70) {
      level = 'critical';
      severity = 'severe';
    } else if (riskScore >= 50) {
      level = 'high';
      severity = 'major';
    } else if (riskScore >= 25) {
      level = 'medium';
      severity = 'moderate';
    }

    return {
      score: Math.round(riskScore),
      level,
      severity,
      factors,
      trend: overdue.length > 0 ? 'worsening' : 'stable',
      metrics: {
        overdueCount: overdue.length,
        urgentDeadlines: urgentDeadlines.length,
        nearDeadlines: nearDeadlines.length,
        totalUpcoming: upcoming.length
      },
      recommendations: this.generateDeadlineRecommendations(overdue, urgentDeadlines, nearDeadlines)
    };
  }

  /**
   * 🔄 Calculate Consistency Risk
   */
  async calculateConsistencyRisk(riskData) {
    const { studySessions } = riskData;
    const { recent } = studySessions;

    if (recent.length < 7) {
      return {
        score: 60,
        level: 'medium',
        severity: 'moderate',
        factors: ['Insufficient data for consistency analysis'],
        trend: 'unknown',
        recommendations: ['Establish regular study pattern for consistency tracking']
      };
    }

    // Calculate daily study times
    const dailyStudyTimes = {};
    recent.forEach(session => {
      const date = new Date(session.startTime).toDateString();
      dailyStudyTimes[date] = (dailyStudyTimes[date] || 0) + (session.actualDuration || 0);
    });

    const studyTimes = Object.values(dailyStudyTimes);
    const averageStudyTime = studyTimes.reduce((sum, time) => sum + time, 0) / studyTimes.length;
    const variance = this.calculateVariance(studyTimes);
    const standardDeviation = Math.sqrt(variance);
    const coefficientOfVariation = averageStudyTime > 0 ? standardDeviation / averageStudyTime : 1;

    // Calculate study day consistency
    const totalDays = 30;
    const studyDays = Object.keys(dailyStudyTimes).length;
    const consistencyRate = studyDays / totalDays;

    // Gap analysis
    const studyDates = Object.keys(dailyStudyTimes)
      .map(date => new Date(date))
      .sort((a, b) => a - b);
    
    let maxGap = 0;
    for (let i = 1; i < studyDates.length; i++) {
      const gap = Math.ceil((studyDates[i] - studyDates[i-1]) / (1000 * 60 * 60 * 24));
      if (gap > maxGap) maxGap = gap;
    }

    // Calculate risk score
    let riskScore = 0;
    const factors = [];

    // Consistency rate (40% weight)
    if (consistencyRate < 0.2) {
      riskScore += 40;
      factors.push('Very infrequent study sessions');
    } else if (consistencyRate < 0.4) {
      riskScore += 25;
      factors.push('Irregular study schedule');
    } else if (consistencyRate < 0.6) {
      riskScore += 10;
    }

    // Variance in study time (30% weight)
    if (coefficientOfVariation > 1.5) {
      riskScore += 30;
      factors.push('Highly variable study durations');
    } else if (coefficientOfVariation > 1) {
      riskScore += 15;
      factors.push('Inconsistent study durations');
    }

    // Study gaps (20% weight)
    if (maxGap > 7) {
      riskScore += 20;
      factors.push(`Long study gap of ${maxGap} days`);
    } else if (maxGap > 3) {
      riskScore += 10;
    }

    // Recent pattern (10% weight)
    const lastWeekSessions = recent.filter(session => {
      const sessionDate = new Date(session.startTime);
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return sessionDate >= sevenDaysAgo;
    });

    if (lastWeekSessions.length < 3) {
      riskScore += 10;
      factors.push('Low recent study frequency');
    }

    // Determine level and severity
    let level = 'low';
    let severity = 'minor';
    
    if (riskScore >= 70) {
      level = 'critical';
      severity = 'severe';
    } else if (riskScore >= 50) {
      level = 'high';
      severity = 'major';
    } else if (riskScore >= 30) {
      level = 'medium';
      severity = 'moderate';
    }

    return {
      score: Math.round(riskScore),
      level,
      severity,
      factors,
      trend: this.calculateConsistencyTrend(recent),
      metrics: {
        consistencyRate: Math.round(consistencyRate * 100),
        coefficientOfVariation: Math.round(coefficientOfVariation * 100) / 100,
        maxGap: maxGap,
        studyDays: studyDays
      },
      recommendations: this.generateConsistencyRecommendations(riskScore, factors)
    };
  }

  /**
   * 📈 Calculate Academic Progression Risk
   */
  async calculateProgressionRisk(riskData) {
    const { assignments, subjects, performanceMetrics } = riskData;
    const { all: allAssignments } = assignments;

    // Calculate completion rates by subject
    const subjectProgress = subjects.map(subject => {
      const subjectAssignments = allAssignments.filter(a => 
        a.subject && a.subject._id.toString() === subject._id.toString()
      );
      const completedAssignments = subjectAssignments.filter(a => a.status === 'completed');
      const completionRate = subjectAssignments.length > 0 
        ? completedAssignments.length / subjectAssignments.length 
        : 0;

      // Calculate average grade for completed assignments
      const gradedAssignments = completedAssignments.filter(a => a.grade && a.grade.score !== undefined);
      const averageGrade = gradedAssignments.length > 0
        ? gradedAssignments.reduce((sum, a) => sum + (a.grade.score / (a.grade.maxScore || 100) * 100), 0) / gradedAssignments.length
        : 0;

      return {
        subject: subject.name,
        completionRate,
        averageGrade,
        totalAssignments: subjectAssignments.length,
        completedAssignments: completedAssignments.length
      };
    });

    // Calculate overall progression metrics
    const overallCompletionRate = allAssignments.length > 0
      ? allAssignments.filter(a => a.status === 'completed').length / allAssignments.length
      : 0;

    const gradedAssignments = allAssignments.filter(a => 
      a.status === 'completed' && a.grade && a.grade.score !== undefined
    );
    const overallGPA = gradedAssignments.length > 0
      ? gradedAssignments.reduce((sum, a) => sum + (a.grade.score / (a.grade.maxScore || 100) * 100), 0) / gradedAssignments.length
      : 0;

    // Calculate risk score
    let riskScore = 0;
    const factors = [];

    // Overall completion rate (30% weight)
    if (overallCompletionRate < 0.5) {
      riskScore += 30;
      factors.push('Low assignment completion rate');
    } else if (overallCompletionRate < 0.7) {
      riskScore += 15;
    }

    // GPA progression (30% weight)
    if (overallGPA < 60) {
      riskScore += 30;
      factors.push('Below-standard academic performance');
    } else if (overallGPA < 75) {
      riskScore += 15;
    }

    // Subject-specific risks (25% weight)
    const strugglingSubjects = subjectProgress.filter(s => 
      s.averageGrade < 70 && s.completedAssignments >= 2
    );
    if (strugglingSubjects.length > 0) {
      riskScore += Math.min(25, strugglingSubjects.length * 8);
      factors.push(`Struggling in ${strugglingSubjects.length} subject(s)`);
    }

    // Incomplete work accumulation (15% weight)
    const incompleteWork = allAssignments.filter(a => 
      a.status !== 'completed' && new Date(a.dueDate) < new Date()
    );
    if (incompleteWork.length > 2) {
      riskScore += 15;
      factors.push('Accumulating incomplete assignments');
    }

    // Determine level and severity
    let level = 'low';
    let severity = 'minor';
    
    if (riskScore >= 70) {
      level = 'critical';
      severity = 'severe';
    } else if (riskScore >= 50) {
      level = 'high';
      severity = 'major';
    } else if (riskScore >= 30) {
      level = 'medium';
      severity = 'moderate';
    }

    return {
      score: Math.round(riskScore),
      level,
      severity,
      factors,
      trend: this.calculateProgressionTrend(gradedAssignments),
      metrics: {
        overallCompletionRate: Math.round(overallCompletionRate * 100),
        overallGPA: Math.round(overallGPA * 100) / 100,
        strugglingSubjects: strugglingSubjects.length,
        incompleteWork: incompleteWork.length
      },
      subjectProgress,
      recommendations: this.generateProgressionRecommendations(riskScore, factors, strugglingSubjects)
    };
  }

  /**
   * ⚖️ Calculate Overall Risk Score
   */
  calculateOverallRisk(riskFactors) {
    // Weighted average of all risk factors
    const weights = {
      gradeRisk: 0.25,
      studyHabitRisk: 0.20,
      engagementRisk: 0.15,
      deadlineRisk: 0.15,
      consistencyRisk: 0.15,
      progressionRisk: 0.10
    };

    const weightedScore = riskFactors.reduce((sum, risk, index) => {
      const weight = Object.values(weights)[index];
      return sum + (risk.score * weight);
    }, 0);

    // Determine overall level
    let level = 'low';
    let severity = 'minor';
    let priority = 'normal';

    if (weightedScore >= 75) {
      level = 'critical';
      severity = 'severe';
      priority = 'urgent';
    } else if (weightedScore >= 60) {
      level = 'high';
      severity = 'major';
      priority = 'high';
    } else if (weightedScore >= 40) {
      level = 'medium';
      severity = 'moderate';
      priority = 'medium';
    }

    // Count critical and high-risk factors
    const criticalFactors = riskFactors.filter(risk => risk.level === 'critical').length;
    const highRiskFactors = riskFactors.filter(risk => risk.level === 'high').length;

    return {
      score: Math.round(weightedScore),
      level,
      severity,
      priority,
      criticalFactors,
      highRiskFactors,
      description: this.getRiskDescription(level, weightedScore),
      actionRequired: this.determineActionRequired(level, criticalFactors, highRiskFactors)
    };
  }

  /**
   * 🛠️ Generate Comprehensive Interventions
   */
  async generateInterventions(overallRisk, riskFactors) {
    const interventions = [];

    // Add interventions based on each risk factor
    riskFactors.forEach((risk, index) => {
      const riskType = ['grade', 'study_habit', 'engagement', 'deadline', 'consistency', 'progression'][index];
      
      if (risk.level === 'critical' || risk.level === 'high') {
        interventions.push(...this.getInterventionsForRiskType(riskType, risk));
      }
    });

    // Add overall interventions based on risk level
    if (overallRisk.level === 'critical') {
      interventions.unshift({
        type: 'immediate_action',
        priority: 'urgent',
        title: 'Emergency Academic Intervention Required',
        description: 'Your academic performance requires immediate attention and support.',
        actions: [
          'Contact academic advisor immediately',
          'Seek tutoring or additional help',
          'Revise study schedule completely',
          'Consider reducing course load if possible'
        ],
        timeframe: 'immediate',
        category: 'emergency'
      });
    }

    // Sort by priority and remove duplicates
    return this.prioritizeAndDeduplicateInterventions(interventions);
  }

  /**
   * 🤖 Generate AI-Powered Risk Insights
   */
  async generateAIRiskInsights(overallRisk, riskData) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const prompt = `
      As an AI Academic Risk Analyst, analyze this student's comprehensive risk profile and provide insights:

      OVERALL RISK PROFILE:
      - Risk Level: ${overallRisk.level}
      - Risk Score: ${overallRisk.score}/100
      - Critical Factors: ${overallRisk.criticalFactors}
      - High Risk Factors: ${overallRisk.highRiskFactors}

      ACADEMIC DATA SUMMARY:
      - Total Assignments: ${riskData.assignments.all.length}
      - Completed Assignments: ${riskData.assignments.all.filter(a => a.status === 'completed').length}
      - Overdue Assignments: ${riskData.assignments.overdue.length}
      - Recent Study Sessions: ${riskData.studySessions.recent.length}
      - Active Subjects: ${riskData.subjects.length}

      Please provide:
      1. **Risk Analysis** (Deep analysis of the primary risk factors and their interconnections)
      2. **Root Causes** (Underlying issues contributing to academic risk)
      3. **Intervention Priorities** (Most critical areas requiring immediate attention)
      4. **Success Strategies** (Specific, actionable strategies for risk mitigation)
      5. **Timeline Recommendations** (Short-term and long-term goals with timeframes)

      Format as JSON: {
        "riskAnalysis": "detailed analysis",
        "rootCauses": ["cause1", "cause2", ...],
        "interventionPriorities": ["priority1", "priority2", ...],
        "successStrategies": ["strategy1", "strategy2", ...],
        "timelineRecommendations": {
          "immediate": ["action1", "action2", ...],
          "shortTerm": ["goal1", "goal2", ...],
          "longTerm": ["goal1", "goal2", ...]
        }
      }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      try {
        const insights = JSON.parse(text);
        return {
          ...insights,
          confidence: 0.85,
          generatedAt: new Date(),
          model: 'gemini-1.5-flash'
        };
      } catch (parseError) {
        console.error('❌ AI Risk Insights Parse Error:', parseError);
        return this.getFallbackRiskInsights();
      }

    } catch (error) {
      console.error('❌ AI Risk Insights Error:', error);
      return this.getFallbackRiskInsights();
    }
  }

  /**
   * 🚨 Generate Risk Alerts
   */
  generateRiskAlerts(overallRisk, urgencyThreshold) {
    const alerts = [];

    if (overallRisk.level === 'critical') {
      alerts.push({
        type: 'critical',
        urgency: 'immediate',
        title: 'Critical Academic Risk Detected',
        message: 'Your academic performance requires immediate intervention. Please seek help immediately.',
        actions: ['Contact academic advisor', 'Schedule emergency tutoring', 'Review study plan'],
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      });
    }

    if (overallRisk.level === 'high' && urgencyThreshold !== 'critical') {
      alerts.push({
        type: 'warning',
        urgency: 'high',
        title: 'High Academic Risk Warning',
        message: 'Your academic performance shows concerning patterns that need attention.',
        actions: ['Review study habits', 'Seek additional support', 'Adjust schedule'],
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      });
    }

    if (overallRisk.level === 'medium' && ['low', 'medium'].includes(urgencyThreshold)) {
      alerts.push({
        type: 'advisory',
        urgency: 'medium',
        title: 'Academic Performance Advisory',
        message: 'Some aspects of your academic performance could be improved.',
        actions: ['Monitor progress closely', 'Consider study adjustments'],
        expires: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days
      });
    }

    return alerts;
  }

  // Helper Methods for Risk Calculations and Recommendations

  calculateVariance(values) {
    if (values.length < 2) return 0;
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  }

  calculateStudyTrend(sessions) {
    if (sessions.length < 6) return 'insufficient_data';
    
    const recentSessions = sessions.slice(-3);
    const olderSessions = sessions.slice(-6, -3);
    
    const recentTime = recentSessions.reduce((sum, s) => sum + (s.actualDuration || 0), 0);
    const olderTime = olderSessions.reduce((sum, s) => sum + (s.actualDuration || 0), 0);
    
    if (recentTime > olderTime * 1.2) return 'improving';
    if (recentTime < olderTime * 0.8) return 'declining';
    return 'stable';
  }

  calculateEngagementTrend(sessions, assignments) {
    // Simplified engagement trend calculation
    const recentEngagement = sessions.filter(s => (s.focusLevel || 0) >= 6).length;
    return recentEngagement > sessions.length * 0.6 ? 'positive' : 'concerning';
  }

  calculateConsistencyTrend(sessions) {
    // Analyze recent vs older consistency
    if (sessions.length < 14) return 'insufficient_data';
    
    const recent = sessions.slice(-7);
    const older = sessions.slice(-14, -7);
    
    const recentDays = new Set(recent.map(s => new Date(s.startTime).toDateString())).size;
    const olderDays = new Set(older.map(s => new Date(s.startTime).toDateString())).size;
    
    if (recentDays > olderDays) return 'improving';
    if (recentDays < olderDays) return 'declining';
    return 'stable';
  }

  calculateProgressionTrend(assignments) {
    if (assignments.length < 6) return 'insufficient_data';
    
    const recent = assignments.slice(-3);
    const older = assignments.slice(-6, -3);
    
    const recentAvg = recent.reduce((sum, a) => sum + (a.grade.score / (a.grade.maxScore || 100) * 100), 0) / recent.length;
    const olderAvg = older.reduce((sum, a) => sum + (a.grade.score / (a.grade.maxScore || 100) * 100), 0) / older.length;
    
    if (recentAvg > olderAvg + 5) return 'improving';
    if (recentAvg < olderAvg - 5) return 'declining';
    return 'stable';
  }

  // Recommendation generators for each risk type

  generateGradeRiskRecommendations(gpa, trend, factors) {
    const recommendations = [];
    
    if (gpa < 60) {
      recommendations.push('Seek immediate academic support and tutoring');
      recommendations.push('Meet with instructors to discuss improvement strategies');
    }
    
    if (trend === 'declining') {
      recommendations.push('Analyze recent study methods and make adjustments');
      recommendations.push('Consider if external factors are affecting performance');
    }
    
    if (factors.includes('Inconsistent grade performance')) {
      recommendations.push('Focus on developing consistent study routines');
    }
    
    return recommendations;
  }

  generateStudyHabitRecommendations(riskScore, factors) {
    const recommendations = [];
    
    if (factors.includes('Insufficient weekly study time')) {
      recommendations.push('Increase weekly study time to at least 10-15 hours');
      recommendations.push('Create a structured study schedule');
    }
    
    if (factors.includes('Poor study schedule consistency')) {
      recommendations.push('Establish daily study habits at consistent times');
      recommendations.push('Use calendar blocking for study sessions');
    }
    
    if (factors.includes('Very short study sessions')) {
      recommendations.push('Aim for 25-50 minute focused study blocks');
      recommendations.push('Use Pomodoro technique for sustained focus');
    }
    
    return recommendations;
  }

  generateEngagementRecommendations(riskScore, factors) {
    const recommendations = [];
    
    if (factors.includes('Low assignment engagement')) {
      recommendations.push('Break large assignments into smaller, manageable tasks');
      recommendations.push('Set specific deadlines for assignment milestones');
    }
    
    if (factors.includes('Low study session engagement')) {
      recommendations.push('Experiment with different study environments');
      recommendations.push('Use active learning techniques (summarizing, teaching, etc.)');
    }
    
    return recommendations;
  }

  generateDeadlineRecommendations(overdue, urgent, near) {
    const recommendations = [];
    
    if (overdue.length > 0) {
      recommendations.push('Prioritize completing overdue assignments immediately');
      recommendations.push('Contact instructors about late submission policies');
    }
    
    if (urgent.length > 0) {
      recommendations.push('Focus all available time on urgent deadlines');
      recommendations.push('Consider seeking extension if overwhelmed');
    }
    
    if (near.length > 2) {
      recommendations.push('Create detailed weekly schedule for upcoming deadlines');
      recommendations.push('Start working on assignments well before due dates');
    }
    
    return recommendations;
  }

  generateConsistencyRecommendations(riskScore, factors) {
    const recommendations = [];
    
    if (factors.includes('Very infrequent study sessions')) {
      recommendations.push('Commit to studying at least 4-5 days per week');
      recommendations.push('Start with shorter, more frequent sessions');
    }
    
    if (factors.includes('Highly variable study durations')) {
      recommendations.push('Standardize study session lengths (e.g., 30-45 minutes)');
      recommendations.push('Plan study time in advance');
    }
    
    return recommendations;
  }

  generateProgressionRecommendations(riskScore, factors, strugglingSubjects) {
    const recommendations = [];
    
    if (factors.includes('Low assignment completion rate')) {
      recommendations.push('Focus on completing assignments before starting new ones');
      recommendations.push('Break down large assignments into smaller tasks');
    }
    
    if (strugglingSubjects.length > 0) {
      recommendations.push(`Allocate extra study time to: ${strugglingSubjects.map(s => s.subject).join(', ')}`);
      recommendations.push('Seek subject-specific tutoring or study groups');
    }
    
    return recommendations;
  }

  // Additional helper methods

  getInterventionsForRiskType(riskType, risk) {
    const interventions = [];
    
    switch (riskType) {
      case 'grade':
        if (risk.level === 'critical') {
          interventions.push({
            type: 'academic_support',
            priority: 'urgent',
            title: 'Emergency Academic Support',
            description: 'Critical grade performance requires immediate intervention',
            actions: ['Contact academic advisor', 'Arrange intensive tutoring', 'Consider course modifications'],
            timeframe: 'immediate'
          });
        }
        break;
        
      case 'deadline':
        if (risk.metrics.overdueCount > 0) {
          interventions.push({
            type: 'deadline_management',
            priority: 'urgent',
            title: 'Overdue Assignment Recovery',
            description: 'Address overdue assignments and prevent future deadline issues',
            actions: ['Complete overdue assignments', 'Implement deadline tracking system', 'Negotiate extensions if needed'],
            timeframe: 'immediate'
          });
        }
        break;
        
      // Add more risk type specific interventions...
    }
    
    return interventions;
  }

  prioritizeAndDeduplicateInterventions(interventions) {
    // Remove duplicates and prioritize
    const unique = interventions.filter((intervention, index, self) => 
      index === self.findIndex(i => i.title === intervention.title)
    );
    
    return unique.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  prioritizeRecommendations(interventions, riskLevel) {
    return interventions.slice(0, riskLevel === 'critical' ? 8 : riskLevel === 'high' ? 6 : 4);
  }

  getRiskDescription(level, score) {
    switch (level) {
      case 'critical':
        return 'Severe academic risk requiring immediate intervention and support.';
      case 'high':
        return 'Significant academic concerns that need prompt attention and action.';
      case 'medium':
        return 'Moderate academic risk that should be monitored and addressed.';
      default:
        return 'Low academic risk with room for improvement and optimization.';
    }
  }

  determineActionRequired(level, criticalFactors, highRiskFactors) {
    if (level === 'critical' || criticalFactors > 0) {
      return 'immediate_intervention';
    } else if (level === 'high' || highRiskFactors > 1) {
      return 'prompt_action';
    } else if (level === 'medium') {
      return 'monitoring_and_adjustment';
    }
    return 'continuous_improvement';
  }

  getFallbackRiskInsights() {
    return {
      riskAnalysis: 'Academic risk assessment completed but detailed AI insights are currently unavailable.',
      rootCauses: ['Insufficient data for detailed analysis'],
      interventionPriorities: ['Monitor study patterns', 'Maintain consistent habits'],
      successStrategies: ['Establish regular study schedule', 'Track progress consistently'],
      timelineRecommendations: {
        immediate: ['Review current study habits'],
        shortTerm: ['Establish consistent routines'],
        longTerm: ['Monitor and adjust strategies']
      },
      confidence: 0.6,
      generatedAt: new Date(),
      model: 'fallback'
    };
  }
}

module.exports = new RiskAssessmentService();
