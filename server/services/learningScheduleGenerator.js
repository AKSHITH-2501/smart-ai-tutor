const { GoogleGenerativeAI } = require('@google/generative-ai');
const Assignment = require('../models/Assignment');
const Subject = require('../models/Subject');
const StudySession = require('../models/StudySession');
const PerformanceMetrics = require('../models/PerformanceMetrics');
const AcademicAnalyticsService = require('./academicAnalyticsService');
const LearningPatternService = require('./learningPatternService');
const RiskAssessmentService = require('./riskAssessmentService');

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);

class LearningScheduleGenerator {
  
  /**
   * 🎯 Generate Personalized Learning Schedule
   * Creates optimized study schedules based on learning patterns, deadlines, and performance data
   */
  async generateSchedule(userId, options = {}) {
    try {
      const {
        timeFrame = 'week', // week, month, semester
        includeBreaks = true,
        maxHoursPerDay = 8,
        preferredStartTime = 9,
        preferredEndTime = 22,
        includeWeekends = true,
        prioritizeRisk = true,
        includeAI = true
      } = options;

      // Gather comprehensive data for scheduling
      const scheduleData = await this.gatherSchedulingData(userId, timeFrame);
      
      // Analyze learning patterns for optimization
      const learningPatterns = await LearningPatternService.detectLearningStyle(userId);
      
      // Assess academic risks for prioritization
      const riskAssessment = await RiskAssessmentService.assessAcademicRisk(userId);
      
      // Generate schedule framework
      const scheduleFramework = await this.createScheduleFramework(timeFrame, {
        maxHoursPerDay,
        preferredStartTime,
        preferredEndTime,
        includeWeekends
      });
      
      // Prioritize and allocate study sessions
      const prioritizedTasks = await this.prioritizeTasks(scheduleData, riskAssessment, prioritizeRisk);
      
      // Optimize schedule based on learning patterns
      const optimizedSchedule = await this.optimizeSchedule(
        scheduleFramework, 
        prioritizedTasks, 
        learningPatterns,
        { includeBreaks, maxHoursPerDay }
      );
      
      // Add AI-powered enhancements
      let aiEnhancements = null;
      if (includeAI) {
        aiEnhancements = await this.generateAIScheduleEnhancements(
          optimizedSchedule, 
          learningPatterns, 
          scheduleData
        );
      }
      
      // Generate schedule recommendations
      const recommendations = await this.generateScheduleRecommendations(
        optimizedSchedule, 
        learningPatterns, 
        riskAssessment
      );

      return {
        userId,
        generatedAt: new Date(),
        timeFrame,
        schedule: optimizedSchedule,
        learningPatterns: {
          chronotype: learningPatterns.learningStyle.profile.chronotype,
          optimalSessionLength: learningPatterns.learningStyle.profile.optimalSessionLength,
          peakHours: learningPatterns.patterns.timePreferences.peakHours
        },
        prioritization: {
          highPriorityTasks: prioritizedTasks.filter(t => t.priority === 'high').length,
          riskBasedAdjustments: prioritizeRisk
        },
        aiEnhancements,
        recommendations,
        metadata: {
          totalStudyHours: this.calculateTotalStudyHours(optimizedSchedule),
          subjectDistribution: this.calculateSubjectDistribution(optimizedSchedule),
          scheduleEfficiency: this.calculateScheduleEfficiency(optimizedSchedule, learningPatterns)
        }
      };

    } catch (error) {
      console.error('❌ Schedule Generation Error:', error);
      throw new Error('Failed to generate learning schedule');
    }
  }

  /**
   * 📊 Gather Comprehensive Scheduling Data
   */
  async gatherSchedulingData(userId, timeFrame) {
    try {
      const now = new Date();
      let endDate = new Date();
      
      // Determine date range based on timeFrame
      switch (timeFrame) {
        case 'week':
          endDate.setDate(now.getDate() + 7);
          break;
        case 'month':
          endDate.setMonth(now.getMonth() + 1);
          break;
        case 'semester':
          endDate.setMonth(now.getMonth() + 4);
          break;
      }

      // Get all active subjects
      const subjects = await Subject.find({
        createdBy: userId,
        isActive: true
      }).lean();

      // Get upcoming assignments and deadlines
      const upcomingAssignments = await Assignment.find({
        student: userId,
        dueDate: { $gte: now, $lte: endDate },
        status: { $ne: 'completed' }
      })
      .populate('subject', 'name code category difficulty weightage')
      .sort({ dueDate: 1 })
      .lean();

      // Get overdue assignments
      const overdueAssignments = await Assignment.find({
        student: userId,
        dueDate: { $lt: now },
        status: { $ne: 'completed' }
      })
      .populate('subject', 'name code category difficulty weightage')
      .lean();

      // Get recent study sessions for pattern analysis
      const recentSessions = await StudySession.find({
        student: userId,
        startTime: { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) }
      })
      .populate('subject', 'name code category')
      .lean();

      // Get performance metrics
      const performanceMetrics = await PerformanceMetrics.find({
        student: userId
      })
      .populate('subject', 'name code category')
      .lean();

      // Calculate subject priorities based on performance and workload
      const subjectPriorities = await this.calculateSubjectPriorities(
        subjects, 
        upcomingAssignments, 
        performanceMetrics
      );

      return {
        timeFrame: {
          startDate: now,
          endDate,
          duration: Math.ceil((endDate - now) / (1000 * 60 * 60 * 24))
        },
        subjects,
        assignments: {
          upcoming: upcomingAssignments,
          overdue: overdueAssignments
        },
        recentSessions,
        performanceMetrics,
        subjectPriorities
      };

    } catch (error) {
      console.error('❌ Scheduling Data Gathering Error:', error);
      throw new Error('Failed to gather scheduling data');
    }
  }

  /**
   * 📅 Create Schedule Framework
   */
  async createScheduleFramework(timeFrame, preferences) {
    const { maxHoursPerDay, preferredStartTime, preferredEndTime, includeWeekends } = preferences;
    const framework = [];
    
    const startDate = new Date();
    let duration;
    
    switch (timeFrame) {
      case 'week':
        duration = 7;
        break;
      case 'month':
        duration = 30;
        break;
      case 'semester':
        duration = 120;
        break;
      default:
        duration = 7;
    }

    for (let i = 0; i < duration; i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dayOfWeek = date.getDay();
      
      // Skip weekends if not included
      if (!includeWeekends && (dayOfWeek === 0 || dayOfWeek === 6)) {
        continue;
      }

      // Create time slots for the day
      const daySchedule = {
        date: date.toISOString().split('T')[0],
        dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek],
        timeSlots: this.generateTimeSlots(preferredStartTime, preferredEndTime),
        maxHours: maxHoursPerDay,
        allocatedHours: 0,
        sessions: []
      };

      framework.push(daySchedule);
    }

    return framework;
  }

  /**
   * 🎯 Prioritize Tasks for Scheduling
   */
  async prioritizeTasks(scheduleData, riskAssessment, prioritizeRisk) {
    const tasks = [];
    const { assignments, subjects, subjectPriorities } = scheduleData;

    // Add overdue assignments (highest priority)
    assignments.overdue.forEach(assignment => {
      tasks.push({
        type: 'assignment',
        id: assignment._id,
        title: assignment.title,
        subject: assignment.subject,
        dueDate: new Date(assignment.dueDate),
        estimatedTime: this.estimateAssignmentTime(assignment),
        priority: 'critical',
        urgency: 'immediate',
        riskFactor: 1.0,
        description: `Overdue: ${assignment.title}`
      });
    });

    // Add upcoming assignments
    assignments.upcoming.forEach(assignment => {
      const daysUntilDue = Math.ceil((new Date(assignment.dueDate) - new Date()) / (1000 * 60 * 60 * 24));
      const priority = this.calculateAssignmentPriority(assignment, daysUntilDue);
      const urgency = this.calculateAssignmentUrgency(daysUntilDue);

      tasks.push({
        type: 'assignment',
        id: assignment._id,
        title: assignment.title,
        subject: assignment.subject,
        dueDate: new Date(assignment.dueDate),
        estimatedTime: this.estimateAssignmentTime(assignment),
        priority,
        urgency,
        riskFactor: this.calculateRiskFactor(assignment, riskAssessment),
        description: `Due: ${assignment.dueDate.toDateString()}`
      });
    });

    // Add regular study sessions for each subject
    subjects.forEach(subject => {
      const subjectPriority = subjectPriorities[subject._id] || { priority: 'medium', weeklyHours: 2 };
      
      // Calculate weekly study sessions needed
      const sessionsPerWeek = Math.ceil(subjectPriority.weeklyHours / 1.5); // Assuming 1.5h average sessions
      
      for (let week = 0; week < (scheduleData.timeFrame.duration / 7); week++) {
        for (let session = 0; session < sessionsPerWeek; session++) {
          tasks.push({
            type: 'study_session',
            id: `${subject._id}_week${week}_session${session}`,
            title: `${subject.name} Study Session`,
            subject: {
              _id: subject._id,
              name: subject.name,
              code: subject.code,
              category: subject.category
            },
            estimatedTime: 90, // 1.5 hours default
            priority: subjectPriority.priority,
            urgency: 'flexible',
            riskFactor: this.calculateSubjectRiskFactor(subject, riskAssessment),
            description: `Regular study session for ${subject.name}`,
            flexible: true
          });
        }
      }
    });

    // Add review sessions before major deadlines
    assignments.upcoming
      .filter(assignment => assignment.type === 'exam' || assignment.type === 'test')
      .forEach(assignment => {
        const reviewDate = new Date(assignment.dueDate.getTime() - 3 * 24 * 60 * 60 * 1000); // 3 days before
        if (reviewDate > new Date()) {
          tasks.push({
            type: 'review_session',
            id: `review_${assignment._id}`,
            title: `Review for ${assignment.title}`,
            subject: assignment.subject,
            targetDate: reviewDate,
            estimatedTime: 120, // 2 hours
            priority: 'high',
            urgency: 'scheduled',
            riskFactor: 0.8,
            description: `Review session preparing for ${assignment.title}`
          });
        }
      });

    // Sort tasks by priority and risk factors
    return this.sortTasksByPriority(tasks, prioritizeRisk);
  }

  /**
   * ⚡ Optimize Schedule Based on Learning Patterns
   */
  async optimizeSchedule(scheduleFramework, prioritizedTasks, learningPatterns, options) {
    const { includeBreaks, maxHoursPerDay } = options;
    const optimizedSchedule = JSON.parse(JSON.stringify(scheduleFramework)); // Deep copy
    
    // Extract learning preferences
    const peakHours = learningPatterns.patterns.timePreferences.peakHours || [];
    const chronotype = learningPatterns.learningStyle.profile.chronotype;
    const optimalSessionLength = this.parseSessionLength(
      learningPatterns.learningStyle.profile.optimalSessionLength
    );

    // Allocate tasks to optimal time slots
    for (const task of prioritizedTasks) {
      const allocated = await this.allocateTaskToSchedule(
        task, 
        optimizedSchedule, 
        { peakHours, chronotype, optimalSessionLength, includeBreaks }
      );
      
      if (!allocated && task.priority === 'critical') {
        // Force allocation for critical tasks
        await this.forceAllocateTask(task, optimizedSchedule);
      }
    }

    // Add breaks between sessions
    if (includeBreaks) {
      this.addBreaksToSchedule(optimizedSchedule);
    }

    // Balance daily workload
    this.balanceDailyWorkload(optimizedSchedule, maxHoursPerDay);

    // Add buffer time for unexpected tasks
    this.addBufferTime(optimizedSchedule);

    return optimizedSchedule;
  }

  /**
   * 🤖 Generate AI-Powered Schedule Enhancements
   */
  async generateAIScheduleEnhancements(schedule, learningPatterns, scheduleData) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const scheduleAnalysis = this.analyzeScheduleForAI(schedule);
      
      const prompt = `
      As an AI Learning Schedule Optimizer, analyze this student's generated schedule and provide enhancements:

      SCHEDULE ANALYSIS:
      - Total Study Hours: ${scheduleAnalysis.totalHours}
      - Daily Average: ${scheduleAnalysis.dailyAverage} hours
      - Subject Distribution: ${JSON.stringify(scheduleAnalysis.subjectDistribution)}
      - High Priority Tasks: ${scheduleAnalysis.highPriorityTasks}
      - Peak Hour Utilization: ${scheduleAnalysis.peakHourUtilization}%

      LEARNING PROFILE:
      - Chronotype: ${learningPatterns.learningStyle.profile.chronotype}
      - Optimal Session Length: ${learningPatterns.learningStyle.profile.optimalSessionLength}
      - Peak Performance Hours: ${learningPatterns.patterns.timePreferences.peakHours.join(', ')}

      UPCOMING DEADLINES:
      ${scheduleData.assignments.upcoming.slice(0, 5).map(a => 
        `- ${a.title} (${a.subject.name}): ${new Date(a.dueDate).toDateString()}`
      ).join('\n')}

      Please provide:
      1. **Schedule Optimization Tips** (3-4 specific improvements for this schedule)
      2. **Time Management Strategies** (Techniques tailored to this student's patterns)
      3. **Productivity Boosters** (Ways to maximize effectiveness during study sessions)
      4. **Balance Recommendations** (Suggestions for maintaining work-life balance)
      5. **Emergency Adjustments** (Contingency plans for when schedule gets disrupted)

      Format as JSON: {
        "optimizationTips": ["tip1", "tip2", ...],
        "timeManagementStrategies": ["strategy1", "strategy2", ...],
        "productivityBoosters": ["booster1", "booster2", ...],
        "balanceRecommendations": ["rec1", "rec2", ...],
        "emergencyAdjustments": ["adjustment1", "adjustment2", ...]
      }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      try {
        const enhancements = JSON.parse(text);
        return {
          ...enhancements,
          confidence: 0.85,
          generatedAt: new Date(),
          model: 'gemini-1.5-flash'
        };
      } catch (parseError) {
        console.error('❌ AI Schedule Enhancements Parse Error:', parseError);
        return this.getFallbackScheduleEnhancements();
      }

    } catch (error) {
      console.error('❌ AI Schedule Enhancements Error:', error);
      return this.getFallbackScheduleEnhancements();
    }
  }

  /**
   * 💡 Generate Schedule Recommendations
   */
  async generateScheduleRecommendations(schedule, learningPatterns, riskAssessment) {
    const recommendations = [];
    
    // Analyze schedule characteristics
    const totalHours = this.calculateTotalStudyHours(schedule);
    const dailyAverage = totalHours / schedule.length;
    const peakHourUsage = this.calculatePeakHourUsage(schedule, learningPatterns.patterns.timePreferences.peakHours);
    
    // Time-based recommendations
    if (dailyAverage > 6) {
      recommendations.push({
        type: 'workload',
        priority: 'high',
        title: 'High Daily Workload Warning',
        message: `Average ${dailyAverage.toFixed(1)} hours/day may lead to burnout. Consider redistributing tasks.`,
        actions: ['Spread tasks across more days', 'Prioritize most important assignments', 'Consider seeking deadline extensions']
      });
    } else if (dailyAverage < 2) {
      recommendations.push({
        type: 'engagement',
        priority: 'medium',
        title: 'Increase Study Time',
        message: `Current schedule averages ${dailyAverage.toFixed(1)} hours/day. Consider increasing study time for better outcomes.`,
        actions: ['Add more regular study sessions', 'Extend existing session durations', 'Include additional review time']
      });
    }

    // Peak hour optimization
    if (peakHourUsage < 60) {
      recommendations.push({
        type: 'optimization',
        priority: 'medium',
        title: 'Optimize Peak Hour Usage',
        message: `You're only using ${peakHourUsage}% of your peak performance hours. Schedule more challenging tasks during these times.`,
        actions: ['Move difficult subjects to peak hours', 'Schedule important assignments during high-energy times', 'Use off-peak hours for easier tasks']
      });
    }

    // Risk-based recommendations
    if (riskAssessment.overallRisk.level === 'high' || riskAssessment.overallRisk.level === 'critical') {
      recommendations.push({
        type: 'risk_mitigation',
        priority: 'urgent',
        title: 'Academic Risk Mitigation',
        message: 'Your schedule should prioritize addressing academic risk factors.',
        actions: [
          'Allocate extra time to struggling subjects',
          'Schedule tutoring or help sessions',
          'Focus on overdue assignments first',
          'Consider reducing extracurricular activities temporarily'
        ]
      });
    }

    // Learning pattern recommendations
    const chronotype = learningPatterns.learningStyle.profile.chronotype;
    if (chronotype === 'early_bird') {
      recommendations.push({
        type: 'chronotype',
        priority: 'medium',
        title: 'Early Bird Optimization',
        message: 'As an early bird, maximize your morning productivity.',
        actions: ['Schedule most challenging tasks in the morning', 'Use afternoons for lighter review work', 'Maintain consistent sleep schedule']
      });
    } else if (chronotype === 'night_owl') {
      recommendations.push({
        type: 'chronotype',
        priority: 'medium',
        title: 'Night Owl Optimization',
        message: 'Optimize your evening study sessions for peak performance.',
        actions: ['Save demanding work for evening hours', 'Use mornings for administrative tasks', 'Ensure adequate sleep despite late study times']
      });
    }

    // Break and recovery recommendations
    const hasAdequateBreaks = this.analyzeBreakAdequacy(schedule);
    if (!hasAdequateBreaks) {
      recommendations.push({
        type: 'wellbeing',
        priority: 'medium',
        title: 'Add Recovery Time',
        message: 'Your schedule lacks adequate breaks and recovery time.',
        actions: ['Add 15-minute breaks between study sessions', 'Schedule longer breaks after intensive study periods', 'Include time for physical activity and relaxation']
      });
    }

    return recommendations.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  // Helper Methods for Schedule Generation

  generateTimeSlots(startHour, endHour) {
    const slots = [];
    for (let hour = startHour; hour < endHour; hour++) {
      slots.push({
        startTime: `${hour.toString().padStart(2, '0')}:00`,
        endTime: `${(hour + 1).toString().padStart(2, '0')}:00`,
        duration: 60, // minutes
        allocated: false,
        task: null
      });
    }
    return slots;
  }

  calculateSubjectPriorities(subjects, assignments, performanceMetrics) {
    const priorities = {};
    
    subjects.forEach(subject => {
      const subjectAssignments = assignments.filter(a => 
        a.subject && a.subject._id.toString() === subject._id.toString()
      );
      
      const performance = performanceMetrics.find(pm => 
        pm.subject && pm.subject._id.toString() === subject._id.toString()
      );
      
      // Calculate priority based on multiple factors
      let priorityScore = 0;
      let weeklyHours = 2; // Default
      
      // Factor 1: Upcoming assignments
      priorityScore += subjectAssignments.length * 10;
      
      // Factor 2: Subject difficulty/weightage
      priorityScore += (subject.difficulty || 3) * 5;
      priorityScore += (subject.weightage || 3) * 5;
      
      // Factor 3: Performance (lower performance = higher priority)
      if (performance) {
        const avgGrade = performance.assignmentHistory.length > 0
          ? performance.assignmentHistory.reduce((sum, ah) => sum + (ah.score / ah.maxScore * 100), 0) / performance.assignmentHistory.length
          : 75;
        if (avgGrade < 70) priorityScore += 20;
        else if (avgGrade < 80) priorityScore += 10;
      }
      
      // Calculate weekly hours based on priority
      if (priorityScore >= 50) {
        weeklyHours = 4;
      } else if (priorityScore >= 30) {
        weeklyHours = 3;
      }
      
      // Determine priority level
      let priority = 'medium';
      if (priorityScore >= 40) priority = 'high';
      else if (priorityScore <= 15) priority = 'low';
      
      priorities[subject._id] = {
        priority,
        weeklyHours,
        score: priorityScore
      };
    });
    
    return priorities;
  }

  estimateAssignmentTime(assignment) {
    // Estimate time based on assignment type and complexity
    const baseTime = {
      'homework': 60,
      'quiz': 30,
      'test': 120,
      'project': 300,
      'exam': 180,
      'assignment': 90
    };
    
    const assignmentType = assignment.type || 'assignment';
    let estimatedTime = baseTime[assignmentType] || 90;
    
    // Adjust based on progress
    if (assignment.progress && assignment.progress.completionPercentage > 0) {
      const remainingWork = (100 - assignment.progress.completionPercentage) / 100;
      estimatedTime = Math.ceil(estimatedTime * remainingWork);
    }
    
    return Math.max(15, estimatedTime); // Minimum 15 minutes
  }

  calculateAssignmentPriority(assignment, daysUntilDue) {
    if (daysUntilDue <= 1) return 'critical';
    if (daysUntilDue <= 3) return 'high';
    if (daysUntilDue <= 7) return 'medium';
    return 'low';
  }

  calculateAssignmentUrgency(daysUntilDue) {
    if (daysUntilDue <= 1) return 'immediate';
    if (daysUntilDue <= 3) return 'urgent';
    if (daysUntilDue <= 7) return 'soon';
    return 'flexible';
  }

  calculateRiskFactor(assignment, riskAssessment) {
    // Higher risk factor for subjects that are struggling
    const subjectRisks = riskAssessment.riskFactors || {};
    let riskFactor = 0.5; // Default
    
    // Check if this subject appears in risk factors
    Object.values(subjectRisks).forEach(risk => {
      if (risk.factors && risk.factors.some(factor => 
        factor.includes(assignment.subject?.name)
      )) {
        riskFactor += 0.3;
      }
    });
    
    return Math.min(1.0, riskFactor);
  }

  calculateSubjectRiskFactor(subject, riskAssessment) {
    // Similar to assignment risk factor but for general subject study
    const subjectRisks = riskAssessment.riskFactors || {};
    let riskFactor = 0.3; // Lower base for regular study
    
    Object.values(subjectRisks).forEach(risk => {
      if (risk.factors && risk.factors.some(factor => 
        factor.includes(subject.name)
      )) {
        riskFactor += 0.2;
      }
    });
    
    return Math.min(1.0, riskFactor);
  }

  sortTasksByPriority(tasks, prioritizeRisk) {
    return tasks.sort((a, b) => {
      // Priority order
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      
      if (priorityDiff !== 0) return priorityDiff;
      
      // If prioritizing risk, use risk factor
      if (prioritizeRisk) {
        const riskDiff = b.riskFactor - a.riskFactor;
        if (Math.abs(riskDiff) > 0.1) return riskDiff;
      }
      
      // Finally, sort by due date if applicable
      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate) - new Date(b.dueDate);
      }
      
      return 0;
    });
  }

  parseSessionLength(sessionLength) {
    const lengthMap = {
      'short': 30,
      'medium': 60,
      'long': 90,
      'extended': 120
    };
    return lengthMap[sessionLength] || 60;
  }

  async allocateTaskToSchedule(task, schedule, preferences) {
    const { peakHours, chronotype, optimalSessionLength } = preferences;
    
    // Find best time slots for this task
    for (const day of schedule) {
      // Skip if day is already full
      if (day.allocatedHours >= day.maxHours) continue;
      
      // Find optimal time slots
      const suitableSlots = this.findSuitableTimeSlots(
        day, 
        task, 
        { peakHours, chronotype, optimalSessionLength }
      );
      
      if (suitableSlots.length > 0) {
        // Allocate to best slot
        const bestSlot = suitableSlots[0];
        this.allocateTaskToSlot(task, day, bestSlot);
        return true;
      }
    }
    
    return false; // Could not allocate
  }

  findSuitableTimeSlots(day, task, preferences) {
    const { peakHours, chronotype } = preferences;
    const availableSlots = day.timeSlots.filter(slot => !slot.allocated);
    
    // Score each slot based on preferences
    const scoredSlots = availableSlots.map(slot => {
      let score = 0;
      const hour = parseInt(slot.startTime.split(':')[0]);
      
      // Peak hour bonus
      if (peakHours.includes(hour)) {
        score += task.priority === 'critical' ? 30 : 20;
      }
      
      // Chronotype matching
      if (chronotype === 'early_bird' && hour < 12) score += 15;
      else if (chronotype === 'night_owl' && hour >= 18) score += 15;
      else if (chronotype === 'intermediate' && hour >= 10 && hour <= 16) score += 10;
      
      // Task urgency matching
      if (task.urgency === 'immediate' && peakHours.includes(hour)) score += 25;
      
      return { slot, score };
    });
    
    // Sort by score and return slots
    return scoredSlots
      .sort((a, b) => b.score - a.score)
      .map(item => item.slot);
  }

  allocateTaskToSlot(task, day, slot) {
    const duration = Math.min(task.estimatedTime, 120); // Max 2 hours per slot
    
    slot.allocated = true;
    slot.task = {
      id: task.id,
      title: task.title,
      type: task.type,
      subject: task.subject,
      duration: duration,
      priority: task.priority,
      urgency: task.urgency,
      description: task.description
    };
    
    day.allocatedHours += duration / 60;
    day.sessions.push(slot.task);
    
    // Update task remaining time
    task.estimatedTime -= duration;
  }

  async forceAllocateTask(task, schedule) {
    // Find day with least allocation
    const availableDay = schedule
      .filter(day => day.allocatedHours < day.maxHours)
      .sort((a, b) => a.allocatedHours - b.allocatedHours)[0];
    
    if (availableDay) {
      const freeSlot = availableDay.timeSlots.find(slot => !slot.allocated);
      if (freeSlot) {
        this.allocateTaskToSlot(task, availableDay, freeSlot);
      }
    }
  }

  addBreaksToSchedule(schedule) {
    schedule.forEach(day => {
      const sessions = day.sessions.sort((a, b) => 
        a.startTime?.localeCompare(b.startTime) || 0
      );
      
      // Add breaks between consecutive sessions
      for (let i = 0; i < sessions.length - 1; i++) {
        const currentSession = sessions[i];
        const nextSession = sessions[i + 1];
        
        // Add 15-minute break between sessions longer than 1 hour
        if (currentSession.duration >= 60 && nextSession.duration >= 60) {
          day.sessions.push({
            id: `break_${i}`,
            title: 'Break',
            type: 'break',
            duration: 15,
            priority: 'low',
            description: 'Rest and recovery time'
          });
        }
      }
    });
  }

  balanceDailyWorkload(schedule, maxHoursPerDay) {
    // Redistribute tasks if some days are overloaded
    const overloadedDays = schedule.filter(day => day.allocatedHours > maxHoursPerDay);
    const underloadedDays = schedule.filter(day => day.allocatedHours < maxHoursPerDay * 0.7);
    
    overloadedDays.forEach(overloaded => {
      const excessHours = overloaded.allocatedHours - maxHoursPerDay;
      const flexibleTasks = overloaded.sessions.filter(session => 
        session.type === 'study_session' && session.priority !== 'critical'
      );
      
      // Move flexible tasks to underloaded days
      flexibleTasks.forEach(task => {
        if (excessHours > 0 && underloadedDays.length > 0) {
          const targetDay = underloadedDays[0];
          if (targetDay.allocatedHours + (task.duration / 60) <= maxHoursPerDay) {
            // Move task
            overloaded.sessions = overloaded.sessions.filter(s => s.id !== task.id);
            overloaded.allocatedHours -= task.duration / 60;
            
            targetDay.sessions.push(task);
            targetDay.allocatedHours += task.duration / 60;
          }
        }
      });
    });
  }

  addBufferTime(schedule) {
    schedule.forEach(day => {
      if (day.allocatedHours < day.maxHours - 1) {
        day.sessions.push({
          id: `buffer_${day.date}`,
          title: 'Buffer Time',
          type: 'buffer',
          duration: 60,
          priority: 'low',
          description: 'Flexible time for unexpected tasks or extended study'
        });
        day.allocatedHours += 1;
      }
    });
  }

  // Analysis and calculation methods

  calculateTotalStudyHours(schedule) {
    return schedule.reduce((total, day) => {
      const studyHours = day.sessions
        .filter(session => session.type !== 'break' && session.type !== 'buffer')
        .reduce((sum, session) => sum + (session.duration / 60), 0);
      return total + studyHours;
    }, 0);
  }

  calculateSubjectDistribution(schedule) {
    const distribution = {};
    
    schedule.forEach(day => {
      day.sessions.forEach(session => {
        if (session.subject && session.type !== 'break' && session.type !== 'buffer') {
          const subjectName = session.subject.name;
          distribution[subjectName] = (distribution[subjectName] || 0) + (session.duration / 60);
        }
      });
    });
    
    return distribution;
  }

  calculateScheduleEfficiency(schedule, learningPatterns) {
    let efficiency = 0;
    const peakHours = learningPatterns.patterns.timePreferences.peakHours || [];
    let totalSessions = 0;
    let peakHourSessions = 0;
    
    schedule.forEach(day => {
      day.sessions.forEach(session => {
        if (session.type !== 'break' && session.type !== 'buffer') {
          totalSessions++;
          const hour = parseInt(session.startTime?.split(':')[0] || '12');
          if (peakHours.includes(hour)) {
            peakHourSessions++;
          }
        }
      });
    });
    
    efficiency = totalSessions > 0 ? (peakHourSessions / totalSessions) * 100 : 0;
    return Math.round(efficiency);
  }

  calculatePeakHourUsage(schedule, peakHours) {
    let peakHourUsed = 0;
    let totalPeakHours = 0;
    
    schedule.forEach(day => {
      peakHours.forEach(hour => {
        totalPeakHours++;
        const slot = day.timeSlots.find(slot => 
          parseInt(slot.startTime.split(':')[0]) === hour
        );
        if (slot && slot.allocated && slot.task.type !== 'break') {
          peakHourUsed++;
        }
      });
    });
    
    return totalPeakHours > 0 ? Math.round((peakHourUsed / totalPeakHours) * 100) : 0;
  }

  analyzeScheduleForAI(schedule) {
    const totalHours = this.calculateTotalStudyHours(schedule);
    const dailyAverage = totalHours / schedule.length;
    const subjectDistribution = this.calculateSubjectDistribution(schedule);
    
    let highPriorityTasks = 0;
    let peakHourSessions = 0;
    let totalSessions = 0;
    
    schedule.forEach(day => {
      day.sessions.forEach(session => {
        if (session.type !== 'break' && session.type !== 'buffer') {
          totalSessions++;
          if (session.priority === 'high' || session.priority === 'critical') {
            highPriorityTasks++;
          }
        }
      });
    });
    
    return {
      totalHours: Math.round(totalHours * 10) / 10,
      dailyAverage: Math.round(dailyAverage * 10) / 10,
      subjectDistribution,
      highPriorityTasks,
      peakHourUtilization: peakHourSessions > 0 ? Math.round((peakHourSessions / totalSessions) * 100) : 0
    };
  }

  analyzeBreakAdequacy(schedule) {
    let totalStudyTime = 0;
    let totalBreakTime = 0;
    
    schedule.forEach(day => {
      day.sessions.forEach(session => {
        if (session.type === 'break') {
          totalBreakTime += session.duration;
        } else if (session.type !== 'buffer') {
          totalStudyTime += session.duration;
        }
      });
    });
    
    // Adequate breaks: at least 15% of study time
    const breakRatio = totalStudyTime > 0 ? totalBreakTime / totalStudyTime : 0;
    return breakRatio >= 0.15;
  }

  getFallbackScheduleEnhancements() {
    return {
      optimizationTips: [
        'Review your schedule weekly and adjust as needed',
        'Focus on high-priority tasks during your peak energy hours',
        'Use active learning techniques during study sessions'
      ],
      timeManagementStrategies: [
        'Use time-blocking to dedicate specific hours to specific subjects',
        'Set realistic daily goals and track your progress',
        'Prepare study materials in advance to maximize session efficiency'
      ],
      productivityBoosters: [
        'Eliminate distractions during scheduled study time',
        'Use the Pomodoro technique for sustained focus',
        'Take regular breaks to maintain concentration'
      ],
      balanceRecommendations: [
        'Include time for physical activity and relaxation',
        'Maintain consistent sleep schedule',
        'Schedule social activities to avoid isolation'
      ],
      emergencyAdjustments: [
        'Identify which tasks can be postponed if urgent issues arise',
        'Have backup study locations ready',
        'Maintain a list of flexible time slots for rescheduling'
      ],
      confidence: 0.7,
      generatedAt: new Date(),
      model: 'fallback'
    };
  }
}

module.exports = new LearningScheduleGenerator();
