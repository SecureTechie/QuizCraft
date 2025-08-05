const express = require('express');
const { body, validationResult, param } = require('express-validator');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Result = require('../models/Result');
const { auth, lecturerOnly, studentOnly } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/quizzes
// @desc    Create a new quiz
// @access  Private (Lecturer only)
router.post('/', [
  auth,
  lecturerOnly,
  body('title')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Title must be between 3 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('subject')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Subject must be between 2 and 50 characters'),
  body('duration')
    .isInt({ min: 1, max: 300 })
    .withMessage('Duration must be between 1 and 300 minutes'),
  body('startTime')
    .isISO8601()
    .withMessage('Start time must be a valid date'),
  body('endTime')
    .isISO8601()
    .withMessage('End time must be a valid date'),
  body('questions')
    .isArray({ min: 1 })
    .withMessage('At least one question is required')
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

    const {
      title,
      description,
      subject,
      duration,
      startTime,
      endTime,
      questions,
      passingMarks,
      allowedStudents,
      isPublic,
      shuffleQuestions,
      showResults,
      allowRetake,
      maxAttempts,
      instructions
    } = req.body;

    // Validate that end time is after start time
    if (new Date(endTime) <= new Date(startTime)) {
      return res.status(400).json({
        success: false,
        message: 'End time must be after start time'
      });
    }

    // Validate that questions exist
    const questionDocs = await Question.find({ _id: { $in: questions } });
    if (questionDocs.length !== questions.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more questions not found'
      });
    }

    // Calculate total marks
    const totalMarks = questionDocs.reduce((sum, question) => sum + question.marks, 0);

    const quiz = new Quiz({
      title,
      description,
      subject,
      lecturer: req.user.id,
      questions,
      duration,
      totalMarks,
      passingMarks: passingMarks || Math.ceil(totalMarks * 0.6), // Default 60%
      startTime,
      endTime,
      allowedStudents,
      isPublic: isPublic || false,
      shuffleQuestions: shuffleQuestions || false,
      showResults: showResults !== undefined ? showResults : true,
      allowRetake: allowRetake || false,
      maxAttempts: maxAttempts || 1,
      instructions
    });

    await quiz.save();
    await quiz.populate('questions lecturer', 'questionText questionType marks name email');

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      quiz
    });

  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating quiz'
    });
  }
});

// @route   GET /api/quizzes
// @desc    Get all quizzes (filtered by role)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, subject, status } = req.query;
    const skip = (page - 1) * limit;

    let filter = {};
    
    // Role-based filtering
    if (req.user.role === 'lecturer') {
      filter.lecturer = req.user.id;
    } else if (req.user.role === 'student') {
      const now = new Date();
      filter.$or = [
        { isPublic: true },
        { allowedStudents: req.user.id }
      ];
      
      // Filter by status for students
      if (status === 'active') {
        filter.startTime = { $lte: now };
        filter.endTime = { $gte: now };
        filter.isActive = true;
      } else if (status === 'upcoming') {
        filter.startTime = { $gt: now };
        filter.isActive = true;
      } else if (status === 'completed') {
        filter.endTime = { $lt: now };
      }
    }

    // Subject filter
    if (subject) {
      filter.subject = new RegExp(subject, 'i');
    }

    const quizzes = await Quiz.find(filter)
      .populate('lecturer', 'name email department')
      .populate('questions', 'questionText questionType marks')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Quiz.countDocuments(filter);

    res.json({
      success: true,
      quizzes,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching quizzes'
    });
  }
});

// @route   GET /api/quizzes/:id
// @desc    Get quiz by ID
// @access  Private
router.get('/:id', [
  auth,
  param('id').isMongoId().withMessage('Invalid quiz ID')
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

    const quiz = await Quiz.findById(req.params.id)
      .populate('lecturer', 'name email department')
      .populate('questions');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check access permissions
    if (req.user.role === 'student') {
      const hasAccess = quiz.isPublic || 
                       quiz.allowedStudents.includes(req.user.id) ||
                       quiz.lecturer.toString() === req.user.id;
      
      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message: 'Access denied to this quiz'
        });
      }

      // For students, don't show correct answers before quiz completion
      if (quiz.status !== 'completed') {
        quiz.questions = quiz.questions.map(q => ({
          ...q.toObject(),
          correctAnswer: undefined,
          explanation: undefined
        }));
      }
    }

    res.json({
      success: true,
      quiz
    });

  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching quiz'
    });
  }
});

// @route   PUT /api/quizzes/:id
// @desc    Update quiz
// @access  Private (Lecturer only - own quizzes)
router.put('/:id', [
  auth,
  lecturerOnly,
  param('id').isMongoId().withMessage('Invalid quiz ID')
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

    const quiz = await Quiz.findById(req.params.id);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if lecturer owns this quiz
    if (quiz.lecturer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only update your own quizzes'
      });
    }

    // Check if quiz has already started
    if (quiz.status === 'active' || quiz.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update quiz that has already started'
      });
    }

    const allowedUpdates = [
      'title', 'description', 'subject', 'duration', 'startTime', 'endTime',
      'questions', 'passingMarks', 'allowedStudents', 'isPublic',
      'shuffleQuestions', 'showResults', 'allowRetake', 'maxAttempts',
      'instructions', 'isActive'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Recalculate total marks if questions are updated
    if (updates.questions) {
      const questionDocs = await Question.find({ _id: { $in: updates.questions } });
      updates.totalMarks = questionDocs.reduce((sum, question) => sum + question.marks, 0);
    }

    const updatedQuiz = await Quiz.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('lecturer questions', 'name email questionText questionType marks');

    res.json({
      success: true,
      message: 'Quiz updated successfully',
      quiz: updatedQuiz
    });

  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating quiz'
    });
  }
});

// @route   DELETE /api/quizzes/:id
// @desc    Delete quiz
// @access  Private (Lecturer only - own quizzes)
router.delete('/:id', [
  auth,
  lecturerOnly,
  param('id').isMongoId().withMessage('Invalid quiz ID')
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

    const quiz = await Quiz.findById(req.params.id);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if lecturer owns this quiz
    if (quiz.lecturer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only delete your own quizzes'
      });
    }

    // Check if quiz has results
    const resultCount = await Result.countDocuments({ quiz: req.params.id });
    if (resultCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete quiz that has student results. Consider deactivating instead.'
      });
    }

    await Quiz.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Quiz deleted successfully'
    });

  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting quiz'
    });
  }
});

// @route   GET /api/quizzes/:id/stats
// @desc    Get quiz statistics
// @access  Private (Lecturer only - own quizzes)
router.get('/:id/stats', [
  auth,
  lecturerOnly,
  param('id').isMongoId().withMessage('Invalid quiz ID')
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

    const quiz = await Quiz.findById(req.params.id);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check if lecturer owns this quiz
    if (quiz.lecturer.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only view stats for your own quizzes'
      });
    }

    const stats = await Result.getQuizStats(req.params.id);
    
    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get quiz stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching quiz statistics'
    });
  }
});

module.exports = router;