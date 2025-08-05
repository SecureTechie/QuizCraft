const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Quiz title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true
  },
  lecturer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  }],
  duration: {
    type: Number,
    required: [true, 'Quiz duration is required'],
    min: [1, 'Duration must be at least 1 minute'],
    max: [300, 'Duration cannot exceed 300 minutes']
  },
  totalMarks: {
    type: Number,
    default: 0
  },
  passingMarks: {
    type: Number,
    default: 0
  },
  startTime: {
    type: Date,
    required: [true, 'Start time is required']
  },
  endTime: {
    type: Date,
    required: [true, 'End time is required']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  allowedStudents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  shuffleQuestions: {
    type: Boolean,
    default: false
  },
  showResults: {
    type: Boolean,
    default: true
  },
  allowRetake: {
    type: Boolean,
    default: false
  },
  maxAttempts: {
    type: Number,
    default: 1,
    min: 1
  },
  instructions: {
    type: String,
    trim: true,
    maxlength: [1000, 'Instructions cannot exceed 1000 characters']
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better query performance
quizSchema.index({ lecturer: 1 });
quizSchema.index({ subject: 1 });
quizSchema.index({ startTime: 1, endTime: 1 });
quizSchema.index({ isActive: 1 });
quizSchema.index({ createdAt: -1 });

// Validate that end time is after start time
quizSchema.pre('save', function(next) {
  if (this.endTime <= this.startTime) {
    next(new Error('End time must be after start time'));
  } else {
    this.updatedAt = Date.now();
    next();
  }
});

// Virtual for quiz status
quizSchema.virtual('status').get(function() {
  const now = new Date();
  if (now < this.startTime) {
    return 'upcoming';
  } else if (now >= this.startTime && now <= this.endTime) {
    return 'active';
  } else {
    return 'completed';
  }
});

// Virtual for time remaining
quizSchema.virtual('timeRemaining').get(function() {
  const now = new Date();
  if (now >= this.endTime) {
    return 0;
  } else if (now < this.startTime) {
    return this.endTime - this.startTime;
  } else {
    return this.endTime - now;
  }
});

// Ensure virtuals are included in JSON
quizSchema.set('toJSON', { virtuals: true });
quizSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Quiz', quizSchema);