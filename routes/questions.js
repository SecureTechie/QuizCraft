const express = require('express');
const { body, validationResult, param } = require('express-validator');
const Question = require('../models/Question');
const { auth, lecturerOnly } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/questions
// @desc    Create a new question
// @access  Private (Lecturer only)
router.post('/', [
  auth,
  lecturerOnly,
  body('questionText')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Question text must be between 10 and 1000 characters'),
  body('questionType')
    .isIn(['multiple-choice', 'true-false', 'short-answer', 'essay'])
    .withMessage('Invalid question type'),
  body('subject')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Subject must be between 2 and 50 characters'),
  body('marks')
    .isFloat({ min: 0.5, max: 100 })
    .withMessage('Marks must be between 0.5 and 100'),
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Difficulty must be easy, medium, or hard')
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
      questionText,
      questionType,
      options,
      correctAnswer,
      explanation,
      marks,
      difficulty,
      subject,
      topic,
      tags,
      imageUrl
    } = req.body;

    // Validate options for multiple choice and true/false questions
    if (questionType === 'multiple-choice') {
      if (!options || options.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Multiple choice questions must have at least 2 options'
        });
      }
      
      const correctOptions = options.filter(option => option.isCorrect);
      if (correctOptions.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Multiple choice questions must have at least one correct answer'
        });
      }
    }

    if (questionType === 'true-false') {
      if (!options || options.length !== 2) {
        return res.status(400).json({
          success: false,
          message: 'True/False questions must have exactly 2 options'
        });
      }
      
      const correctOptions = options.filter(option => option.isCorrect);
      if (correctOptions.length !== 1) {
        return res.status(400).json({
          success: false,
          message: 'True/False questions must have exactly one correct answer'
        });
      }
    }

    // Validate correct answer for short answer and essay questions
    if ((questionType === 'short-answer' || questionType === 'essay') && !correctAnswer) {
      return res.status(400).json({
        success: false,
        message: `${questionType} questions must have a correct answer`
      });
    }

    const question = new Question({
      questionText,
      questionType,
      options: questionType === 'multiple-choice' || questionType === 'true-false' ? options : undefined,
      correctAnswer: questionType === 'short-answer' || questionType === 'essay' ? correctAnswer : undefined,
      explanation,
      marks,
      difficulty: difficulty || 'medium',
      subject,
      topic,
      createdBy: req.user.id,
      tags: tags || [],
      imageUrl
    });

    await question.save();
    await question.populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Question created successfully',
      question
    });

  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating question'
    });
  }
});

// @route   GET /api/questions
// @desc    Get all questions (lecturer's own questions)
// @access  Private (Lecturer only)
router.get('/', auth, lecturerOnly, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      subject,
      questionType,
      difficulty,
      topic,
      search
    } = req.query;
    
    const skip = (page - 1) * limit;

    // Build filter
    let filter = { createdBy: req.user.id, isActive: true };

    if (subject) {
      filter.subject = new RegExp(subject, 'i');
    }

    if (questionType) {
      filter.questionType = questionType;
    }

    if (difficulty) {
      filter.difficulty = difficulty;
    }

    if (topic) {
      filter.topic = new RegExp(topic, 'i');
    }

    if (search) {
      filter.$or = [
        { questionText: new RegExp(search, 'i') },
        { tags: new RegExp(search, 'i') }
      ];
    }

    const questions = await Question.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Question.countDocuments(filter);

    res.json({
      success: true,
      questions,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching questions'
    });
  }
});

// @route   GET /api/questions/:id
// @desc    Get question by ID
// @access  Private (Lecturer only - own questions)
router.get('/:id', [
  auth,
  lecturerOnly,
  param('id').isMongoId().withMessage('Invalid question ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID',
        errors: errors.array()
      });
    }

    const question = await Question.findById(req.params.id)
      .populate('createdBy', 'name email');

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Check if lecturer owns this question
    if (question.createdBy._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only view your own questions'
      });
    }

    res.json({
      success: true,
      question
    });

  } catch (error) {
    console.error('Get question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching question'
    });
  }
});

// @route   PUT /api/questions/:id
// @desc    Update question
// @access  Private (Lecturer only - own questions)
router.put('/:id', [
  auth,
  lecturerOnly,
  param('id').isMongoId().withMessage('Invalid question ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID',
        errors: errors.array()
      });
    }

    const question = await Question.findById(req.params.id);
    
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Check if lecturer owns this question
    if (question.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only update your own questions'
      });
    }

    const allowedUpdates = [
      'questionText', 'questionType', 'options', 'correctAnswer',
      'explanation', 'marks', 'difficulty', 'subject', 'topic',
      'tags', 'imageUrl', 'isActive'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const updatedQuestion = await Question.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    res.json({
      success: true,
      message: 'Question updated successfully',
      question: updatedQuestion
    });

  } catch (error) {
    console.error('Update question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating question'
    });
  }
});

// @route   DELETE /api/questions/:id
// @desc    Delete question (soft delete)
// @access  Private (Lecturer only - own questions)
router.delete('/:id', [
  auth,
  lecturerOnly,
  param('id').isMongoId().withMessage('Invalid question ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID',
        errors: errors.array()
      });
    }

    const question = await Question.findById(req.params.id);
    
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Check if lecturer owns this question
    if (question.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied - you can only delete your own questions'
      });
    }

    // Soft delete - set isActive to false
    question.isActive = false;
    await question.save();

    res.json({
      success: true,
      message: 'Question deleted successfully'
    });

  } catch (error) {
    console.error('Delete question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting question'
    });
  }
});

// @route   GET /api/questions/subjects/list
// @desc    Get list of subjects for lecturer's questions
// @access  Private (Lecturer only)
router.get('/subjects/list', auth, lecturerOnly, async (req, res) => {
  try {
    const subjects = await Question.distinct('subject', {
      createdBy: req.user.id,
      isActive: true
    });

    res.json({
      success: true,
      subjects
    });

  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching subjects'
    });
  }
});

// @route   GET /api/questions/topics/list
// @desc    Get list of topics for a subject
// @access  Private (Lecturer only)
router.get('/topics/list', auth, lecturerOnly, async (req, res) => {
  try {
    const { subject } = req.query;
    
    let filter = {
      createdBy: req.user.id,
      isActive: true,
      topic: { $ne: null, $ne: '' }
    };

    if (subject) {
      filter.subject = subject;
    }

    const topics = await Question.distinct('topic', filter);

    res.json({
      success: true,
      topics
    });

  } catch (error) {
    console.error('Get topics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching topics'
    });
  }
});

// @route   POST /api/questions/bulk
// @desc    Create multiple questions at once
// @access  Private (Lecturer only)
router.post('/bulk', [
  auth,
  lecturerOnly,
  body('questions')
    .isArray({ min: 1, max: 50 })
    .withMessage('Must provide 1-50 questions')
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

    const { questions } = req.body;
    const createdQuestions = [];
    const failedQuestions = [];

    for (let i = 0; i < questions.length; i++) {
      try {
        const questionData = {
          ...questions[i],
          createdBy: req.user.id
        };

        const question = new Question(questionData);
        await question.save();
        createdQuestions.push(question);
      } catch (error) {
        failedQuestions.push({
          index: i,
          question: questions[i],
          error: error.message
        });
      }
    }

    res.status(201).json({
      success: true,
      message: `${createdQuestions.length} questions created successfully`,
      createdQuestions,
      failedQuestions,
      summary: {
        total: questions.length,
        created: createdQuestions.length,
        failed: failedQuestions.length
      }
    });

  } catch (error) {
    console.error('Bulk create questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating questions'
    });
  }
});

module.exports = router;