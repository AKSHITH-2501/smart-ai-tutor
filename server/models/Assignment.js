const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  // Basic Information
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  type: {
    type: String,
    enum: ['assignment', 'quiz', 'test', 'project', 'presentation', 'lab', 'homework', 'exam'],
    required: true
  },
  
  // Subject Association
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  
  // Academic Details
  totalMarks: {
    type: Number,
    required: true,
    min: 0
  },
  passingMarks: {
    type: Number,
    required: true,
    min: 0
  },
  weightage: {
    type: Number, // Percentage contribution to subject grade
    min: 0,
    max: 100,
    default: 10
  },
  
  // Timeline
  assignedDate: {
    type: Date,
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: true
  },
  submissionDate: Date,
  
  // Difficulty and Topics
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', 'expert'],
    default: 'medium'
  },
  topics: [{
    type: String,
    trim: true
  }],
  learningObjectives: [{
    type: String,
    trim: true
  }],
  
  // Instructions and Requirements
  instructions: {
    type: String,
    trim: true
  },
  requirements: [{
    type: String,
    trim: true
  }],
  resources: [{
    title: String,
    url: String,
    type: {
      type: String,
      enum: ['reading', 'video', 'document', 'website', 'tool']
    }
  }],
  
  // Submission Details
  submissionFormat: {
    type: String,
    enum: ['online', 'physical', 'presentation', 'code', 'document'],
    default: 'online'
  },
  allowLateSubmission: {
    type: Boolean,
    default: false
  },
  latePenalty: {
    type: Number, // Percentage deduction per day
    default: 10,
    min: 0,
    max: 100
  },
  
  // Performance Data
  score: {
    obtained: {
      type: Number,
      min: 0
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100
    },
    grade: String, // A, B, C, D, F or custom grading
    feedback: String
  },
  
  // Status Tracking
  status: {
    type: String,
    enum: ['assigned', 'in-progress', 'submitted', 'graded', 'late', 'missed'],
    default: 'assigned'
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  
  // Time Tracking
  timeSpent: {
    type: Number, // in minutes
    default: 0
  },
  estimatedTime: {
    type: Number, // in minutes
    default: 60
  },
  
  // Study Sessions Related to this Assignment
  studySessions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudySession'
  }],
  
  // User Association
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Reminders and Notifications
  reminders: [{
    type: {
      type: String,
      enum: ['start', 'midway', 'final', 'overdue']
    },
    scheduledAt: Date,
    sent: {
      type: Boolean,
      default: false
    },
    sentAt: Date
  }],
  
  // Performance Analytics
  analytics: {
    attempts: {
      type: Number,
      default: 0
    },
    timeToComplete: Number, // in minutes
    difficultyRating: {
      type: Number, // Student's rating 1-5
      min: 1,
      max: 5
    },
    helpRequested: {
      type: Boolean,
      default: false
    },
    mistakes: [{
      topic: String,
      description: String,
      frequency: {
        type: Number,
        default: 1
      }
    }]
  },
  
  // AI Recommendations
  aiInsights: {
    recommendedStudyTime: Number, // in minutes
    suggestedResources: [String],
    difficultyPrediction: String,
    completionProbability: Number, // 0-100
    lastUpdated: Date
  }
}, {
  timestamps: true
});

// Indexes for better performance
assignmentSchema.index({ student: 1, subject: 1 });
assignmentSchema.index({ dueDate: 1, status: 1 });
assignmentSchema.index({ subject: 1, type: 1 });
assignmentSchema.index({ student: 1, isCompleted: 1 });

// Virtual for days until due
assignmentSchema.virtual('daysUntilDue').get(function() {
  if (!this.dueDate) return null;
  const now = new Date();
  const due = new Date(this.dueDate);
  const diffTime = due - now;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

// Virtual for is overdue
assignmentSchema.virtual('isOverdue').get(function() {
  return this.dueDate && new Date() > this.dueDate && !this.isCompleted;
});

// Virtual for completion percentage (for multi-part assignments)
assignmentSchema.virtual('completionPercentage').get(function() {
  if (this.status === 'completed' || this.isCompleted) return 100;
  if (this.status === 'in-progress') return 50;
  if (this.status === 'assigned') return 0;
  return 0;
});

// Method to calculate performance score
assignmentSchema.methods.calculatePerformance = function() {
  if (!this.score.obtained || !this.totalMarks) return null;
  
  const percentage = (this.score.obtained / this.totalMarks) * 100;
  const efficiency = this.timeSpent > 0 ? percentage / (this.timeSpent / 60) : 0;
  
  return {
    percentage: Math.round(percentage * 10) / 10,
    efficiency: Math.round(efficiency * 10) / 10,
    grade: this.score.grade,
    status: percentage >= this.passingMarks ? 'passed' : 'failed'
  };
};

// Method to update status based on current state
assignmentSchema.methods.updateStatus = function() {
  const now = new Date();
  
  if (this.isCompleted) {
    this.status = 'graded';
  } else if (this.submissionDate) {
    this.status = 'submitted';
  } else if (now > this.dueDate) {
    this.status = 'late';
  } else if (this.timeSpent > 0) {
    this.status = 'in-progress';
  } else {
    this.status = 'assigned';
  }
  
  return this.status;
};

// Method to schedule reminders
assignmentSchema.methods.scheduleReminders = function() {
  const reminders = [];
  const dueDate = new Date(this.dueDate);
  const now = new Date();
  
  // Start reminder (when assigned)
  if (now < dueDate) {
    reminders.push({
      type: 'start',
      scheduledAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) // 1 day from now
    });
  }
  
  // Midway reminder (halfway to due date)
  const midwayDate = new Date((now.getTime() + dueDate.getTime()) / 2);
  if (midwayDate > now && midwayDate < dueDate) {
    reminders.push({
      type: 'midway',
      scheduledAt: midwayDate
    });
  }
  
  // Final reminder (1 day before due)
  const finalReminderDate = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
  if (finalReminderDate > now) {
    reminders.push({
      type: 'final',
      scheduledAt: finalReminderDate
    });
  }
  
  this.reminders = reminders;
  return reminders;
};

// Static method to get upcoming assignments
assignmentSchema.statics.getUpcoming = function(userId, days = 7) {
  const now = new Date();
  const futureDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  
  return this.find({
    student: userId,
    dueDate: { $gte: now, $lte: futureDate },
    isCompleted: false
  }).populate('subject').sort({ dueDate: 1 });
};

// Static method to get overdue assignments
assignmentSchema.statics.getOverdue = function(userId) {
  const now = new Date();
  
  return this.find({
    student: userId,
    dueDate: { $lt: now },
    isCompleted: false
  }).populate('subject').sort({ dueDate: 1 });
};

// Static method to get assignments by subject
assignmentSchema.statics.getBySubject = function(subjectId, userId) {
  return this.find({
    subject: subjectId,
    student: userId
  }).sort({ dueDate: -1 });
};

// Static method to calculate subject performance
assignmentSchema.statics.calculateSubjectPerformance = async function(subjectId, userId) {
  const assignments = await this.find({
    subject: subjectId,
    student: userId,
    isCompleted: true,
    'score.obtained': { $exists: true }
  });
  
  if (assignments.length === 0) return null;
  
  const totalObtained = assignments.reduce((sum, assignment) => 
    sum + (assignment.score.obtained || 0), 0
  );
  const totalMarks = assignments.reduce((sum, assignment) => 
    sum + assignment.totalMarks, 0
  );
  
  const averagePercentage = (totalObtained / totalMarks) * 100;
  const totalTimeSpent = assignments.reduce((sum, assignment) => 
    sum + (assignment.timeSpent || 0), 0
  );
  
  return {
    averagePercentage: Math.round(averagePercentage * 10) / 10,
    totalAssignments: assignments.length,
    totalTimeSpent: totalTimeSpent,
    efficiency: totalTimeSpent > 0 ? Math.round((averagePercentage / (totalTimeSpent / 60)) * 10) / 10 : 0
  };
};

module.exports = mongoose.model('Assignment', assignmentSchema);
