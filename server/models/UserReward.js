const mongoose = require('mongoose');

const userRewardSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reward: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Reward',
    required: true
  },
  
  // Earning Details
  earnedAt: {
    type: Date,
    default: Date.now
  },
  earnedLevel: Number, // user level when earned
  
  // Progress Tracking (for progressive achievements)
  currentProgress: {
    type: Number,
    default: 0
  },
  maxProgress: Number, // target for completion
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: Date,
  
  // Progress Steps (for multi-step achievements)
  completedSteps: [{
    step: Number,
    completedAt: Date,
    reward: {
      experience: Number,
      coins: Number,
      gems: Number
    }
  }],
  
  // Display Settings
  isDisplayed: {
    type: Boolean,
    default: false // whether user has seen the reward notification
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  isVisible: {
    type: Boolean,
    default: true // user can hide rewards from their profile
  },
  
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

// Create compound index for efficient queries
userRewardSchema.index({ user: 1, reward: 1 }, { unique: true });
userRewardSchema.index({ user: 1, earnedAt: -1 });
userRewardSchema.index({ user: 1, isCompleted: 1 });

// Update updatedAt on save
userRewardSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Instance method to update progress
userRewardSchema.methods.updateProgress = function(newProgress) {
  this.currentProgress = Math.min(newProgress, this.maxProgress || newProgress);
  if (this.maxProgress && this.currentProgress >= this.maxProgress) {
    this.isCompleted = true;
    this.completedAt = new Date();
  }
  return this.save();
};

// Static method to get user's rewards
userRewardSchema.statics.getUserRewards = function(userId, options = {}) {
  const query = { user: userId };
  
  if (options.completed !== undefined) {
    query.isCompleted = options.completed;
  }
  
  if (options.visible !== undefined) {
    query.isVisible = options.visible;
  }
  
  return this.find(query)
    .populate('reward')
    .sort({ earnedAt: -1 });
};

// Static method to get user's progress on specific reward
userRewardSchema.statics.getUserProgress = function(userId, rewardId) {
  return this.findOne({ user: userId, reward: rewardId });
};

module.exports = mongoose.model('UserReward', userRewardSchema);
