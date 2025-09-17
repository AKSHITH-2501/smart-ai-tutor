const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  // Basic Lesson Info
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true,
    enum: ['mathematics', 'science', 'english', 'history', 'programming', 'art', 'music']
  },
  topic: {
    type: String,
    required: true
  },
  subtopic: String,
  
  // Difficulty & Prerequisites
  difficulty: {
    type: String,
    required: true,
    enum: ['beginner', 'intermediate', 'advanced']
  },
  prerequisites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson'
  }],
  recommendedAge: {
    min: Number,
    max: Number
  },
  
  // Timing & Structure
  estimatedDuration: {
    type: Number,
    required: true // in minutes
  },
  sections: [{
    type: {
      type: String,
      enum: ['introduction', 'explanation', 'example', 'practice', 'quiz', 'summary'],
      required: true
    },
    title: String,
    content: String,
    order: Number,
    estimatedTime: Number,
    
    // AI-Generated Content
    aiGenerated: {
      type: Boolean,
      default: false
    },
    generatedBy: {
      model: String,
      prompt: String,
      generatedAt: Date
    },
    
    // Interactive Elements
    interactive: {
      type: String,
      enum: ['none', 'quiz', 'drag-drop', 'fill-blank', 'code-editor', 'drawing']
    },
    media: {
      images: [String],
      videos: [String],
      audio: [String],
      animations: [String]
    }
  }],
  
  // Assessment
  quiz: {
    questions: [{
      question: String,
      type: {
        type: String,
        enum: ['multiple-choice', 'true-false', 'fill-blank', 'short-answer', 'code']
      },
      options: [String], // for multiple choice
      correctAnswer: String,
      explanation: String,
      points: {
        type: Number,
        default: 10
      },
      hints: [String],
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard']
      }
    }],
    passingScore: {
      type: Number,
      default: 70
    },
    maxAttempts: {
      type: Number,
      default: 3
    }
  },
  
  // Gamification
  rewards: {
    basePoints: {
      type: Number,
      default: 100
    },
    bonusPoints: {
      type: Number,
      default: 50
    },
    badges: [String], // Badge IDs that can be earned
    unlocks: [String] // What this lesson unlocks (characters, features, etc.)
  },
  
  // AI & Personalization
  aiAdaptations: [{
    userLevel: String,
    learningStyle: String,
    adaptedContent: String,
    adaptedExplanation: String,
    adaptedExamples: [String]
  }],
  
  // Character Integration
  recommendedCharacters: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Character'
  }],
  characterDialogue: [{
    characterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Character'
    },
    dialogues: [{
      trigger: String, // 'start', 'correct', 'incorrect', 'hint', 'complete'
      message: String
    }]
  }],
  
  // Metadata
  tags: [String],
  language: {
    type: String,
    default: 'en'
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: String,
    enum: ['admin', 'ai', 'community'],
    default: 'ai'
  },
  version: {
    type: Number,
    default: 1
  },
  
  // Analytics
  analytics: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    averageTime: {
      type: Number,
      default: 0
    },
    rating: {
      average: {
        type: Number,
        default: 5
      },
      count: {
        type: Number,
        default: 0
      }
    }
  }
}, {
  timestamps: true
});

// Indexes
lessonSchema.index({ subject: 1, difficulty: 1 });
lessonSchema.index({ tags: 1 });
lessonSchema.index({ isPublished: 1 });
lessonSchema.index({ 'analytics.completionRate': -1 });

// Virtual for difficulty score
lessonSchema.virtual('difficultyScore').get(function() {
  const scores = { beginner: 1, intermediate: 2, advanced: 3 };
  return scores[this.difficulty] || 1;
});

// Method to get personalized content for user
lessonSchema.methods.getPersonalizedContent = function(user) {
  // Find adaptation for user's level and learning style
  const adaptation = this.aiAdaptations.find(adapt => 
    adapt.userLevel === user.level.toString() && 
    adapt.learningStyle === user.learningStyle
  );
  
  return adaptation || {
    adaptedContent: this.sections.find(s => s.type === 'explanation')?.content,
    adaptedExplanation: this.description,
    adaptedExamples: []
  };
};

// Method to get character dialogue
lessonSchema.methods.getCharacterDialogue = function(characterId, trigger) {
  const charDialogue = this.characterDialogue.find(cd => 
    cd.characterId.toString() === characterId.toString()
  );
  
  if (!charDialogue) return null;
  
  const dialogue = charDialogue.dialogues.find(d => d.trigger === trigger);
  return dialogue?.message || null;
};

module.exports = mongoose.model('Lesson', lessonSchema);
