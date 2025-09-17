const mongoose = require('mongoose');

const gameDataSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  // Current Game State
  currentLevel: {
    type: Number,
    default: 1
  },
  currentExperience: {
    type: Number,
    default: 0
  },
  totalExperience: {
    type: Number,
    default: 0
  },
  
  // Currency System
  coins: {
    type: Number,
    default: 100 // Starting coins
  },
  gems: {
    type: Number,
    default: 5 // Premium currency
  },
  
  // Streaks & Consistency
  dailyStreak: {
    type: Number,
    default: 0
  },
  weeklyStreak: {
    type: Number,
    default: 0
  },
  monthlyStreak: {
    type: Number,
    default: 0
  },
  lastLoginDate: Date,
  
  // Achievements & Badges
  badges: [{
    id: String,
    name: String,
    description: String,
    icon: String,
    rarity: {
      type: String,
      enum: ['common', 'rare', 'epic', 'legendary'],
      default: 'common'
    },
    earnedAt: {
      type: Date,
      default: Date.now
    },
    progress: {
      current: Number,
      target: Number
    }
  }],
  
  // Daily Challenges
  dailyChallenges: [{
    id: String,
    title: String,
    description: String,
    type: {
      type: String,
      enum: ['lessons', 'accuracy', 'streak', 'time', 'subjects']
    },
    target: Number,
    current: {
      type: Number,
      default: 0
    },
    reward: {
      coins: Number,
      gems: Number,
      experience: Number,
      badge: String
    },
    completed: {
      type: Boolean,
      default: false
    },
    expiresAt: Date,
    assignedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Leaderboards
  leaderboardStats: {
    globalRank: Number,
    localRank: Number, // Within same region/school
    subjectRanks: [{
      subject: String,
      rank: Number,
      points: Number
    }],
    weeklyRank: Number,
    monthlyRank: Number
  },
  
  // Character Collection
  characterCollection: [{
    character: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Character'
    },
    unlockedAt: Date,
    bondLevel: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    conversationCount: {
      type: Number,
      default: 0
    },
    favoriteDialogue: String,
    customizations: {
      outfit: String,
      accessories: [String],
      background: String
    }
  }],
  
  // Power-ups & Boosts
  powerUps: [{
    type: {
      type: String,
      enum: ['double-xp', 'hint-boost', 'time-extend', 'accuracy-boost', 'coin-multiplier']
    },
    quantity: {
      type: Number,
      default: 0
    },
    expiresAt: Date
  }],
  
  // Study Sessions
  studySessions: [{
    startTime: Date,
    endTime: Date,
    lessonsCompleted: Number,
    pointsEarned: Number,
    experienceGained: Number,
    subjectsStudied: [String],
    charactersInteracted: [String],
    mood: {
      start: String,
      end: String
    }
  }],
  
  // Social Features
  friends: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: Date,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'blocked'],
      default: 'pending'
    }
  }],
  studyGroups: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudyGroup'
  }],
  
  // Preferences
  gamePreferences: {
    difficultyScaling: {
      type: String,
      enum: ['gentle', 'balanced', 'aggressive'],
      default: 'balanced'
    },
    notificationFrequency: {
      type: String,
      enum: ['minimal', 'normal', 'frequent'],
      default: 'normal'
    },
    competitiveMode: {
      type: Boolean,
      default: true
    },
    shareProgress: {
      type: Boolean,
      default: true
    }
  },
  
  // Analytics for AI
  learningPatterns: {
    bestTimeToStudy: [String], // ['morning', 'afternoon', 'evening']
    averageSessionLength: Number,
    preferredSubjects: [String],
    weakestAreas: [String],
    learningVelocity: Number, // lessons per week
    motivationFactors: [String] // what keeps them engaged
  }
}, {
  timestamps: true
});

// Indexes
gameDataSchema.index({ user: 1 });
gameDataSchema.index({ 'leaderboardStats.globalRank': 1 });
gameDataSchema.index({ totalExperience: -1 });
gameDataSchema.index({ dailyStreak: -1 });

// Virtual for total earned rewards
gameDataSchema.virtual('totalRewards').get(function() {
  return {
    coins: this.coins,
    gems: this.gems,
    badges: this.badges.length,
    characters: this.characterCollection.length
  };
});

// Method to award badge
gameDataSchema.methods.awardBadge = function(badgeData) {
  const existingBadge = this.badges.find(b => b.id === badgeData.id);
  if (!existingBadge) {
    this.badges.push({
      ...badgeData,
      earnedAt: new Date()
    });
    return true;
  }
  return false;
};

// Method to update daily challenge progress
gameDataSchema.methods.updateChallengeProgress = function(challengeType, amount = 1) {
  const today = new Date().toDateString();
  const challenge = this.dailyChallenges.find(c => 
    c.type === challengeType && 
    new Date(c.assignedAt).toDateString() === today &&
    !c.completed
  );
  
  if (challenge) {
    challenge.current = Math.min(challenge.current + amount, challenge.target);
    if (challenge.current >= challenge.target) {
      challenge.completed = true;
      return challenge.reward;
    }
  }
  
  return null;
};

// Method to add study session
gameDataSchema.methods.addStudySession = function(sessionData) {
  this.studySessions.push({
    ...sessionData,
    endTime: new Date()
  });
  
  // Update learning patterns
  this.updateLearningPatterns(sessionData);
  
  return this;
};

// Method to update learning patterns for AI analysis
gameDataSchema.methods.updateLearningPatterns = function(sessionData) {
  const hour = new Date().getHours();
  let timeOfDay;
  
  if (hour < 12) timeOfDay = 'morning';
  else if (hour < 17) timeOfDay = 'afternoon';
  else timeOfDay = 'evening';
  
  // Update best time to study
  if (!this.learningPatterns.bestTimeToStudy.includes(timeOfDay)) {
    this.learningPatterns.bestTimeToStudy.push(timeOfDay);
  }
  
  // Update average session length
  const sessions = this.studySessions;
  if (sessions.length > 0) {
    const totalTime = sessions.reduce((sum, s) => sum + (s.endTime - s.startTime), 0);
    this.learningPatterns.averageSessionLength = totalTime / sessions.length / (1000 * 60); // minutes
  }
  
  return this;
};

module.exports = mongoose.model('GameData', gameDataSchema);
