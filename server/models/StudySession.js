const mongoose = require('mongoose');

const studySessionSchema = new mongoose.Schema({
  // Basic Information
  title: {
    type: String,
    trim: true,
    default: 'Study Session'
  },
  description: {
    type: String,
    trim: true
  },
  
  // Subject and Assignment Association
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  assignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assignment'
  },
  
  // Time Tracking
  startTime: {
    type: Date,
    required: true,
    default: Date.now
  },
  endTime: Date,
  plannedDuration: {
    type: Number, // in minutes
    default: 60
  },
  actualDuration: {
    type: Number, // in minutes
    default: 0
  },
  breaksTaken: [{
    startTime: Date,
    endTime: Date,
    duration: Number, // in minutes
    reason: {
      type: String,
      enum: ['short-break', 'long-break', 'interruption', 'distraction', 'other']
    }
  }],
  
  // Study Configuration
  studyType: {
    type: String,
    enum: ['focused-study', 'revision', 'practice', 'research', 'assignment-work', 'exam-prep', 'homework'],
    required: true
  },
  studyMethod: {
    type: String,
    enum: ['reading', 'note-taking', 'practice-problems', 'video-learning', 'discussion', 'flashcards', 'mind-mapping'],
    required: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  
  // Study Environment
  environment: {
    location: {
      type: String,
      enum: ['home', 'library', 'cafe', 'school', 'online', 'other']
    },
    distractions: [{
      type: String,
      enum: ['phone', 'social-media', 'noise', 'people', 'notifications', 'other']
    }],
    mood: {
      before: {
        type: String,
        enum: ['motivated', 'tired', 'stressed', 'confident', 'anxious', 'neutral']
      },
      after: {
        type: String,
        enum: ['accomplished', 'frustrated', 'tired', 'confident', 'confused', 'satisfied']
      }
    }
  },
  
  // Productivity Metrics
  productivity: {
    focusLevel: {
      type: Number, // 1-10 scale
      min: 1,
      max: 10
    },
    comprehensionLevel: {
      type: Number, // 1-10 scale
      min: 1,
      max: 10
    },
    energyLevel: {
      before: {
        type: Number,
        min: 1,
        max: 10
      },
      after: {
        type: Number,
        min: 1,
        max: 10
      }
    },
    satisfactionLevel: {
      type: Number, // 1-10 scale
      min: 1,
      max: 10
    }
  },
  
  // Learning Progress
  topicsStudied: [{
    name: {
      type: String,
      required: true
    },
    timeSpent: {
      type: Number, // in minutes
      default: 0
    },
    understandingLevel: {
      type: Number, // 1-10 scale
      min: 1,
      max: 10
    },
    needsReview: {
      type: Boolean,
      default: false
    },
    notes: String
  }],
  
  // Achievements and Milestones
  goalsSet: [{
    description: String,
    achieved: {
      type: Boolean,
      default: false
    },
    timeSet: Date,
    timeAchieved: Date
  }],
  
  // Resources Used
  resourcesUsed: [{
    type: {
      type: String,
      enum: ['textbook', 'online-course', 'video', 'article', 'tutorial', 'practice-test', 'flashcards']
    },
    name: String,
    url: String,
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    timeSpent: Number // in minutes
  }],
  
  // Performance Tracking
  performanceMetrics: {
    questionsAttempted: {
      type: Number,
      default: 0
    },
    questionsCorrect: {
      type: Number,
      default: 0
    },
    accuracy: {
      type: Number, // percentage
      default: 0
    },
    speed: {
      type: Number, // questions per minute
      default: 0
    },
    improvementAreas: [String]
  },
  
  // Session Status
  status: {
    type: String,
    enum: ['planned', 'active', 'paused', 'completed', 'cancelled'],
    default: 'planned'
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: Date,
  
  // User Association
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Session Notes and Reflection
  notes: {
    beforeStudy: String,
    duringStudy: String,
    afterStudy: String,
    keyLearnings: [String],
    difficultConcepts: [String],
    nextSteps: [String]
  },
  
  // AI Insights and Recommendations
  aiInsights: {
    productivityScore: Number, // 0-100
    recommendedBreaks: Number,
    suggestedDuration: Number, // in minutes
    optimalTimeSlot: String,
    improvementSuggestions: [String],
    nextSessionRecommendations: [String],
    lastUpdated: Date
  },
  
  // Session Analytics
  analytics: {
    effectivenessScore: Number, // 0-100
    focusInterruptions: Number,
    averageTaskSwitching: Number, // times per hour
    deepWorkTime: Number, // minutes of uninterrupted work
    learningVelocity: Number, // topics covered per hour
    retentionPrediction: Number // 0-100 predicted retention
  }
}, {
  timestamps: true
});

// Indexes for better performance
studySessionSchema.index({ student: 1, subject: 1 });
studySessionSchema.index({ startTime: 1, status: 1 });
studySessionSchema.index({ student: 1, isCompleted: 1 });
studySessionSchema.index({ subject: 1, studyType: 1 });

// Virtual for session duration in minutes
studySessionSchema.virtual('durationMinutes').get(function() {
  if (this.endTime && this.startTime) {
    return Math.round((this.endTime - this.startTime) / (1000 * 60));
  }
  return this.actualDuration || 0;
});

// Virtual for efficiency percentage
studySessionSchema.virtual('efficiency').get(function() {
  if (this.plannedDuration === 0) return 0;
  const actualDuration = this.durationMinutes;
  return Math.round((actualDuration / this.plannedDuration) * 100);
});

// Virtual for break time percentage
studySessionSchema.virtual('breakTimePercentage').get(function() {
  const totalBreakTime = this.breaksTaken.reduce((sum, breakItem) => 
    sum + (breakItem.duration || 0), 0
  );
  const totalTime = this.durationMinutes;
  return totalTime > 0 ? Math.round((totalBreakTime / totalTime) * 100) : 0;
});

// Method to start session
studySessionSchema.methods.startSession = function() {
  this.startTime = new Date();
  this.status = 'active';
  return this;
};

// Method to end session
studySessionSchema.methods.endSession = function() {
  this.endTime = new Date();
  this.actualDuration = this.durationMinutes;
  this.status = 'completed';
  this.isCompleted = true;
  this.completedAt = new Date();
  return this;
};

// Method to pause session
studySessionSchema.methods.pauseSession = function() {
  this.status = 'paused';
  return this;
};

// Method to resume session
studySessionSchema.methods.resumeSession = function() {
  this.status = 'active';
  return this;
};

// Method to add break
studySessionSchema.methods.addBreak = function(reason = 'short-break') {
  const now = new Date();
  this.breaksTaken.push({
    startTime: now,
    reason: reason
  });
  return this.breaksTaken[this.breaksTaken.length - 1];
};

// Method to end current break
studySessionSchema.methods.endCurrentBreak = function() {
  const currentBreak = this.breaksTaken.find(breakItem => !breakItem.endTime);
  if (currentBreak) {
    currentBreak.endTime = new Date();
    currentBreak.duration = Math.round((currentBreak.endTime - currentBreak.startTime) / (1000 * 60));
  }
  return currentBreak;
};

// Method to calculate productivity score
studySessionSchema.methods.calculateProductivityScore = function() {
  let score = 50; // Base score
  
  // Focus level contribution (30%)
  if (this.productivity.focusLevel) {
    score += (this.productivity.focusLevel - 5) * 6;
  }
  
  // Comprehension level contribution (25%)
  if (this.productivity.comprehensionLevel) {
    score += (this.productivity.comprehensionLevel - 5) * 5;
  }
  
  // Efficiency contribution (20%)
  const efficiency = this.efficiency;
  if (efficiency >= 90) score += 20;
  else if (efficiency >= 70) score += 15;
  else if (efficiency >= 50) score += 10;
  else score -= 10;
  
  // Distraction penalty (15%)
  const distractionCount = this.environment.distractions?.length || 0;
  score -= distractionCount * 5;
  
  // Break time optimization (10%)
  const breakPercentage = this.breakTimePercentage;
  if (breakPercentage >= 10 && breakPercentage <= 20) score += 10;
  else if (breakPercentage > 30) score -= 15;
  
  return Math.max(0, Math.min(100, Math.round(score)));
};

// Method to update AI insights
studySessionSchema.methods.updateAIInsights = function() {
  const productivityScore = this.calculateProductivityScore();
  const suggestions = [];
  
  // Generate recommendations based on session data
  if (this.productivity.focusLevel < 6) {
    suggestions.push('Try studying in a quieter environment or using focus techniques like Pomodoro');
  }
  
  if (this.breakTimePercentage > 25) {
    suggestions.push('Consider reducing break frequency to maintain better focus');
  }
  
  if (this.environment.distractions.length > 2) {
    suggestions.push('Minimize distractions by turning off notifications and finding a dedicated study space');
  }
  
  this.aiInsights = {
    productivityScore,
    suggestedDuration: this.actualDuration > this.plannedDuration ? this.plannedDuration : this.actualDuration + 15,
    improvementSuggestions: suggestions,
    lastUpdated: new Date()
  };
  
  return this.aiInsights;
};

// Static method to get recent sessions
studySessionSchema.statics.getRecentSessions = function(userId, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.find({
    student: userId,
    startTime: { $gte: startDate },
    isCompleted: true
  }).populate('subject assignment').sort({ startTime: -1 });
};

// Static method to get study time analytics
studySessionSchema.statics.getStudyTimeAnalytics = async function(userId, subjectId = null, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const matchQuery = {
    student: mongoose.Types.ObjectId(userId),
    startTime: { $gte: startDate },
    isCompleted: true
  };
  
  if (subjectId) {
    matchQuery.subject = mongoose.Types.ObjectId(subjectId);
  }
  
  const analytics = await this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalSessions: { $sum: 1 },
        totalTime: { $sum: '$actualDuration' },
        averageSession: { $avg: '$actualDuration' },
        averageFocus: { $avg: '$productivity.focusLevel' },
        averageComprehension: { $avg: '$productivity.comprehensionLevel' },
        totalBreaks: { $sum: { $size: '$breaksTaken' } }
      }
    }
  ]);
  
  return analytics[0] || {
    totalSessions: 0,
    totalTime: 0,
    averageSession: 0,
    averageFocus: 0,
    averageComprehension: 0,
    totalBreaks: 0
  };
};

// Static method to get productivity trends
studySessionSchema.statics.getProductivityTrends = async function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.aggregate([
    {
      $match: {
        student: mongoose.Types.ObjectId(userId),
        startTime: { $gte: startDate },
        isCompleted: true
      }
    },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$startTime' } }
        },
        averageProductivity: { $avg: '$aiInsights.productivityScore' },
        totalStudyTime: { $sum: '$actualDuration' },
        sessionCount: { $sum: 1 },
        averageFocus: { $avg: '$productivity.focusLevel' }
      }
    },
    { $sort: { '_id.date': 1 } }
  ]);
};

module.exports = mongoose.model('StudySession', studySessionSchema);
