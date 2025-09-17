const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema({
  // Reward Identification
  id: {
    type: String,
    unique: true,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  description: String,
  
  // Reward Type & Category  
  type: {
    type: String,
    enum: ['badge', 'achievement', 'milestone', 'daily', 'weekly', 'special'],
    required: true
  },
  category: {
    type: String,
    enum: ['learning', 'streak', 'social', 'collection', 'mastery', 'special'],
    required: true
  },
  
  // Visual Properties
  icon: String, // emoji or icon name
  image: String, // image URL/path
  color: {
    type: String,
    default: '#8B5CF6' // purple default
  },
  rarity: {
    type: String,
    enum: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
    default: 'common'
  },
  
  // Unlock Requirements
  requirements: {
    // Level requirements
    minLevel: {
      type: Number,
      default: 0
    },
    
    // Progress requirements
    lessonsCompleted: Number,
    streakDays: Number,
    totalExperience: Number,
    subjectMastery: [{
      subject: String,
      percentage: Number
    }],
    
    // Special conditions
    specialConditions: [String], // e.g., ['complete_first_lesson', 'perfect_quiz_score']
    
    // Time-based requirements
    timeframe: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'all-time']
    }
  },
  
  // Reward Values
  rewards: {
    experience: {
      type: Number,
      default: 0
    },
    coins: {
      type: Number,
      default: 0
    },
    gems: {
      type: Number,
      default: 0
    },
    
    // Unlockables
    characterUnlock: String, // character ID
    powerUps: [{
      type: String,
      quantity: Number
    }],
    customizations: [{
      type: String, // 'theme', 'avatar', 'title'
      item: String
    }]
  },
  
  // Progress Tracking
  isProgressive: {
    type: Boolean,
    default: false // true for achievements with progress bars
  },
  progressSteps: [{ // for progressive achievements
    step: Number,
    description: String,
    reward: {
      experience: Number,
      coins: Number,
      gems: Number
    }
  }],
  
  // Availability
  isActive: {
    type: Boolean,
    default: true
  },
  startDate: Date,
  endDate: Date, // for limited-time rewards
  
  // Metadata
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update updatedAt on save
rewardSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Static method to get rewards by category
rewardSchema.statics.getByCategory = function(category) {
  return this.find({ category, isActive: true }).sort({ rarity: 1, name: 1 });
};

// Static method to get available rewards for user level
rewardSchema.statics.getAvailableForLevel = function(level) {
  return this.find({ 
    isActive: true, 
    'requirements.minLevel': { $lte: level } 
  }).sort({ 'requirements.minLevel': 1 });
};

module.exports = mongoose.model('Reward', rewardSchema);
