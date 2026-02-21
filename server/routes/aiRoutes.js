import express from 'express';
import aiService from '../services/aiService.js';

const router = express.Router();

// Generate questions from syllabus
router.post('/generate-questions', async (req, res) => {
  try {
    const { syllabus, questionCount = 5 } = req.body;

    if (!syllabus) {
      return res.status(400).json({ 
        error: 'Syllabus text is required' 
      });
    }

    const questions = await aiService.generateQuestions(syllabus, questionCount);

    res.json({
      success: true,
      questions,
      count: questions.length
    });
  } catch (error) {
    console.error('Error generating questions:', error);
    res.status(500).json({ 
      error: 'Failed to generate questions',
      details: error.message 
    });
  }
});

// Evaluate a single answer
router.post('/evaluate-answer', async (req, res) => {
  try {
    const { questionText, correctAnswerKey, studentAnswer } = req.body;

    if (!questionText || !correctAnswerKey || !studentAnswer) {
      return res.status(400).json({ 
        error: 'Question text, correct answer key, and student answer are required' 
      });
    }

    const evaluation = await aiService.evaluateAnswer(
      questionText,
      correctAnswerKey,
      studentAnswer
    );

    res.json({
      success: true,
      evaluation
    });
  } catch (error) {
    console.error('Error evaluating answer:', error);
    res.status(500).json({ 
      error: 'Failed to evaluate answer',
      details: error.message 
    });
  }
});

// Analyze syllabus and extract topics
router.post('/analyze-syllabus', async (req, res) => {
  try {
    const { syllabus } = req.body;

    if (!syllabus) {
      return res.status(400).json({ 
        error: 'Syllabus text is required' 
      });
    }

    const topics = await aiService.analyzeSyllabus(syllabus);

    res.json({
      success: true,
      topics,
      count: topics.length
    });
  } catch (error) {
    console.error('Error analyzing syllabus:', error);
    res.status(500).json({ 
      error: 'Failed to analyze syllabus',
      details: error.message 
    });
  }
});

// Batch evaluate multiple answers
router.post('/evaluate-batch', async (req, res) => {
  try {
    const { evaluations } = req.body;

    if (!evaluations || !Array.isArray(evaluations)) {
      return res.status(400).json({ 
        error: 'Evaluations array is required' 
      });
    }

    const results = [];

    for (const item of evaluations) {
      try {
        const evaluation = await aiService.evaluateAnswer(
          item.questionText,
          item.correctAnswerKey,
          item.studentAnswer
        );
        results.push({
          success: true,
          questionId: item.questionId,
          evaluation
        });
      } catch (error) {
        results.push({
          success: false,
          questionId: item.questionId,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      results,
      totalProcessed: results.length
    });
  } catch (error) {
    console.error('Error batch evaluating:', error);
    res.status(500).json({ 
      error: 'Failed to batch evaluate',
      details: error.message 
    });
  }
});

export default router;
