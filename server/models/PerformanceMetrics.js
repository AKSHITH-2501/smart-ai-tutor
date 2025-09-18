const mongoose = require('mongoose');

const performanceMetricsSchema = new mongoose.Schema({
  // User and Subject Association
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  
  // Academic Period
  academicPeriod: {
    year: {
      type: Number,
      required: true,
      default: () => new Date().getFullYear()
    },
    semester: {
      type: String,
      enum: ['spring', 'summer', 'fall', 'winter'],
      required: true
    },
    quarter: {
      type: Number,
      min: 1,
      max: 4
    }
  },
  
  // Overall Performance Summary
  overallPerformance: {
    currentGrade: {
      percentage: Number,
      letterGrade: String,
      gpa: Number
    },
    averageScore: {
      type: Number,
      default: 0
    },
    totalAssignments: {
      type: Number,
      default: 0
    },
    completedAssignments: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number, // percentage
      default: 0
    },
    rank: {
      classRank: Number,
      totalStudents: Number,
      percentile: Number
    }
  },
  
  // Performance by Assignment Type
  performanceByType: [{
    assignmentType: {
      type: String,
      enum: ['assignment', 'quiz', 'test', 'project', 'presentation', 'lab', 'homework', 'exam'],
      required: true
    },
    averageScore: Number,
    totalCount: Number,
    bestScore: Number,
    worstScore: Number,
    improvementTrend: {
      type: String,
      enum: ['improving', 'declining', 'stable', 'inconsistent']
    },
    lastPerformance: {
      score: Number,
      date: Date
    }
  }],
  
  // Performance Trends
  trends: {
    weekly: [{
      weekStart: Date,
      weekEnd: Date,
      averageScore: Number,
      assignmentsCompleted: Number,
      studyHours: Number,
      trend: {
        type: String,
        enum: ['up', 'down', 'stable']
      }
    }],
    monthly: [{
      month: Number,
      year: Number,
      averageScore: Number,
      assignmentsCompleted: Number,
      studyHours: Number,
      trend: {
        type: String,
        enum: ['up', 'down', 'stable']
      }
    }]
  },
  
  // Strengths and Weaknesses Analysis
  analysis: {
    strengths: [{
      topic: String,
      averageScore: Number,
      confidence: Number, // 0-100
      lastAssessed: Date
    }],
    weaknesses: [{
      topic: String,
      averageScore: Number,
      mistakeFrequency: Number,
      improvementNeeded: String,
      lastStruggledWith: Date,
      interventionsApplied: [String]
    }],
    improvementAreas: [{
      area: String,
      currentLevel: Number, // 1-10
      targetLevel: Number, // 1-10
      actionPlan: [String],
      deadline: Date
    }]
  },
  
  // Study Pattern Analysis
  studyPatterns: {
    totalStudyTime: {
      type: Number, // in minutes
      default: 0
    },
    averageSessionDuration: Number, // in minutes
    preferredStudyTimes: [{
      timeSlot: {
        type: String,
        enum: ['early-morning', 'morning', 'afternoon', 'evening', 'night', 'late-night']
      },
      frequency: Number,
      averageProductivity: Number
    }],
    studyEfficiency: {
      timeVsPerformance: Number, // score per hour ratio
      focusLevel: Number, // average 1-10
      retentionRate: Number // percentage
    },
    consistencyScore: {
      type: Number, // 0-100
      default: 0
    }
  },
  
  // Mistake Patterns
  mistakePatterns: [{
    category: String, // e.g., 'calculation errors', 'concept misunderstanding'
    frequency: Number,
    topics: [String],
    description: String,
    firstOccurrence: Date,
    lastOccurrence: Date,
    resolutionStrategy: [String],
    isResolved: {
      type: Boolean,
      default: false
    }
  }],
  
  // Learning Velocity
  learningVelocity: {
    conceptsLearned: Number,
    timeToMastery: Number, // average time in hours
    retentionRate: Number, // percentage
    applicationSuccess: Number, // percentage
    adaptabilityScore: Number // 0-100
  },
  
  // Performance Predictions
  predictions: {
    finalGradePrediction: {
      predicted: Number,
      confidence: Number, // 0-100
      basedOn: [String], // factors considered
      lastUpdated: Date
    },
    riskFactors: [{
      factor: String,
      riskLevel: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      },
      impact: String,
      mitigation: [String]
    }],
    improvementPotential: {
      currentTrajectory: String,
      maxPotential: Number,
      timeToImprovement: Number, // in weeks
      requiredEffort: String
    }
  },
  
  // Comparative Analysis
  comparativeAnalysis: {
    peerComparison: {
      averagePeerScore: Number,
      performanceGap: Number, // positive if above average
      rankInPeers: Number,
      totalPeers: Number
    },
    subjectComparison: [{
      otherSubject: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
      },
      performanceDifference: Number,
      relativeStrength: {
        type: String,
        enum: ['much-stronger', 'stronger', 'similar', 'weaker', 'much-weaker']
      }
    }],
    historicalComparison: {
      previousPeriods: [{
        period: String,
        averageScore: Number,
        improvement: Number,
        trendDirection: String
      }]
    }
  },
  
  // Engagement Metrics
  engagement: {
    participationRate: Number, // percentage
    questionAsked: Number,
    helpSought: Number,
    resourcesUsed: Number,
    collaborationLevel: Number, // 1-10
    motivationLevel: Number, // 1-10
    satisfactionLevel: Number // 1-10
  },
  
  // AI-Generated Insights
  aiInsights: {
    performanceSummary: String,
    keyFindings: [String],
    recommendedActions: [{
      action: String,
      priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent']
      },
      estimatedImpact: String,
      timeframe: String
    }],
    learningStyleRecommendations: [String],
    studyStrategyRecommendations: [String],
    nextAssessmentPrediction: {
      expectedScore: Number,
      confidence: Number,
      preparationSuggestions: [String]
    },
    lastAnalyzed: Date
  },
  
  // Alert Triggers
  alerts: [{
    type: {
      type: String,
      enum: ['performance-drop', 'consistent-struggle', 'improvement-opportunity', 'risk-warning', 'achievement']
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical']
    },
    message: String,
    triggered: Date,
    acknowledged: {
      type: Boolean,
      default: false
    },
    actionTaken: String
  }],
  
  // Performance Goals
  goals: [{
    description: String,
    targetValue: Number,
    currentValue: Number,
    deadline: Date,
    isAchieved: {
      type: Boolean,
      default: false
    },
    achievedDate: Date,
    progressUpdates: [{
      date: Date,
      value: Number,
      note: String
    }]
  }],
  
  // Last Updated Information
  lastCalculated: {
    type: Date,
    default: Date.now
  },
  calculationVersion: {
    type: String,
    default: '1.0'
  },
  dataQuality: {
    completeness: Number, // percentage
    reliability: Number, // percentage
    lastDataPoint: Date
  }
}, {
  timestamps: true
});

// Compound indexes for better performance
performanceMetricsSchema.index({ student: 1, subject: 1 }, { unique: true });
performanceMetricsSchema.index({ student: 1, 'academicPeriod.year': 1, 'academicPeriod.semester': 1 });
performanceMetricsSchema.index({ 'overallPerformance.averageScore': 1 });
performanceMetricsSchema.index({ lastCalculated: 1 });

// Virtual for overall performance level
performanceMetricsSchema.virtual('performanceLevel').get(function() {
  const score = this.overallPerformance.averageScore;
  if (score >= 90) return 'excellent';
  if (score >= 80) return 'good';
  if (score >= 70) return 'satisfactory';
  if (score >= 60) return 'needs-improvement';
  return 'poor';
});

// Virtual for improvement trend
performanceMetricsSchema.virtual('improvementTrend').get(function() {
  const recentTrends = this.trends.weekly.slice(-4); // Last 4 weeks
  if (recentTrends.length < 2) return 'insufficient-data';
  
  const scores = recentTrends.map(w => w.averageScore);
  const isImproving = scores[scores.length - 1] > scores[0];
  const variance = this.calculateVariance(scores);
  
  if (variance < 5) return 'stable';
  return isImproving ? 'improving' : 'declining';
});

// Method to calculate performance score
performanceMetricsSchema.methods.calculateOverallScore = function() {
  const assignments = this.performanceByType;
  if (assignments.length === 0) return 0;
  
  let totalWeightedScore = 0;
  let totalWeight = 0;
  
  assignments.forEach(assignment => {
    const weight = this.getAssignmentWeight(assignment.assignmentType);
    totalWeightedScore += assignment.averageScore * weight * assignment.totalCount;
    totalWeight += weight * assignment.totalCount;
  });
  
  return totalWeight > 0 ? Math.round((totalWeightedScore / totalWeight) * 10) / 10 : 0;
};

// Method to get assignment type weight
performanceMetricsSchema.methods.getAssignmentWeight = function(type) {
  const weights = {
    'exam': 3.0,
    'test': 2.5,
    'project': 2.0,
    'assignment': 1.5,
    'quiz': 1.0,
    'homework': 0.8,
    'lab': 1.2,
    'presentation': 1.8
  };
  return weights[type] || 1.0;
};

// Method to identify at-risk areas
performanceMetricsSchema.methods.identifyRiskAreas = function() {
  const risks = [];
  const score = this.overallPerformance.averageScore;
  const completion = this.overallPerformance.completionRate;
  
  // Performance risk
  if (score < 70) {
    risks.push({
      factor: 'Low Academic Performance',
      riskLevel: score < 60 ? 'critical' : 'high',
      impact: 'May affect final grade and academic standing',
      mitigation: ['Increase study time', 'Seek tutoring', 'Improve study strategies']
    });
  }
  
  // Completion risk
  if (completion < 80) {
    risks.push({
      factor: 'Low Assignment Completion',
      riskLevel: completion < 70 ? 'high' : 'medium',
      impact: 'Missing assignments affect overall grade',
      mitigation: ['Improve time management', 'Set reminders', 'Break tasks into smaller parts']
    });
  }
  
  // Consistency risk
  if (this.studyPatterns.consistencyScore < 60) {
    risks.push({
      factor: 'Inconsistent Study Pattern',
      riskLevel: 'medium',
      impact: 'May lead to poor retention and performance drops',
      mitigation: ['Create study schedule', 'Set daily study goals', 'Track progress']
    });
  }
  
  return risks;
};

// Method to generate improvement recommendations
performanceMetricsSchema.methods.generateRecommendations = function() {
  const recommendations = [];
  const weaknesses = this.analysis.weaknesses;
  const studyEfficiency = this.studyPatterns.studyEfficiency;
  
  // Address weaknesses
  weaknesses.forEach(weakness => {
    if (weakness.averageScore < 70) {
      recommendations.push({
        action: `Focus on improving ${weakness.topic}`,
        priority: weakness.averageScore < 60 ? 'high' : 'medium',
        estimatedImpact: 'Significant improvement in overall performance',
        timeframe: '2-3 weeks'
      });
    }
  });
  
  // Study efficiency recommendations
  if (studyEfficiency.timeVsPerformance < 10) {
    recommendations.push({
      action: 'Improve study efficiency with active learning techniques',
      priority: 'medium',
      estimatedImpact: 'Better performance with same study time',
      timeframe: '1-2 weeks'
    });
  }
  
  // Consistency recommendations
  if (this.studyPatterns.consistencyScore < 70) {
    recommendations.push({
      action: 'Establish consistent daily study routine',
      priority: 'high',
      estimatedImpact: 'Improved retention and steady progress',
      timeframe: '1 week'
    });
  }
  
  return recommendations;
};

// Method to update AI insights
performanceMetricsSchema.methods.updateAIInsights = async function() {
  const risks = this.identifyRiskAreas();
  const recommendations = this.generateRecommendations();
  const performanceLevel = this.performanceLevel;
  
  let summary = `Student is performing at ${performanceLevel} level with an average score of ${this.overallPerformance.averageScore}%.`;
  
  if (this.improvementTrend === 'improving') {
    summary += ' Positive improvement trend observed.';
  } else if (this.improvementTrend === 'declining') {
    summary += ' Performance decline detected - intervention recommended.';
  }
  
  const keyFindings = [];
  if (this.analysis.strengths.length > 0) {
    keyFindings.push(`Strong performance in: ${this.analysis.strengths.map(s => s.topic).join(', ')}`);
  }
  if (this.analysis.weaknesses.length > 0) {
    keyFindings.push(`Areas needing improvement: ${this.analysis.weaknesses.map(w => w.topic).join(', ')}`);
  }
  
  this.aiInsights = {
    performanceSummary: summary,
    keyFindings,
    recommendedActions: recommendations,
    learningStyleRecommendations: this.generateLearningStyleRecommendations(),
    studyStrategyRecommendations: this.generateStudyStrategyRecommendations(),
    lastAnalyzed: new Date()
  };
  
  // Update risk factors
  this.predictions.riskFactors = risks;
  
  return this.aiInsights;
};

// Method to generate learning style recommendations
performanceMetricsSchema.methods.generateLearningStyleRecommendations = function() {
  const recommendations = [];
  const efficiency = this.studyPatterns.studyEfficiency;
  
  if (efficiency.focusLevel < 6) {
    recommendations.push('Try shorter, more frequent study sessions (Pomodoro technique)');
  }
  
  if (efficiency.retentionRate < 70) {
    recommendations.push('Use active recall and spaced repetition techniques');
    recommendations.push('Create mind maps and visual summaries');
  }
  
  if (this.engagement.collaborationLevel > 7) {
    recommendations.push('Consider group study sessions and peer teaching');
  }
  
  return recommendations;
};

// Method to generate study strategy recommendations
performanceMetricsSchema.methods.generateStudyStrategyRecommendations = function() {
  const recommendations = [];
  const patterns = this.studyPatterns;
  
  if (patterns.averageSessionDuration > 120) {
    recommendations.push('Break study sessions into smaller chunks for better retention');
  }
  
  if (patterns.consistencyScore < 70) {
    recommendations.push('Establish a regular study schedule');
    recommendations.push('Set daily study goals and track progress');
  }
  
  const weaknesses = this.analysis.weaknesses;
  if (weaknesses.length > 0) {
    recommendations.push(`Allocate extra time for weak areas: ${weaknesses.map(w => w.topic).join(', ')}`);
  }
  
  return recommendations;
};

// Method to calculate variance
performanceMetricsSchema.methods.calculateVariance = function(numbers) {
  if (numbers.length === 0) return 0;
  const mean = numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
  const squaredDiffs = numbers.map(num => Math.pow(num - mean, 2));
  return Math.sqrt(squaredDiffs.reduce((sum, diff) => sum + diff, 0) / numbers.length);
};

// Static method to get performance summary for multiple subjects
performanceMetricsSchema.statics.getStudentSummary = async function(studentId) {
  const metrics = await this.find({ student: studentId }).populate('subject');
  
  const summary = {
    totalSubjects: metrics.length,
    overallAverage: 0,
    strongestSubject: null,
    weakestSubject: null,
    improvingSubjects: [],
    decliningSubjects: [],
    totalStudyTime: 0,
    averageEfficiency: 0
  };
  
  if (metrics.length === 0) return summary;
  
  // Calculate overall averages
  const totalScore = metrics.reduce((sum, metric) => sum + metric.overallPerformance.averageScore, 0);
  summary.overallAverage = Math.round((totalScore / metrics.length) * 10) / 10;
  
  // Find strongest and weakest subjects
  const sortedByScore = metrics.sort((a, b) => b.overallPerformance.averageScore - a.overallPerformance.averageScore);
  summary.strongestSubject = sortedByScore[0];
  summary.weakestSubject = sortedByScore[sortedByScore.length - 1];
  
  // Identify trends
  metrics.forEach(metric => {
    const trend = metric.improvementTrend;
    if (trend === 'improving') {
      summary.improvingSubjects.push(metric.subject);
    } else if (trend === 'declining') {
      summary.decliningSubjects.push(metric.subject);
    }
  });
  
  // Calculate totals
  summary.totalStudyTime = metrics.reduce((sum, metric) => sum + metric.studyPatterns.totalStudyTime, 0);
  const totalEfficiency = metrics.reduce((sum, metric) => sum + (metric.studyPatterns.studyEfficiency.timeVsPerformance || 0), 0);
  summary.averageEfficiency = metrics.length > 0 ? Math.round((totalEfficiency / metrics.length) * 10) / 10 : 0;
  
  return summary;
};

// Static method to trigger performance alerts
performanceMetricsSchema.statics.checkAndTriggerAlerts = async function(studentId, subjectId) {
  const metric = await this.findOne({ student: studentId, subject: subjectId });
  if (!metric) return [];
  
  const alerts = [];
  const currentScore = metric.overallPerformance.averageScore;
  const recentTrends = metric.trends.weekly.slice(-2);
  
  // Performance drop alert
  if (recentTrends.length >= 2) {
    const scoreDrop = recentTrends[0].averageScore - recentTrends[1].averageScore;
    if (scoreDrop > 10) {
      alerts.push({
        type: 'performance-drop',
        severity: scoreDrop > 20 ? 'critical' : 'warning',
        message: `Performance has dropped by ${Math.round(scoreDrop)}% in the last week`,
        triggered: new Date()
      });
    }
  }
  
  // Low performance alert
  if (currentScore < 70) {
    alerts.push({
      type: 'risk-warning',
      severity: currentScore < 60 ? 'critical' : 'warning',
      message: `Current performance (${currentScore}%) is below acceptable level`,
      triggered: new Date()
    });
  }
  
  // Add alerts to the document
  if (alerts.length > 0) {
    metric.alerts.push(...alerts);
    await metric.save();
  }
  
  return alerts;
};

module.exports = mongoose.model('PerformanceMetrics', performanceMetricsSchema);
