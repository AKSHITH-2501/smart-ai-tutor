const mongoose = require('mongoose');

const PersonalDataSchema = new mongoose.Schema({
  // User Reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // Personal Information
  personalInfo: {
    fullName: String,
    displayName: String,
    dateOfBirth: Date,
    age: Number,
    gender: {
      type: String,
      enum: ['male', 'female', 'non-binary', 'prefer-not-to-say']
    },
    location: {
      country: String,
      city: String,
      timezone: String
    },
    profilePicture: {
      url: String,
      publicId: String // For cloud storage
    }
  },

  // Educational Background
  education: {
    currentLevel: {
      type: String,
      enum: ['elementary', 'middle', 'high', 'undergraduate', 'graduate', 'professional']
    },
    institution: String,
    major: String,
    graduationYear: Number,
    certifications: [{
      name: String,
      issuer: String,
      dateObtained: Date,
      expiryDate: Date,
      credentialId: String
    }]
  },

  // Learning Preferences & Goals
  learningProfile: {
    goals: [{
      type: String,
      enum: ['career-change', 'skill-improvement', 'academic-support', 'personal-interest', 'certification-prep']
    }],
    preferredSubjects: [String],
    learningStyle: {
      type: String,
      enum: ['visual', 'auditory', 'kinesthetic', 'reading-writing']
    },
    difficultyPreference: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner'
    },
    studySchedule: {
      preferredTimes: [{
        day: {
          type: String,
          enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
        },
        timeSlot: {
          type: String,
          enum: ['morning', 'afternoon', 'evening', 'night']
        }
      }],
      dailyTimeGoal: {
        type: Number,
        default: 30 // minutes
      },
      weeklyGoal: {
        type: Number,
        default: 3 // sessions per week
      }
    }
  },

  // Game & Progress Data
  gameProgress: {
    // Current Stats
    level: {
      type: Number,
      default: 1
    },
    experience: {
      type: Number,
      default: 0
    },
    coins: {
      type: Number,
      default: 0
    },
    
    // Streaks & Activity
    currentStreak: {
      type: Number,
      default: 0
    },
    longestStreak: {
      type: Number,
      default: 0
    },
    lastActiveDate: {
      type: Date,
      default: Date.now
    },
    totalActiveDays: {
      type: Number,
      default: 0
    },
    
    // Achievements
    badges: [{
      id: String,
      name: String,
      description: String,
      icon: String,
      unlockedAt: {
        type: Date,
        default: Date.now
      },
      category: {
        type: String,
        enum: ['learning', 'streak', 'achievement', 'special']
      }
    }],
    
    // Milestones
    milestones: [{
      type: {
        type: String,
        enum: ['first-lesson', 'week-streak', 'month-streak', 'level-milestone', 'topic-master']
      },
      value: Number,
      achievedAt: {
        type: Date,
        default: Date.now
      },
      description: String
    }]
  },

  // Detailed Learning Analytics
  learningAnalytics: {
    // Time Tracking
    totalStudyTime: {
      type: Number,
      default: 0 // in minutes
    },
    weeklyStudyTime: {
      type: Number,
      default: 0
    },
    monthlyStudyTime: {
      type: Number,
      default: 0
    },
    
    // Performance Metrics
    topicsCompleted: {
      type: Number,
      default: 0
    },
    lessonsCompleted: {
      type: Number,
      default: 0
    },
    quizzesCompleted: {
      type: Number,
      default: 0
    },
    averageQuizScore: {
      type: Number,
      default: 0
    },
    totalCorrectAnswers: {
      type: Number,
      default: 0
    },
    totalAnswersAttempted: {
      type: Number,
      default: 0
    },
    
    // Subject Performance
    subjectStats: [{
      subject: String,
      timeSpent: Number,
      lessonsCompleted: Number,
      averageScore: Number,
      lastStudied: Date,
      proficiencyLevel: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert']
      }
    }],
    
    // Learning Patterns
    studyPatterns: {
      mostActiveDay: String,
      mostActiveTime: String,
      averageSessionLength: Number,
      preferredDifficulty: String,
      consistencyScore: Number // 0-100
    }
  },

  // AI Personalization
  aiPersonalization: {
    characterPreferences: [{
      characterId: String,
      interactionCount: Number,
      favoriteLevel: Number, // 1-10
      lastInteraction: Date
    }],
    
    teachingStyle: {
      encouragementType: {
        type: String,
        enum: ['gentle', 'enthusiastic', 'challenging', 'supportive'],
        default: 'supportive'
      },
      explanationDetail: {
        type: String,
        enum: ['brief', 'detailed', 'comprehensive'],
        default: 'detailed'
      },
      feedbackFrequency: {
        type: String,
        enum: ['minimal', 'moderate', 'frequent'],
        default: 'moderate'
      }
    },
    
    adaptiveSettings: {
      difficultyAdjustment: {
        type: String,
        enum: ['automatic', 'manual'],
        default: 'automatic'
      },
      paceAdjustment: {
        type: String,
        enum: ['slow', 'normal', 'fast'],
        default: 'normal'
      },
      hintsEnabled: {
        type: Boolean,
        default: true
      }
    }
  },

  // Privacy & Preferences
  privacy: {
    profileVisibility: {
      type: String,
      enum: ['public', 'friends', 'private'],
      default: 'private'
    },
    shareProgress: {
      type: Boolean,
      default: false
    },
    allowAnalytics: {
      type: Boolean,
      default: true
    },
    marketingConsent: {
      type: Boolean,
      default: false
    }
  },

  // System Preferences
  systemPreferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto', 'anime', 'neon'],
      default: 'auto'
    },
    language: {
      type: String,
      default: 'en'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      },
      studyReminders: {
        type: Boolean,
        default: true
      },
      achievementAlerts: {
        type: Boolean,
        default: true
      }
    },
    accessibility: {
      screenReader: {
        type: Boolean,
        default: false
      },
      highContrast: {
        type: Boolean,
        default: false
      },
      largeText: {
        type: Boolean,
        default: false
      },
      reducedMotion: {
        type: Boolean,
        default: false
      }
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance (userId already indexed via unique: true)
PersonalDataSchema.index({ 'gameProgress.level': -1 });
PersonalDataSchema.index({ 'gameProgress.experience': -1 });
PersonalDataSchema.index({ 'learningAnalytics.totalStudyTime': -1 });

// Virtual for accuracy percentage
PersonalDataSchema.virtual('accuracyPercentage').get(function() {
  if (this.learningAnalytics.totalAnswersAttempted === 0) return 0;
  return Math.round((this.learningAnalytics.totalCorrectAnswers / this.learningAnalytics.totalAnswersAttempted) * 100);
});

// Virtual for next level XP
PersonalDataSchema.virtual('xpForNextLevel').get(function() {
  return this.gameProgress.level * 1000;
});

// Virtual for current level progress
PersonalDataSchema.virtual('levelProgress').get(function() {
  const currentLevelXP = (this.gameProgress.level - 1) * 1000;
  const nextLevelXP = this.gameProgress.level * 1000;
  const progressXP = this.gameProgress.experience - currentLevelXP;
  return Math.round((progressXP / 1000) * 100);
});

// Methods for updating game progress
PersonalDataSchema.methods.addExperience = function(points) {
  this.gameProgress.experience += points;
  const newLevel = Math.floor(this.gameProgress.experience / 1000) + 1;
  
  if (newLevel > this.gameProgress.level) {
    this.gameProgress.level = newLevel;
    return { leveledUp: true, newLevel };
  }
  
  return { leveledUp: false, currentLevel: this.gameProgress.level };
};

// Methods for updating streaks
PersonalDataSchema.methods.updateDailyStreak = function() {
  const today = new Date();
  const lastActive = new Date(this.gameProgress.lastActiveDate);
  const daysDiff = Math.floor((today - lastActive) / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 1) {
    // Consecutive day
    this.gameProgress.currentStreak += 1;
    this.gameProgress.longestStreak = Math.max(this.gameProgress.longestStreak, this.gameProgress.currentStreak);
    this.gameProgress.totalActiveDays += 1;
  } else if (daysDiff > 1) {
    // Streak broken
    this.gameProgress.currentStreak = 1;
    this.gameProgress.totalActiveDays += 1;
  }
  // Same day doesn't change streak
  
  this.gameProgress.lastActiveDate = today;
  return this.gameProgress.currentStreak;
};

// Method to add badge
PersonalDataSchema.methods.addBadge = function(badge) {
  const exists = this.gameProgress.badges.some(b => b.id === badge.id);
  if (!exists) {
    this.gameProgress.badges.push({
      ...badge,
      unlockedAt: new Date()
    });
    return true;
  }
  return false;
};

// Method to update learning analytics
PersonalDataSchema.methods.updateLearningStats = function(statsUpdate) {
  const analytics = this.learningAnalytics;
  
  if (statsUpdate.studyTime) analytics.totalStudyTime += statsUpdate.studyTime;
  if (statsUpdate.topicsCompleted) analytics.topicsCompleted += statsUpdate.topicsCompleted;
  if (statsUpdate.lessonsCompleted) analytics.lessonsCompleted += statsUpdate.lessonsCompleted;
  if (statsUpdate.quizzesCompleted) analytics.quizzesCompleted += statsUpdate.quizzesCompleted;
  if (statsUpdate.correctAnswers) analytics.totalCorrectAnswers += statsUpdate.correctAnswers;
  if (statsUpdate.totalAnswers) analytics.totalAnswersAttempted += statsUpdate.totalAnswers;
  
  // Recalculate average quiz score
  if (analytics.quizzesCompleted > 0 && statsUpdate.quizScore) {
    const currentTotal = analytics.averageQuizScore * (analytics.quizzesCompleted - 1);
    analytics.averageQuizScore = Math.round((currentTotal + statsUpdate.quizScore) / analytics.quizzesCompleted);
  }
  
  return this;
};

module.exports = mongoose.model('PersonalData', PersonalDataSchema);
