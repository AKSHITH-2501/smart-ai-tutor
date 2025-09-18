const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String, // e.g., 'MATH101', 'ENG201'
    required: true,
    unique: true,
    uppercase: true
  },
  description: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    enum: ['Mathematics', 'Science', 'English', 'History', 'Computer Science', 'Physics', 'Chemistry', 'Biology', 'Geography', 'Art', 'Music', 'Physical Education', 'Other'],
    required: true
  },
  
  // Academic Configuration
  gradingSystem: {
    type: String,
    enum: ['percentage', 'gpa', 'letter', 'points'],
    default: 'percentage'
  },
  maxScore: {
    type: Number,
    default: 100
  },
  passingScore: {
    type: Number,
    default: 60
  },
  weightage: {
    type: Number, // Importance of this subject (1-10)
    min: 1,
    max: 10,
    default: 5
  },
  
  // Difficulty and Prerequisites
  difficultyLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    default: 'beginner'
  },
  prerequisites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  
  // Learning Configuration
  recommendedStudyHours: {
    daily: {
      type: Number,
      default: 1 // hours per day
    },
    weekly: {
      type: Number,
      default: 7 // hours per week
    }
  },
  
  // Topics and Curriculum
  topics: [{
    name: {
      type: String,
      required: true
    },
    description: String,
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium'
    },
    estimatedHours: {
      type: Number,
      default: 2
    },
    isCompleted: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }],
  
  // Teacher/Instructor Information
  instructor: {
    name: String,
    email: String,
    department: String
  },
  
  // Academic Calendar
  schedule: {
    startDate: Date,
    endDate: Date,
    classTimings: [{
      day: {
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
      },
      startTime: String, // 'HH:MM'
      endTime: String,   // 'HH:MM'
      location: String
    }]
  },
  
  // Assessment Configuration
  assessmentTypes: [{
    type: {
      type: String,
      enum: ['assignment', 'quiz', 'test', 'project', 'presentation', 'lab', 'homework'],
      required: true
    },
    weightage: {
      type: Number, // Percentage contribution to final grade
      min: 0,
      max: 100
    },
    frequency: String // 'weekly', 'monthly', 'quarterly'
  }],
  
  // Performance Benchmarks
  performanceBenchmarks: {
    excellent: {
      type: Number,
      default: 90
    },
    good: {
      type: Number,
      default: 75
    },
    average: {
      type: Number,
      default: 60
    },
    needsImprovement: {
      type: Number,
      default: 40
    }
  },
  
  // Subject Status
  isActive: {
    type: Boolean,
    default: true
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  
  // User Association
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Study Resources
  resources: [{
    title: String,
    type: {
      type: String,
      enum: ['textbook', 'video', 'website', 'document', 'practice']
    },
    url: String,
    description: String,
    isRecommended: {
      type: Boolean,
      default: false
    }
  }]
}, {
  timestamps: true
});

// Indexes for better performance
subjectSchema.index({ createdBy: 1, isActive: 1 });
subjectSchema.index({ category: 1 });
subjectSchema.index({ code: 1 });

// Virtual for completion percentage
subjectSchema.virtual('completionPercentage').get(function() {
  if (this.topics.length === 0) return 0;
  const completedTopics = this.topics.filter(topic => topic.isCompleted).length;
  return Math.round((completedTopics / this.topics.length) * 100);
});

// Virtual for total estimated study hours
subjectSchema.virtual('totalEstimatedHours').get(function() {
  return this.topics.reduce((total, topic) => total + (topic.estimatedHours || 0), 0);
});

// Method to calculate current performance level
subjectSchema.methods.getPerformanceLevel = function(averageScore) {
  const benchmarks = this.performanceBenchmarks;
  
  if (averageScore >= benchmarks.excellent) return 'excellent';
  if (averageScore >= benchmarks.good) return 'good';
  if (averageScore >= benchmarks.average) return 'average';
  return 'needs-improvement';
};

// Method to get upcoming deadlines for this subject
subjectSchema.methods.getUpcomingDeadlines = async function() {
  const Assignment = mongoose.model('Assignment');
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  return await Assignment.find({
    subject: this._id,
    dueDate: { $gte: now, $lte: nextWeek },
    isCompleted: false
  }).sort({ dueDate: 1 });
};

// Method to calculate study efficiency
subjectSchema.methods.calculateStudyEfficiency = function(studyHours, performanceScore) {
  if (studyHours === 0) return 0;
  return Math.round((performanceScore / studyHours) * 10) / 10; // Efficiency ratio
};

// Static method to get subjects by category
subjectSchema.statics.getByCategory = function(category, userId) {
  return this.find({ 
    category: category, 
    createdBy: userId, 
    isActive: true 
  }).sort({ name: 1 });
};

// Static method to get active subjects for user
subjectSchema.statics.getActiveSubjects = function(userId) {
  return this.find({ 
    createdBy: userId, 
    isActive: true 
  }).sort({ weightage: -1, name: 1 });
};

module.exports = mongoose.model('Subject', subjectSchema);
