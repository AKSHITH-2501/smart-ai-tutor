const mongoose = require('mongoose');

const userProgressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lesson: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    required: true
  },
  
  // Progress Tracking
  status: {
    type: String,
    enum: ['not-started', 'in-progress', 'completed', 'mastered'],
    default: 'not-started'
  },
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  // Time Tracking
  timeSpent: {
    type: Number,
    default: 0 // in minutes
  },
  startedAt: Date,
  completedAt: Date,
  lastAccessedAt: {
    type: Date,
    default: Date.now
  },
  
  // Performance Metrics
  attempts: {
    type: Number,
    default: 0
  },
  bestScore: {
    type: Number,
    default: 0
  },
  currentScore: {
    type: Number,
    default: 0
  },
  accuracy: {
    type: Number,
    default: 0
  },
  
  // Section-wise Progress
  sectionProgress: [{
    sectionId: String,
    completed: Boolean,
    score: Number,
    timeSpent: Number,
    attempts: Number
  }],
  
  // Quiz Results
  quizAttempts: [{
    attemptNumber: Number,
    score: Number,
    answers: [{
      questionId: String,
      userAnswer: String,
      isCorrect: Boolean,
      timeSpent: Number,
      hintsUsed: Number
    }],
    completedAt: Date,
    timeSpent: Number
  }],
  
  // AI Insights
  aiInsights: {
    strugglingAreas: [String],
    strongAreas: [String],
    recommendedFocus: [String],
    nextLessons: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson'
    }],
    personalizedTips: [String],
    lastAnalyzed: Date
  },
  
  // Gamification
  pointsEarned: {
    type: Number,
    default: 0
  },
  badgesEarned: [String],
  achievementsUnlocked: [String],
  
  // Character Interaction
  characterUsed: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Character'
  },
  characterInteractions: [{
    message: String,
    response: String,
    timestamp: Date,
    mood: String // character's mood during interaction
  }],
  characterBond: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  // Adaptive Learning Data
  difficultyAdjustments: [{
    originalDifficulty: String,
    adjustedDifficulty: String,
    reason: String,
    appliedAt: Date
  }],
  personalizedContent: {
    explanationStyle: String,
    exampleTypes: [String],
    practiceLevel: String
  },
  
  // Notes & Bookmarks
  userNotes: String,
  bookmarked: {
    type: Boolean,
    default: false
  },
  bookmarkedSections: [String],
  
  // Rating & Feedback
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  feedback: String,
  reportedIssues: [String]
}, {
  timestamps: true
});

// Compound indexes for efficient queries
userProgressSchema.index({ user: 1, lesson: 1 }, { unique: true });
userProgressSchema.index({ user: 1, status: 1 });
userProgressSchema.index({ user: 1, completedAt: -1 });
userProgressSchema.index({ lesson: 1, status: 1 });

// Virtual for completion percentage
userProgressSchema.virtual('completionPercentage').get(function() {
  if (this.status === 'completed' || this.status === 'mastered') {
    return 100;
  }
  return this.progress;
});

// Virtual for performance grade
userProgressSchema.virtual('performanceGrade').get(function() {
  if (this.bestScore >= 90) return 'A';
  if (this.bestScore >= 80) return 'B';
  if (this.bestScore >= 70) return 'C';
  if (this.bestScore >= 60) return 'D';
  return 'F';
});

// Method to update progress
userProgressSchema.methods.updateProgress = function(newProgress, score) {
  this.progress = Math.max(this.progress, newProgress);
  this.currentScore = score;
  this.bestScore = Math.max(this.bestScore, score);
  this.lastAccessedAt = new Date();
  
  if (this.progress >= 100) {
    this.status = score >= 90 ? 'mastered' : 'completed';
    if (!this.completedAt) {
      this.completedAt = new Date();
    }
  } else if (this.progress > 0) {
    this.status = 'in-progress';
  }
  
  return this;
};

// Method to add character interaction
userProgressSchema.methods.addCharacterInteraction = function(message, response, characterMood = 'neutral') {
  this.characterInteractions.push({
    message,
    response,
    timestamp: new Date(),
    mood: characterMood
  });
  
  // Increase character bond
  this.characterBond = Math.min(this.characterBond + 1, 100);
  
  return this;
};

module.exports = mongoose.model('UserProgress', userProgressSchema);
