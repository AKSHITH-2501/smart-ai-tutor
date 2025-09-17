const mongoose = require('mongoose');

const TopicLessonPlanSchema = new mongoose.Schema({
  mainTopic: {
    type: String,
    required: true,
    trim: true
  },
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'intermediate'
  },
  lessons: [{
    title: String,
    content: String,
    explanation: String,
    examples: [String],
    difficulty: String,
    estimatedTime: Number,
    quizzes: {
      practice: {
        questions: [{
          id: String,
          question: String,
          options: [String],
          correctAnswer: Number,
          explanation: String,
          type: String
        }]
      },
      assessment: {
        questions: [{
          id: String,
          question: String,
          options: [String],
          correctAnswer: Number,
          explanation: String,
          type: String
        }]
      },
      multipleChoice: {
        questions: [{
          id: String,
          question: String,
          options: [String],
          correctAnswer: Number,
          explanation: String,
          type: String
        }]
      },
      trueFalse: {
        questions: [{
          id: String,
          question: String,
          options: [String],
          correctAnswer: Number,
          explanation: String,
          type: String
        }]
      },
      challenge: {
        questions: [{
          id: String,
          question: String,
          options: [String],
          correctAnswer: Number,
          explanation: String,
          type: String
        }]
      }
    }
  }],
  totalLessons: {
    type: Number,
    default: 0
  },
  metadata: {
    generatedAt: {
      type: Date,
      default: Date.now
    },
    estimatedStudyTime: String,
    lessonCount: Number,
    aiModel: String,
    generationTime: Number
  },
  accessHistory: [{
    accessedAt: {
      type: Date,
      default: Date.now
    },
    accessType: {
      type: String,
      enum: ['generated_request', 'user_access', 'system_access'],
      default: 'user_access'
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [String],
  generatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient querying
TopicLessonPlanSchema.index({ mainTopic: 1, difficulty: 1 });
TopicLessonPlanSchema.index({ createdBy: 1 });
TopicLessonPlanSchema.index({ generatedAt: -1 });

// Instance methods
TopicLessonPlanSchema.methods.addAccess = function(accessType, userId = null) {
  this.accessHistory.push({
    accessedAt: new Date(),
    accessType,
    userId
  });
  return this.save();
};

TopicLessonPlanSchema.methods.getAccessCount = function() {
  return this.accessHistory.length;
};

TopicLessonPlanSchema.methods.getLastAccessed = function() {
  if (this.accessHistory.length === 0) return null;
  return this.accessHistory[this.accessHistory.length - 1].accessedAt;
};

// Static methods
TopicLessonPlanSchema.statics.findByTopic = function(topic, difficulty = null) {
  const query = { mainTopic: { $regex: new RegExp(topic, 'i') } };
  if (difficulty) {
    query.difficulty = difficulty;
  }
  return this.find(query).sort({ generatedAt: -1 });
};

TopicLessonPlanSchema.statics.getPopularTopics = function(limit = 10) {
  return this.aggregate([
    {
      $group: {
        _id: '$mainTopic',
        count: { $sum: 1 },
        lastGenerated: { $max: '$generatedAt' },
        avgLessons: { $avg: '$totalLessons' }
      }
    },
    { $sort: { count: -1 } },
    { $limit: limit }
  ]);
};

module.exports = mongoose.model('TopicLessonPlan', TopicLessonPlanSchema);
