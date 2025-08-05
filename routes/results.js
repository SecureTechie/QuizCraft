const express = require('express');
const { body, validationResult, param } = require('express-validator');
const Result = require('../models/Result');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const { auth, studentOnly, lecturerOnly } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/results/submit
// @desc    Submit quiz answers
// @access  Private (Student only)
router.post('/submit', [
  auth,
  studentOnly,
  body('quizId')
    .isMongoId()
    .withMessage('Invalid quiz ID'),
  body('answers')
    .isArray({ min: 1 })
    .withMessage('At least one answer is required'),
  body('startTime')
    .isISO8601()
    .withMessage('Start time must be a valid date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { quizId, answers, startTime, submissionType = 'manual' } = req.body;

    // Get quiz with questions
    const quiz = await Quiz.findById(quizId).populate('questions');
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if quiz is active
    const now = new Date();
    if (now < quiz.startTime || now > quiz.endTime || !quiz.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Quiz is not currently active'
      });
    }

    // Check student access
    const hasAccess = quiz.isPublic || quiz.allowedStudents.includes(req.user.id);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this quiz'
      });
    }

    // Check if student has already attempted this quiz
    const existingAttempts = await Result.countDocuments({
      student: req.user.id,
      quiz: quizId
    });

    if (!quiz.allowRetake && existingAttempts > 0) {
      return res.status(400).json({
        success: false,
        message: 'You have already attempted this quiz'
      });
    }

    if (existingAttempts >= quiz.maxAttempts) {
      return res.status(400).json({
        success: false,
        message: `Maximum attempts (${quiz.maxAttempts}) reached for this quiz`
      });
    }

    // Process answers
    const processedAnswers = [];
    let totalMarksObtained = 0;

    for (const answer of answers) {
      const question = quiz.questions.find(q => q._id.toString() === answer.questionId);
      if (!question) {
        continue;
      }

      const isCorrect = question.checkAnswer(answer.userAnswer);
      const marksObtained = isCorrect ? question.marks : 0;
      
      processedAnswers.push({
        question: question._id,
        userAnswer: answer.userAnswer,
        isCorrect: isCorrect !== null ? isCorrect : false,
        marksObtained,
        timeSpent: answer.timeSpent || 0
      });

      if (isCorrect) {
        totalMarksObtained += question.marks;
      }
    }

    // Calculate results
    const percentage = quiz.totalMarks > 0 ? (totalMarksObtained / quiz.totalMarks) * 100 : 0;
    const isPassed = totalMarksObtained >= quiz.passingMarks;
    const endTime = new Date();
    const attemptNumber = existingAttempts + 1;

    // Create result
    const result = new Result({
      student: req.user.id,
      quiz: quizId,
      answers: processedAnswers,
      totalMarks: quiz.totalMarks,
      marksObtained: totalMarksObtained,
      percentage,
      isPassed,
      startTime: new Date(startTime),
      endTime,
      attemptNumber,
      submissionType
    });

    await result.save();
    await result.populate('student quiz', 'name email title subject');

    res.status(201).json({
      success: true,
      message: 'Quiz submitted successfully',
      result: {
        id: result._id,
        totalMarks: result.totalMarks,
        marksObtained: result.marksObtained,
        percentage: result.percentage,
        grade: result.grade,
        isPassed: result.isPassed,
        timeTaken: result.timeTaken,
        attemptNumber: result.attemptNumber
      }
    });

  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting quiz'
    });
  }
});

// @route   GET /api/results/student
// @desc    Get student's quiz results
// @access  Private (Student only)
router.get('/student', auth, studentOnly, async (req, res) => {
  try {
    const { page = 1, limit = 10, quizId } = req.query;
    const skip = (page - 1) * limit;

    let filter = { student: req.user.id };
    if (quizId) {
      filter.quiz = quizId;
    }

    const results = await Result.find(filter)
      .populate('quiz', 'title subject lecturer totalMarks passingMarks')
      .populate('quiz.lecturer', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Result.countDocuments(filter);

    res.json({
      success: true,
      results,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get student results error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching results'
    });
  }
});

// @route   GET /api/results/quiz/:quizId
// @desc    Get all results for a quiz (lecturer only)
// @access  Private (Lecturer only)
router.get('/quiz/:quizId', [
  auth,
  lecturerOnly,
  param('quizId').isMongoId().withMessage('Invalid quiz ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
        errors: errors.array()
      });
    }

    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    // Check if lecturer owns this quiz
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (quiz.lecturer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only view results for your own quizzes'
      });
    }

    const results = await Result.find({ quiz: req.params.quizId })
      .populate('student', 'name email studentId department')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Result.countDocuments({ quiz: req.params.quizId });

    res.json({
      success: true,
      results,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get quiz results error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching quiz results'
    });
  }
});

// @route   GET /api/results/:id
// @desc    Get detailed result by ID
// @access  Private
router.get('/:id', [
  auth,
  param('id').isMongoId().withMessage('Invalid result ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid result ID',
        errors: errors.array()
      });
    }

    const result = await Result.findById(req.params.id)
      .populate('student', 'name email studentId department')
      .populate('quiz', 'title subject lecturer showResults')
      .populate('answers.question');

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Result not found'
      });
    }

    // Check access permissions
    const isStudent = req.user.role === 'student' && result.student._id.toString() === req.user.id;
    const isLecturer = req.user.role === 'lecturer' && result.quiz.lecturer.toString() === req.user.id;
    
    if (!isStudent && !isLecturer) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this result'
      });
    }

    // For students, check if results should be shown
    if (isStudent && !result.quiz.showResults) {
      return res.status(403).json({
        success: false,
        message: 'Results are not available for viewing'
      });
    }

    res.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Get result error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching result'
    });
  }
});

// @route   GET /api/results/student/stats
// @desc    Get student statistics
// @access  Private (Student only)
router.get('/student/stats', auth, studentOnly, async (req, res) => {
  try {
    const stats = await Result.getStudentStats(req.user.id);
    
    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get student stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching student statistics'
    });
  }
});

// @route   PUT /api/results/:id/review
// @desc    Add review/feedback to result
// @access  Private (Lecturer only)
router.put('/:id/review', [
  auth,
  lecturerOnly,
  param('id').isMongoId().withMessage('Invalid result ID'),
  body('feedback')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Feedback cannot exceed 1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const result = await Result.findById(req.params.id).populate('quiz');
    
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Result not found'
      });
    }

    // Check if lecturer owns the quiz
    if (result.quiz.lecturer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only review results for your own quizzes'
      });
    }

    const { feedback } = req.body;

    result.feedback = feedback;
    result.reviewedBy = req.user.id;
    result.reviewedAt = new Date();

    await result.save();

    res.json({
      success: true,
      message: 'Review added successfully',
      result
    });

  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding review'
    });
  }
});

module.exports = router;