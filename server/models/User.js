const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  avatar: {
    type: String,
    default: 'avatar1'
  },
  profilePicture: {
    type: String,
    default: null
  },
  
  // Demographics
  age: {
    type: Number,
    min: 5,
    max: 100
  },
  ageRange: {
    type: String,
    enum: ['5-8', '8-12', '13-15', '16-18', '18+']
  },
  educationLevel: {
    type: String,
    enum: ['elementary', 'middle', 'high', 'adult', 'graduate']
  },
  location: {
    type: String,
    trim: true
  },
  preferredLanguage: {
    type: String,
    default: 'en'
  },
  timezone: {
    type: String,
    default: 'UTC'
  },
  
  // Learning Preferences
  learningGoals: [{
    type: String,
    enum: ['mathematics', 'science', 'english', 'history', 'programming', 'art', 'music']
  }],
  dailyTimeGoal: {
    type: Number,
    default: 30 // minutes
  },
  preferredDifficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  learningStyle: {
    type: String,
    enum: ['visual', 'auditory', 'kinesthetic', 'reading'],
    default: 'visual'
  },
  
  // Accessibility
  accessibilityNeeds: [{
    type: String,
    enum: ['High Contrast', 'Text-to-Speech', 'Large Text', 'Reduced Motion', 'Keyboard Navigation']
  }],
  
  // Gamification Stats
  totalPoints: {
    type: Number,
    default: 0
  },
  level: {
    type: Number,
    default: 1
  },
  experience: {
    type: Number,
    default: 0
  },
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
  
  // Anime Character Preferences
  selectedCharacter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Character',
    default: null
  },
  unlockedCharacters: [{
    character: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Character'
    },
    unlockedAt: {
      type: Date,
      default: Date.now
    }
  }],
  characterCustomizations: {
    outfit: {
      type: String,
      default: 'default'
    },
    accessory: {
      type: String,
      default: 'none'
    }
  },
  
  // Achievements & Badges
  badges: [{
    badgeId: String,
    name: String,
    icon: String,
    description: String,
    earnedAt: {
      type: Date,
      default: Date.now
    },
    rarity: {
      type: String,
      enum: ['common', 'rare', 'epic', 'legendary'],
      default: 'common'
    }
  }],
  
  // Learning Analytics
  totalStudyTime: {
    type: Number,
    default: 0 // in minutes
  },
  lessonsCompleted: {
    type: Number,
    default: 0
  },
  averageAccuracy: {
    type: Number,
    default: 0
  },
  strongSubjects: [String],
  weakSubjects: [String],
  
  // Recent Lessons History
  recentLessons: [{
    lessonPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TopicLessonPlan'
    },
    mainTopic: String,
    subject: String,
    difficulty: String,
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    lastAccessed: {
      type: Date,
      default: Date.now
    },
    completedLessons: {
      type: Number,
      default: 0
    },
    totalLessons: Number,
    status: {
      type: String,
      enum: ['not-started', 'in-progress', 'completed'],
      default: 'not-started'
    }
  }],
  
  // Detailed Learning Activity Tracking
  learningActivity: {
    // XP Earning Activities
    topicsCompleted: {
      type: Number,
      default: 0
    },
    quizzesCompleted: {
      type: Number,
      default: 0
    },
    correctAnswers: {
      type: Number,
      default: 0
    },
    totalAnswers: {
      type: Number,
      default: 0
    },
    practiceSessionsCompleted: {
      type: Number,
      default: 0
    },
    
    // Time Tracking (in minutes)
    activeReadingTime: {
      type: Number,
      default: 0
    },
    quizTime: {
      type: Number,
      default: 0
    },
    practiceTime: {
      type: Number,
      default: 0
    },
    
    // Session History
    sessions: [{
      sessionType: {
        type: String,
        enum: ['reading', 'quiz', 'practice', 'assessment'],
      },
      duration: Number, // in minutes
      topicId: String,
      score: Number,
      questionsAnswered: Number,
      correctAnswers: Number,
      xpEarned: Number,
      timestamp: {
        type: Date,
        default: Date.now
      }
    }]
  },
  
  // AI Personalization Data
  aiPersonalityProfile: {
    motivationLevel: {
      type: Number,
      min: 1,
      max: 10,
      default: 5
    },
    preferredEncouragement: {
      type: String,
      enum: ['gentle', 'enthusiastic', 'challenging', 'supportive'],
      default: 'supportive'
    },
    chatHistory: [{
      message: String,
      response: String,
      timestamp: Date,
      subject: String
    }]
  },
  
  // Settings
  settings: {
    notifications: {
      type: Boolean,
      default: true
    },
    soundEffects: {
      type: Boolean,
      default: true
    },
    autoSave: {
      type: Boolean,
      default: true
    },
    offlineMode: {
      type: Boolean,
      default: false
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto', 'anime', 'neon'],
      default: 'auto'
    }
  }
}, {
  timestamps: true
});

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ totalPoints: -1 });
userSchema.index({ level: -1 });
userSchema.index({ 'learningGoals': 1 });

// Virtual for experience needed for next level
userSchema.virtual('experienceForNextLevel').get(function() {
  return this.level * 1000; // 1000 XP per level
});

// Virtual for progress to next level
userSchema.virtual('levelProgress').get(function() {
  const currentLevelXP = (this.level - 1) * 1000;
  const nextLevelXP = this.level * 1000;
  const progressXP = this.experience - currentLevelXP;
  return Math.round((progressXP / 1000) * 100);
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Add a lesson to recent lessons
userSchema.methods.addRecentLesson = function(lessonData) {
  // Remove existing entry if it exists
  this.recentLessons = this.recentLessons.filter(
    lesson => lesson.lessonPlanId?.toString() !== lessonData.lessonPlanId?.toString()
  );
  
  // Add to beginning of array
  this.recentLessons.unshift({
    lessonPlanId: lessonData.lessonPlanId,
    mainTopic: lessonData.mainTopic,
    subject: lessonData.subject || 'General',
    difficulty: lessonData.difficulty || 'intermediate',
    progress: lessonData.progress || 0,
    lastAccessed: new Date(),
    completedLessons: lessonData.completedLessons || 0,
    totalLessons: lessonData.totalLessons || 1,
    status: lessonData.status || 'not-started'
  });
  
  // Keep only the 10 most recent lessons
  this.recentLessons = this.recentLessons.slice(0, 10);
  return this;
};

// Update lesson progress
userSchema.methods.updateLessonProgress = function(lessonPlanId, progressData) {
  const recentLesson = this.recentLessons.find(
    lesson => lesson.lessonPlanId?.toString() === lessonPlanId?.toString()
  );
  
  if (recentLesson) {
    recentLesson.progress = progressData.progress || recentLesson.progress;
    recentLesson.completedLessons = progressData.completedLessons || recentLesson.completedLessons;
    recentLesson.status = progressData.status || recentLesson.status;
    recentLesson.lastAccessed = new Date();
  }
  
  return this;
};

// Track learning activity and award XP
userSchema.methods.trackLearningActivity = function(activityData) {
  const { 
    sessionType, 
    duration, 
    topicId, 
    score, 
    questionsAnswered, 
    correctAnswers,
    topicCompleted = false
  } = activityData;

  // Initialize learningActivity if it doesn't exist
  if (!this.learningActivity) {
    this.learningActivity = {
      topicsCompleted: 0,
      quizzesCompleted: 0,
      correctAnswers: 0,
      totalAnswers: 0,
      practiceSessionsCompleted: 0,
      activeReadingTime: 0,
      quizTime: 0,
      practiceTime: 0,
      sessions: []
    };
  }

  // Calculate XP earned based on activity
  let xpEarned = 0;
  
  switch (sessionType) {
    case 'reading':
      this.learningActivity.activeReadingTime += duration || 0;
      if (topicCompleted) {
        this.learningActivity.topicsCompleted += 1;
        xpEarned = 50; // 50 XP for completing a topic
      }
      xpEarned += Math.floor((duration || 0) / 5) * 2; // 2 XP per 5 minutes of reading
      break;
      
    case 'quiz':
    case 'assessment':
      this.learningActivity.quizTime += duration || 0;
      this.learningActivity.quizzesCompleted += 1;
      this.learningActivity.correctAnswers += correctAnswers || 0;
      this.learningActivity.totalAnswers += questionsAnswered || 0;
      
      // XP based on correct answers
      xpEarned = (correctAnswers || 0) * 10; // 10 XP per correct answer
      if (score >= 80) xpEarned += 25; // Bonus for high score
      break;
      
    case 'practice':
      this.learningActivity.practiceTime += duration || 0;
      this.learningActivity.practiceSessionsCompleted += 1;
      this.learningActivity.correctAnswers += correctAnswers || 0;
      this.learningActivity.totalAnswers += questionsAnswered || 0;
      
      xpEarned = (correctAnswers || 0) * 5; // 5 XP per correct practice answer
      break;
  }

  // Add session to history
  this.learningActivity.sessions.push({
    sessionType,
    duration: duration || 0,
    topicId,
    score: score || 0,
    questionsAnswered: questionsAnswered || 0,
    correctAnswers: correctAnswers || 0,
    xpEarned,
    timestamp: new Date()
  });

  // Keep only last 50 sessions to avoid too much data
  if (this.learningActivity.sessions.length > 50) {
    this.learningActivity.sessions = this.learningActivity.sessions.slice(-50);
  }

  // Award XP
  if (xpEarned > 0) {
    this.addExperience(xpEarned);
  }

  return { xpEarned, totalXP: this.experience };
};

// Get total active study time
userSchema.methods.getTotalActiveStudyTime = function() {
  if (!this.learningActivity) return 0;
  
  return (this.learningActivity.activeReadingTime || 0) + 
         (this.learningActivity.quizTime || 0) + 
         (this.learningActivity.practiceTime || 0);
};

// Get XP breakdown
userSchema.methods.getXPBreakdown = function() {
  if (!this.learningActivity) {
    return {
      fromTopics: 0,
      fromQuizzes: 0,
      fromPractice: 0,
      total: this.experience || 0
    };
  }

  const sessions = this.learningActivity.sessions || [];
  const breakdown = sessions.reduce((acc, session) => {
    switch (session.sessionType) {
      case 'reading':
        acc.fromTopics += session.xpEarned || 0;
        break;
      case 'quiz':
      case 'assessment':
        acc.fromQuizzes += session.xpEarned || 0;
        break;
      case 'practice':
        acc.fromPractice += session.xpEarned || 0;
        break;
    }
    return acc;
  }, { fromTopics: 0, fromQuizzes: 0, fromPractice: 0 });

  breakdown.total = this.experience || 0;
  return breakdown;
};

// Add experience and handle level ups
userSchema.methods.addExperience = function(points) {
  this.experience += points;
  this.totalPoints += points;
  
  const newLevel = Math.floor(this.experience / 1000) + 1;
  if (newLevel > this.level) {
    this.level = newLevel;
    return { leveledUp: true, newLevel };
  }
  
  return { leveledUp: false, currentLevel: this.level };
};

// Update streak
userSchema.methods.updateStreak = function() {
  const today = new Date();
  const lastActive = new Date(this.lastActiveDate);
  const daysDiff = Math.floor((today - lastActive) / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 1) {
    // Consecutive day
    this.currentStreak += 1;
    this.longestStreak = Math.max(this.longestStreak, this.currentStreak);
  } else if (daysDiff > 1) {
    // Streak broken
    this.currentStreak = 1;
  }
  // Same day doesn't change streak
  
  this.lastActiveDate = today;
  return this.currentStreak;
};

module.exports = mongoose.model('User', userSchema);
