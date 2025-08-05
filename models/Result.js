const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quiz: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  answers: [{
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true
    },
    userAnswer: {
      type: mongoose.Schema.Types.Mixed, // Can be string, array, or object
      required: true
    },
    isCorrect: {
      type: Boolean,
      required: true
    },
    marksObtained: {
      type: Number,
      required: true,
      min: 0
    },
    timeSpent: {
      type: Number, // in seconds
      default: 0
    }
  }],
  totalMarks: {
    type: Number,
    required: true,
    min: 0
  },
  marksObtained: {
    type: Number,
    required: true,
    min: 0
  },
  percentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  grade: {
    type: String,
    enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'],
    required: true
  },
  isPassed: {
    type: Boolean,
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  timeTaken: {
    type: Number, // in minutes
    required: true
  },
  attemptNumber: {
    type: Number,
    required: true,
    min: 1
  },
  isSubmitted: {
    type: Boolean,
    default: true
  },
  submissionType: {
    type: String,
    enum: ['manual', 'auto', 'timeout'],
    default: 'manual'
  },
  feedback: {
    type: String,
    trim: true,
    maxlength: [1000, 'Feedback cannot exceed 1000 characters']
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound indexes for better query performance
resultSchema.index({ student: 1, quiz: 1 });
resultSchema.index({ quiz: 1, createdAt: -1 });
resultSchema.index({ student: 1, createdAt: -1 });
resultSchema.index({ grade: 1 });
resultSchema.index({ percentage: -1 });

// Calculate percentage and grade before saving
resultSchema.pre('save', function(next) {
  // Calculate percentage
  this.percentage = this.totalMarks > 0 ? (this.marksObtained / this.totalMarks) * 100 : 0;
  
  // Calculate grade based on percentage
  if (this.percentage >= 95) {
    this.grade = 'A+';
  } else if (this.percentage >= 90) {
    this.grade = 'A';
  } else if (this.percentage >= 85) {
    this.grade = 'B+';
  } else if (this.percentage >= 80) {
    this.grade = 'B';
  } else if (this.percentage >= 75) {
    this.grade = 'C+';
  } else if (this.percentage >= 70) {
    this.grade = 'C';
  } else if (this.percentage >= 60) {
    this.grade = 'D';
  } else {
    this.grade = 'F';
  }
  
  // Calculate time taken in minutes
  if (this.startTime && this.endTime) {
    this.timeTaken = Math.round((this.endTime - this.startTime) / (1000 * 60));
  }
  
  next();
});

// Static method to get student statistics
resultSchema.statics.getStudentStats = async function(studentId) {
  const stats = await this.aggregate([
    { $match: { student: mongoose.Types.ObjectId(studentId) } },
    {
      $group: {
        _id: null,
        totalQuizzes: { $sum: 1 },
        averageScore: { $avg: '$percentage' },
        highestScore: { $max: '$percentage' },
        lowestScore: { $min: '$percentage' },
        totalTimeTaken: { $sum: '$timeTaken' },
        passedQuizzes: {
          $sum: { $cond: [{ $eq: ['$isPassed', true] }, 1, 0] }
        }
      }
    }
  ]);
  
  return stats[0] || {
    totalQuizzes: 0,
    averageScore: 0,
    highestScore: 0,
    lowestScore: 0,
    totalTimeTaken: 0,
    passedQuizzes: 0
  };
};

// Static method to get quiz statistics
resultSchema.statics.getQuizStats = async function(quizId) {
  const stats = await this.aggregate([
    { $match: { quiz: mongoose.Types.ObjectId(quizId) } },
    {
      $group: {
        _id: null,
        totalAttempts: { $sum: 1 },
        averageScore: { $avg: '$percentage' },
        highestScore: { $max: '$percentage' },
        lowestScore: { $min: '$percentage' },
        passRate: {
          $avg: { $cond: [{ $eq: ['$isPassed', true] }, 1, 0] }
        },
        averageTimeTaken: { $avg: '$timeTaken' }
      }
    }
  ]);
  
  return stats[0] || {
    totalAttempts: 0,
    averageScore: 0,
    highestScore: 0,
    lowestScore: 0,
    passRate: 0,
    averageTimeTaken: 0
  };
};

// Virtual for formatted time taken
resultSchema.virtual('formattedTimeTaken').get(function() {
  const hours = Math.floor(this.timeTaken / 60);
  const minutes = this.timeTaken % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
});

// Ensure virtuals are included in JSON
resultSchema.set('toJSON', { virtuals: true });
resultSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Result', resultSchema);