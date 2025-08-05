const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
    maxlength: [1000, 'Question text cannot exceed 1000 characters']
  },
  questionType: {
    type: String,
    enum: ['multiple-choice', 'true-false', 'short-answer', 'essay'],
    required: [true, 'Question type is required']
  },
  options: [{
    text: {
      type: String,
      required: true,
      trim: true
    },
    isCorrect: {
      type: Boolean,
      default: false
    }
  }],
  correctAnswer: {
    type: String,
    trim: true
  },
  explanation: {
    type: String,
    trim: true,
    maxlength: [500, 'Explanation cannot exceed 500 characters']
  },
  marks: {
    type: Number,
    required: [true, 'Marks are required'],
    min: [0.5, 'Minimum marks should be 0.5'],
    max: [100, 'Maximum marks should be 100']
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true
  },
  topic: {
    type: String,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  imageUrl: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  usageCount: {
    type: Number,
    default: 0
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
questionSchema.index({ createdBy: 1 });
questionSchema.index({ subject: 1 });
questionSchema.index({ questionType: 1 });
questionSchema.index({ difficulty: 1 });
questionSchema.index({ tags: 1 });
questionSchema.index({ createdAt: -1 });

// Validation for multiple choice questions
questionSchema.pre('save', function(next) {
  if (this.questionType === 'multiple-choice') {
    if (!this.options || this.options.length < 2) {
      return next(new Error('Multiple choice questions must have at least 2 options'));
    }
    
    const correctOptions = this.options.filter(option => option.isCorrect);
    if (correctOptions.length === 0) {
      return next(new Error('Multiple choice questions must have at least one correct answer'));
    }
  }
  
  if (this.questionType === 'true-false') {
    if (!this.options || this.options.length !== 2) {
      return next(new Error('True/False questions must have exactly 2 options'));
    }
    
    const correctOptions = this.options.filter(option => option.isCorrect);
    if (correctOptions.length !== 1) {
      return next(new Error('True/False questions must have exactly one correct answer'));
    }
  }
  
  this.updatedAt = Date.now();
  next();
});

// Method to check if an answer is correct
questionSchema.methods.checkAnswer = function(userAnswer) {
  switch (this.questionType) {
    case 'multiple-choice':
      if (Array.isArray(userAnswer)) {
        const correctOptionIds = this.options
          .filter(option => option.isCorrect)
          .map(option => option._id.toString());
        return userAnswer.every(id => correctOptionIds.includes(id)) &&
               correctOptionIds.every(id => userAnswer.includes(id));
      } else {
        const correctOption = this.options.find(option => option.isCorrect);
        return correctOption && correctOption._id.toString() === userAnswer;
      }
    
    case 'true-false':
      const correctOption = this.options.find(option => option.isCorrect);
      return correctOption && correctOption._id.toString() === userAnswer;
    
    case 'short-answer':
      return this.correctAnswer && 
             this.correctAnswer.toLowerCase().trim() === userAnswer.toLowerCase().trim();
    
    case 'essay':
      // Essay questions require manual grading
      return null;
    
    default:
      return false;
  }
};

// Method to get correct answer for display
questionSchema.methods.getCorrectAnswer = function() {
  switch (this.questionType) {
    case 'multiple-choice':
    case 'true-false':
      return this.options.filter(option => option.isCorrect);
    
    case 'short-answer':
    case 'essay':
      return this.correctAnswer;
    
    default:
      return null;
  }
};

module.exports = mongoose.model('Question', questionSchema);