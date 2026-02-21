import express from 'express';
import Game from '../models/Game.js';
import User from '../models/User.js';
import aiService from '../services/aiService.js';

const router = express.Router();

// Create a new game
router.post('/create', async (req, res) => {
  try {
    const { teacherId, syllabus, questionCount = 5 } = req.body;

    if (!teacherId || !syllabus) {
      return res.status(400).json({ 
        error: 'Teacher ID and syllabus are required' 
      });
    }

    // Check if teacher has registered a school
    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(403).json({ error: 'Invalid teacher ID' });
    }

    if (!teacher.school) {
      return res.status(403).json({ 
        error: 'Please register your school before creating battles',
        requiresSchool: true
      });
    }

    // Generate unique room code
    let roomCode;
    let isUnique = false;
    
    while (!isUnique) {
      roomCode = Game.generateRoomCode();
      const existing = await Game.findOne({ roomCode });
      if (!existing) isUnique = true;
    }

    // Generate questions using AI
    const questions = await aiService.generateQuestions(syllabus, questionCount);

    // Create game
    const game = await Game.create({
      roomCode,
      teacherId,
      school: teacher.school,
      syllabus,
      questions,
      status: 'waiting'
    });

    res.status(201).json({
      success: true,
      game: game.toObject(),
      roomCode
    });
  } catch (error) {
    console.error('Error creating game:', error);
    res.status(500).json({ 
      error: 'Failed to create game',
      details: error.message 
    });
  }
});

// Get game by room code
router.get('/:roomCode', async (req, res) => {
  try {
    const { roomCode } = req.params;

    const game = await Game.findOne({ roomCode })
      .populate('teacherId', 'username email')
      .populate('players.userId', 'username avatar stats');

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json({
      success: true,
      game: game.toObject()
    });
  } catch (error) {
    console.error('Error fetching game:', error);
    res.status(500).json({ 
      error: 'Failed to fetch game',
      details: error.message 
    });
  }
});

// Join a game
router.post('/join', async (req, res) => {
  try {
    const { roomCode, userId, username, avatar } = req.body;

    if (!roomCode || !userId) {
      return res.status(400).json({ 
        error: 'Room code and user ID are required' 
      });
    }

    // Check if student is approved
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'student') {
      if (!user.school || user.schoolApprovalStatus !== 'approved') {
        return res.status(403).json({ 
          error: 'You must be an approved student of a school to join battles',
          requiresApproval: true,
          approvalStatus: user.schoolApprovalStatus || 'none'
        });
      }
    }

    const game = await Game.findOne({ roomCode });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    if (game.status !== 'waiting') {
      return res.status(400).json({ error: 'Game already started' });
    }

    // Check if player already in game
    const existingPlayer = game.players.find(
      p => p.userId.toString() === userId
    );

    if (existingPlayer) {
      return res.json({
        success: true,
        message: 'Already in game',
        game: game.toObject()
      });
    }

    // Add player
    game.players.push({
      userId,
      username,
      avatar,
      score: 0,
      answers: []
    });

    await game.save();

    res.json({
      success: true,
      game: game.toObject()
    });
  } catch (error) {
    console.error('Error joining game:', error);
    res.status(500).json({ 
      error: 'Failed to join game',
      details: error.message 
    });
  }
});

// Get game history
router.get('/history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const games = await Game.find({
      'players.userId': userId,
      status: 'completed'
    })
    .sort({ completedAt: -1 })
    .limit(20)
    .populate('teacherId', 'username')
    .populate('winner', 'username');

    res.json({
      success: true,
      games: games.map(g => g.toObject())
    });
  } catch (error) {
    console.error('Error fetching game history:', error);
    res.status(500).json({ 
      error: 'Failed to fetch game history',
      details: error.message 
    });
  }
});

// Start game
router.post('/:roomCode/start', async (req, res) => {
  try {
    const { roomCode } = req.params;

    const game = await Game.findOne({ roomCode });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    if (game.status !== 'waiting') {
      return res.status(400).json({ error: 'Game already started or completed' });
    }

    if (game.players.length < 2) {
      return res.status(400).json({ error: 'Need at least 2 players to start' });
    }

    game.status = 'active';
    game.startedAt = new Date();
    await game.save();

    res.json({
      success: true,
      game: game.toObject()
    });
  } catch (error) {
    console.error('Error starting game:', error);
    res.status(500).json({ 
      error: 'Failed to start game',
      details: error.message 
    });
  }
});

// Submit answer
router.post('/:roomCode/answer', async (req, res) => {
  try {
    const { roomCode } = req.params;
    const { userId, questionId, answer, timeSpent } = req.body;

    if (!userId || !questionId || !answer) {
      return res.status(400).json({ 
        error: 'User ID, question ID, and answer are required' 
      });
    }

    const game = await Game.findOne({ roomCode });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    if (game.status !== 'active') {
      return res.status(400).json({ error: 'Game is not active' });
    }

    // Find player
    const player = game.players.find(p => p.userId.toString() === userId);

    if (!player) {
      return res.status(404).json({ error: 'Player not found in game' });
    }

    // Check if already answered this question
    const existingAnswer = player.answers.find(a => a.questionId === questionId);
    if (existingAnswer) {
      return res.status(400).json({ error: 'Already answered this question' });
    }

    // Find question
    const question = game.questions.find(q => q.id === questionId);

    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    // Evaluate answer using AI if available
    let score = 0;
    let aiEvaluation = null;

    try {
      if (question.correctAnswerKey) {
        aiEvaluation = await aiService.evaluateAnswer(
          question.text,
          question.correctAnswerKey,
          answer
        );
        score = aiEvaluation.score;
      }
    } catch (aiError) {
      console.warn('AI evaluation failed, using default scoring:', aiError.message);
      // Fallback scoring
      score = 50; // Default partial credit
    }

    // Add answer to player
    player.answers.push({
      questionId,
      answer,
      score,
      timeSpent: timeSpent || 0,
      aiEvaluation: aiEvaluation ? aiEvaluation.feedback : null
    });

    // Update player score
    player.score += score;

    await game.save();

    res.json({
      success: true,
      score,
      aiEvaluation,
      game: game.toObject()
    });
  } catch (error) {
    console.error('Error submitting answer:', error);
    res.status(500).json({ 
      error: 'Failed to submit answer',
      details: error.message 
    });
  }
});

// Update game status
router.patch('/:roomCode/status', async (req, res) => {
  try {
    const { roomCode } = req.params;
    const { status } = req.body;

    if (!status || !['waiting', 'active', 'completed'].includes(status)) {
      return res.status(400).json({ 
        error: 'Valid status required (waiting, active, completed)' 
      });
    }

    const game = await Game.findOne({ roomCode });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    game.status = status;

    if (status === 'completed') {
      game.completedAt = new Date();
      
      // Determine winner
      const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);
      if (sortedPlayers.length > 0) {
        game.winner = sortedPlayers[0].userId;
      }
    }

    await game.save();

    res.json({
      success: true,
      game: game.toObject()
    });
  } catch (error) {
    console.error('Error updating game status:', error);
    res.status(500).json({ 
      error: 'Failed to update game status',
      details: error.message 
    });
  }
});

// Get active games by teacher
router.get('/teacher/:teacherId/active', async (req, res) => {
  try {
    const { teacherId } = req.params;

    const games = await Game.find({
      teacherId,
      status: { $in: ['waiting', 'active'] }
    })
    .populate('players.userId', 'username avatar')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      games: games.map(g => g.toObject())
    });
  } catch (error) {
    console.error('Error fetching active games:', error);
    res.status(500).json({ 
      error: 'Failed to fetch active games',
      details: error.message 
    });
  }
});

// Delete game (cleanup)
router.delete('/:roomCode', async (req, res) => {
  try {
    const { roomCode } = req.params;

    const game = await Game.findOneAndDelete({ roomCode });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json({
      success: true,
      message: 'Game deleted'
    });
  } catch (error) {
    console.error('Error deleting game:', error);
    res.status(500).json({ 
      error: 'Failed to delete game',
      details: error.message 
    });
  }
});

export default router;
