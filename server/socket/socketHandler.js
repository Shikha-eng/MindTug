import Game from '../models/Game.js';
import User from '../models/User.js';
import School from '../models/School.js';
import aiService from '../services/aiService.js';
import GameHistory from '../models/GameHistory.js';

// Store active socket connections
const activeConnections = new Map();
const roomSockets = new Map(); // roomCode -> Set of socket IDs
const questionTimers = new Map(); // roomCode -> setTimeout ID
const matchmakingQueue = new Map(); // schoolId -> Array of waiting students

export const handleSocketConnection = (io, socket) => {
  console.log(`✅ New client connected: ${socket.id}`);
  
  activeConnections.set(socket.id, {
    socketId: socket.id,
    userId: null,
    roomCode: null
  });

  // Handle joining a game room
  socket.on('join-room', async (data) => {
    try {
      const { roomCode, userId, username, avatar, gender } = data;
      
      const game = await Game.findOne({ roomCode });
      if (!game) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      // Add player if not already in game
      const existingPlayer = game.players.find(p => p.userId.toString() === userId);
      if (!existingPlayer) {
       await Game.findOneAndUpdate(
         { roomCode, 'players.userId': { $ne: userId } }, // only if not already added
         { $push: { players: { userId, username, avatar, gender, score: 0, answers: [] } } },
         { new: true }
);
      }

      // Join socket room
      socket.join(roomCode);
      
      // Track connection
      const connection = activeConnections.get(socket.id);
      connection.userId = userId;
      connection.roomCode = roomCode;
      
      if (!roomSockets.has(roomCode)) {
        roomSockets.set(roomCode, new Set());
      }
      roomSockets.get(roomCode).add(socket.id);

      // Notify room
      io.to(roomCode).emit('player-joined', {
        game: game.toObject(),
        message: `${username} joined the game`
      });

      console.log(`👤 ${username} joined room ${roomCode}`);
    } catch (error) {
      console.error('Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // Handle joining as spectator (teacher)
  socket.on('join-room-spectator', async (data) => {
    try {
      const { roomCode, userId, username, role } = data;
      
      const game = await Game.findOne({ roomCode });
      if (!game) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      // Join socket room as spectator (don't add as player)
      socket.join(roomCode);
      
      // Track connection
      const connection = activeConnections.get(socket.id);
      connection.userId = userId;
      connection.roomCode = roomCode;
      connection.role = role;
      
      if (!roomSockets.has(roomCode)) {
        roomSockets.set(roomCode, new Set());
      }
      roomSockets.get(roomCode).add(socket.id);

      // Send current game state to spectator
      socket.emit('spectator-joined', {
        game: game.toObject(),
        message: `${username} joined as ${role}`
      });

      console.log(`👁️ ${username} joined room ${roomCode} as ${role} (spectator)`);
    } catch (error) {
      console.error('Error joining room as spectator:', error);
      socket.emit('error', { message: 'Failed to join room as spectator' });
    }
  });

  // Handle automatic matchmaking based on similar scores
  socket.on('find-match', async (data) => {
    try {
      const { userId, username, avatar, gender, schoolId } = data;
      
      // Get user's current score and school info
      const user = await User.findById(userId);
      if (!user) {
        socket.emit('error', { message: 'User not found' });
        return;
      }

      const userScore = user.stats?.totalScore || 0;
      
      // Get school with partner information
      const school = await School.findById(schoolId).populate('interschoolPartners', '_id interschoolEnabled');
      if (!school) {
        socket.emit('error', { message: 'School not found' });
        return;
      }
      
      // Initialize queue for this school if it doesn't exist
      if (!matchmakingQueue.has(schoolId)) {
        matchmakingQueue.set(schoolId, []);
      }
      
      const queue = matchmakingQueue.get(schoolId);
      
      // Check if user is already in queue
      const alreadyInQueue = queue.find(p => p.userId === userId);
      if (alreadyInQueue) {
        socket.emit('matchmaking-status', { 
          status: 'searching',
          message: 'Already searching for a match...' 
        });
        return;
      }

      // Find available game rooms for this school
      const availableGames = await Game.find({
        school: schoolId,
        status: 'waiting',
        'players.0': { $exists: false } // Room has no players yet
      }).sort({ createdAt: 1 });

      if (availableGames.length === 0) {
        socket.emit('error', { 
          message: 'No available battle rooms. Ask your teacher to create a battle first.' 
        });
        return;
      }

      // Build list of schools to search (own school + partner schools if enabled)
      const schoolsToSearch = [schoolId];
      if (school.interschoolEnabled && school.interschoolPartners.length > 0) {
        // Only include partner schools that also have inter-school enabled
        school.interschoolPartners.forEach(partner => {
          if (partner.interschoolEnabled) {
            schoolsToSearch.push(partner._id.toString());
          }
        });
      }

      // Look for matching opponent in queues with similar score
      let bestMatch = null;
      let minScoreDiff = Infinity;
      let matchSchoolId = null;
      let isInterschool = false;
      
      // First, prioritize same-school matches
      const sameSchoolQueue = matchmakingQueue.get(schoolId) || [];
      for (const player of sameSchoolQueue) {
        const scoreDiff = Math.abs(player.score - userScore);
        if (scoreDiff < minScoreDiff) {
          minScoreDiff = scoreDiff;
          bestMatch = player;
          matchSchoolId = schoolId;
          isInterschool = false;
        }
      }

      // If no good same-school match and inter-school is enabled, check partner schools
      if ((!bestMatch || minScoreDiff > 100) && school.interschoolEnabled) {
        for (const partnerSchool of school.interschoolPartners) {
          if (!partnerSchool.interschoolEnabled) continue;
          
          const partnerSchoolId = partnerSchool._id.toString();
          const partnerQueue = matchmakingQueue.get(partnerSchoolId) || [];
          
          for (const player of partnerQueue) {
            const scoreDiff = Math.abs(player.score - userScore);
            if (scoreDiff < minScoreDiff) {
              minScoreDiff = scoreDiff;
              bestMatch = player;
              matchSchoolId = partnerSchoolId;
              isInterschool = true;
            }
          }
        }
      }

      // If we found a good match (score difference < 100 or any match after 10s)
      const now = Date.now();
      if (bestMatch && (minScoreDiff <= 100 || (now - bestMatch.joinedAt > 10000))) {
        // Remove matched player from their queue
        matchmakingQueue.set(
          matchSchoolId,
          matchmakingQueue.get(matchSchoolId).filter(p => p.userId !== bestMatch.userId)
        );

        // Assign both players to the first available room
        const gameRoom = availableGames[0];
        const roomCode = gameRoom.roomCode;

        // Mark game as inter-school if applicable
        if (isInterschool) {
          gameRoom.interschool = true;
          gameRoom.participatingSchools = [schoolId, matchSchoolId];
        }

        // Add both players to the game
        await Game.findOneAndUpdate(
          { roomCode },
          {
            $push: {
              players: {
                $each: [
                  { userId: bestMatch.userId, username: bestMatch.username, avatar: bestMatch.avatar, gender: bestMatch.gender, score: 0, answers: [] },
                  { userId, username, avatar, gender, score: 0, answers: [] }
                ]
              }
            },
            interschool: isInterschool || false,
            participatingSchools: isInterschool ? [schoolId, matchSchoolId] : [schoolId]
          },
          { new: true }
        );

        // Join both players to socket room
        socket.join(roomCode);
        io.to(bestMatch.socketId).socketsJoin(roomCode);
        
        // Track connections
        const connection = activeConnections.get(socket.id);
        connection.userId = userId;
        connection.roomCode = roomCode;
        
        const matchConnection = activeConnections.get(bestMatch.socketId);
        if (matchConnection) {
          matchConnection.userId = bestMatch.userId;
          matchConnection.roomCode = roomCode;
        }
        
        if (!roomSockets.has(roomCode)) {
          roomSockets.set(roomCode, new Set());
        }
        roomSockets.get(roomCode).add(socket.id);
        roomSockets.get(roomCode).add(bestMatch.socketId);

        // Update game and fetch fresh data
        const updatedGame = await Game.findOne({ roomCode });
        updatedGame.status = 'active';
        updatedGame.startedAt = new Date();
        updatedGame.currentQuestionStartTime = new Date();
        updatedGame.pendingAnswers = [];
        await updatedGame.save();

        // Notify both players that match was found
        io.to(roomCode).emit('match-found', {
          opponent: {
            player1: { username: bestMatch.username, avatar: bestMatch.avatar, score: bestMatch.score },
            player2: { username, avatar, score: userScore }
          },
          roomCode,
          isInterschool,
          message: isInterschool ? '🌍 Inter-school match found! Starting battle...' : 'Match found! Starting battle...'
        });

        // Start the game automatically
        setTimeout(async () => {
          io.to(roomCode).emit('game-started', {
            game: updatedGame.toObject(),
            currentQuestion: updatedGame.questions[0],
            questionTimeLimit: updatedGame.questionTimeLimit
          });

          // Start question timer
          startQuestionTimer(io, roomCode, updatedGame.questionTimeLimit);
        }, 2000); // 2 second delay to show match found message

        console.log(`🎯 ${isInterschool ? 'Inter-school' : 'Same-school'} match found! ${bestMatch.username} (${bestMatch.score}) vs ${username} (${userScore}) in room ${roomCode}`);
      } else {
        // No suitable match found, add to queue
        queue.push({
          userId,
          username,
          avatar,
          gender,
          score: userScore,
          socketId: socket.id,
          joinedAt: Date.now(),
          schoolId
        });
        
        const searchScope = school.interschoolEnabled && school.interschoolPartners.length > 0 
          ? 'Searching across schools...' 
          : 'Searching in your school...';
        
        socket.emit('matchmaking-status', { 
          status: 'searching',
          message: searchScope,
          queuePosition: queue.length,
          interschoolEnabled: school.interschoolEnabled
        });

        console.log(`⏳ ${username} (score: ${userScore}) added to matchmaking queue for school ${schoolId}`);
      }
      
    } catch (error) {
      console.error('Error in matchmaking:', error);
      socket.emit('error', { message: 'Failed to find match' });
    }
  });

  // Handle cancel matchmaking
  socket.on('cancel-matchmaking', async (data) => {
    try {
      const { userId, schoolId } = data;
      
      if (matchmakingQueue.has(schoolId)) {
        const queue = matchmakingQueue.get(schoolId);
        matchmakingQueue.set(
          schoolId,
          queue.filter(p => p.userId !== userId)
        );
        
        socket.emit('matchmaking-cancelled', { 
          message: 'Matchmaking cancelled' 
        });
        
        console.log(`❌ Matchmaking cancelled for user ${userId}`);
      }
    } catch (error) {
      console.error('Error cancelling matchmaking:', error);
    }
  });

  // Handle starting the game
  socket.on('start-game', async (data) => {
    try {
      const { roomCode } = data;
      
      const game = await Game.findOne({ roomCode });
      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }

      if (game.players.length < 2) {
        socket.emit('error', { message: 'Need at least 2 players to start' });
        return;
      }

      game.status = 'active';
      game.startedAt = new Date();
      game.currentQuestionStartTime = new Date();
      game.pendingAnswers = [];
      await game.save();

      io.to(roomCode).emit('game-started', {
        game: game.toObject(),
        currentQuestion: game.questions[0],
        questionTimeLimit: game.questionTimeLimit
      });

      // Start question timer
      startQuestionTimer(io, roomCode, game.questionTimeLimit);

      console.log(`🎮 Game started in room ${roomCode}`);
    } catch (error) {
      console.error('Error starting game:', error);
      socket.emit('error', { message: 'Failed to start game' });
    }
  });

  // Handle answer submission
  socket.on('submit-answer', async (data) => {
    try {
      const { roomCode, userId, questionId, answer } = data;

      const game = await Game.findOne({ roomCode });
      if (!game) {
        socket.emit('error', { message: 'Game not found' });
        return;
      }

      if (game.status !== 'active') {
        console.log(`⚠️ Game ${roomCode} is not active (status: ${game.status}), ignoring submission`);
        return;
      }

      const question = game.questions.find(q => q.id === questionId);
      if (!question) {
        socket.emit('error', { message: 'Question not found' });
        return;
      }

      // Check if player already submitted for this question
      const alreadySubmitted = game.pendingAnswers.some(
        pa => pa.userId.toString() === userId
      );

      if (alreadySubmitted) {
        console.log(`⚠️ User ${userId} already submitted for this question in room ${roomCode}`);
        socket.emit('error', { message: 'You have already submitted your answer' });
        return;
      }

      // Add answer to pending answers
      game.pendingAnswers.push({
        userId,
        answer: answer || '', // Empty answer if time ran out
        submittedAt: new Date()
      });
      await game.save();

      // Notify the player that answer was submitted
      socket.emit('answer-submitted', {
        message: 'Answer submitted! Waiting for other player...'
      });

      console.log(`📝 Answer submitted by user ${userId} in room ${roomCode} (${game.pendingAnswers.length}/${game.players.length})`);

      // Check if both players have submitted
      if (game.pendingAnswers.length >= game.players.length) {
        console.log(`✅ All ${game.players.length} players submitted in room ${roomCode}, evaluating early...`);
        // Clear the timer since all submitted
        clearQuestionTimer(roomCode);
        // Evaluate immediately
        await evaluatePendingAnswers(io, roomCode);
      } else {
        console.log(`⏳ Waiting for ${game.players.length - game.pendingAnswers.length} more player(s) in room ${roomCode}`);
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      socket.emit('error', { message: 'Failed to submit answer' });
    }
  });

  // Handle chat messages
  socket.on('chat-message', async (data) => {
    try {
      const { roomCode, username, message } = data;
      
      io.to(roomCode).emit('chat-message', {
        username,
        message,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Error sending chat message:', error);
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    const connection = activeConnections.get(socket.id);
    
    if (connection && connection.roomCode) {
      const sockets = roomSockets.get(connection.roomCode);
      if (sockets) {
        sockets.delete(socket.id);
        
        if (sockets.size === 0) {
          roomSockets.delete(connection.roomCode);
        }
      }
      
      io.to(connection.roomCode).emit('player-disconnected', {
        userId: connection.userId,
        message: 'A player disconnected'
      });
    }
    
    // Remove from matchmaking queue if present
    if (connection && connection.userId) {
      for (const [schoolId, queue] of matchmakingQueue.entries()) {
        const filteredQueue = queue.filter(p => p.socketId !== socket.id);
        if (filteredQueue.length !== queue.length) {
          matchmakingQueue.set(schoolId, filteredQueue);
          console.log(`🗑️ Removed disconnected user from matchmaking queue for school ${schoolId}`);
        }
      }
    }
    
    activeConnections.delete(socket.id);
    console.log(`❌ Client disconnected: ${socket.id}`);
  });
};

// Helper function to start question timer
function startQuestionTimer(io, roomCode, timeLimit) {
  // Clear existing timer if any
  clearQuestionTimer(roomCode);

  const startTime = Date.now();
  console.log(`⏱️ Starting ${timeLimit}s timer for room ${roomCode} at ${new Date(startTime).toISOString()}`);

  // Broadcast initial timer state
  io.to(roomCode).emit('timer-sync', {
    timeRemaining: timeLimit,
    serverTime: Date.now()
  });

  // Broadcast timer updates every second for synchronization
  const tickInterval = setInterval(() => {
    const elapsed = (Date.now() - startTime) / 1000;
    const remaining = Math.max(0, Math.ceil(timeLimit - elapsed));
    
    io.to(roomCode).emit('timer-sync', {
      timeRemaining: remaining,
      serverTime: Date.now()
    });

    // Stop broadcasting when timer expires
    if (remaining <= 0) {
      clearInterval(tickInterval);
    }
  }, 1000);

  const timerId = setTimeout(async () => {
    clearInterval(tickInterval);
    const endTime = Date.now();
    const actualDuration = (endTime - startTime) / 1000;
    console.log(`⏰ Timer expired for room ${roomCode} after ${actualDuration.toFixed(2)}s, evaluating answers...`);
    
    // Double-check the timer still exists (wasn't cleared)
    if (questionTimers.has(roomCode)) {
      await evaluatePendingAnswers(io, roomCode);
    } else {
      console.log(`⚠️ Timer for room ${roomCode} was already cleared, skipping evaluation`);
    }
  }, timeLimit * 1000);

  // Store both timeout and interval for cleanup
  questionTimers.set(roomCode, { timerId, tickInterval });
}

// Helper function to clear question timer
function clearQuestionTimer(roomCode) {
  const timerData = questionTimers.get(roomCode);
  if (timerData) {
    if (timerData.timerId) clearTimeout(timerData.timerId);
    if (timerData.tickInterval) clearInterval(timerData.tickInterval);
    questionTimers.delete(roomCode);
    console.log(`🛑 Cleared timer for room ${roomCode}`);
  }
}

// Helper function to evaluate all pending answers
async function evaluatePendingAnswers(io, roomCode) {
  try {
    const game = await Game.findOne({ roomCode });
    if (!game || game.status !== 'active') {
      console.log(`⚠️ Cannot evaluate - game ${roomCode} not found or not active`);
      return;
    }

    const currentQuestion = game.questions[game.currentQuestionIndex];
    if (!currentQuestion) {
      console.log(`⚠️ Cannot evaluate - no current question in room ${roomCode}`);
      return;
    }

    console.log(`🔍 Evaluating answers for room ${roomCode}:`);
    console.log(`   - Submitted answers: ${game.pendingAnswers.length}`);
    console.log(`   - Total players: ${game.players.length}`);
    console.log(`   - Question ${game.currentQuestionIndex + 1}/${game.questions.length}`);

    // Evaluate each submitted answer
    const evaluations = [];
    for (const pending of game.pendingAnswers) {
      console.log(`   - Evaluating answer from user ${pending.userId}: "${pending.answer.substring(0, 50)}${pending.answer.length > 50 ? '...' : ''}"`);
      const evaluation = await aiService.evaluateAnswer(
        currentQuestion.text,
        currentQuestion.correctAnswerKey,
        pending.answer
      );
      evaluations.push({
        userId: pending.userId,
        answer: pending.answer,
        score: evaluation.score,
        feedback: evaluation.feedback
      });
    }

    // For players who didn't submit, add zero score
    for (const player of game.players) {
      const submitted = game.pendingAnswers.some(
        pa => pa.userId.toString() === player.userId.toString()
      );
      if (!submitted) {
        console.log(`   - User ${player.userId} (${player.username}) did NOT submit - giving 0 score`);
        evaluations.push({
          userId: player.userId,
          answer: '',
          score: 0,
          feedback: 'No answer submitted in time'
        });
      }
    }

    // Update all player scores and answers atomically
    for (const evaluation of evaluations) {
      const playerIndex = game.players.findIndex(
        p => p.userId.toString() === evaluation.userId.toString()
      );
      
      if (playerIndex !== -1) {
        game.players[playerIndex].score += evaluation.score;
        game.players[playerIndex].answers.push({
          questionId: currentQuestion.id,
          answer: evaluation.answer,
          score: evaluation.score,
          feedback: evaluation.feedback,
          timestamp: new Date()
        });
      }
    }

    // Update rope position
    game.updateRopePosition();

    // Clear pending answers
    game.pendingAnswers = [];

    await game.save();

    // Broadcast evaluations to all players
    io.to(roomCode).emit('answers-evaluated', {
      evaluations,
      game: game.toObject(),
      ropePosition: game.ropePosition
    });

    console.log(`✅ Evaluated all answers for room ${roomCode}`);

    // Move to next question after a short delay
    setTimeout(async () => {
      const updatedGame = await Game.findOne({ roomCode });
      if (!updatedGame || updatedGame.status !== 'active') {
        return;
      }

      updatedGame.currentQuestionIndex += 1;

      // Check if there are more questions
      if (updatedGame.currentQuestionIndex >= updatedGame.questions.length) {
        // All questions completed, end game and show final results
        console.log(`🏁 All questions completed in room ${roomCode}, ending game...`);
        await endGame(io, updatedGame);
        return;
      }

      // Start next question
      updatedGame.currentQuestionStartTime = new Date();
      updatedGame.pendingAnswers = [];
      await updatedGame.save();

      const nextQuestion = updatedGame.questions[updatedGame.currentQuestionIndex];
      io.to(roomCode).emit('next-question', {
        game: updatedGame.toObject(),
        currentQuestion: nextQuestion,
        questionTimeLimit: updatedGame.questionTimeLimit
      });

      // Start timer for next question
      startQuestionTimer(io, roomCode, updatedGame.questionTimeLimit);

      console.log(`➡️ Moving to question ${updatedGame.currentQuestionIndex + 1} in room ${roomCode}`);
    }, 3000); // 3 second delay to show results

  } catch (error) {
    console.error('Error evaluating pending answers:', error);
  }
}

// Helper function to end game
async function endGame(io, game) {
  // Clear question timer
  clearQuestionTimer(game.roomCode);
  
  game.status = 'completed';
  game.completedAt = new Date();
  
  // Determine winner
  if (game.players.length === 2) {
    game.winner = game.players[0].score > game.players[1].score 
      ? game.players[0].userId 
      : game.players[1].userId;
  }
  
  await game.save();

  // Create game history
  const duration = Math.floor((game.completedAt - game.startedAt) / 1000);
  await GameHistory.create({
    gameId: game._id,
    roomCode: game.roomCode,
    players: game.players.map(p => ({
      userId: p.userId,
      username: p.username,
      finalScore: p.score,
      answersCount: p.answers.length
    })),
    winner: game.winner,
    duration,
    questionsCount: game.questions.length
  });

  // Update player stats
  for (const player of game.players) {
    const user = await User.findById(player.userId);
    if (user) {
      user.stats.gamesPlayed++;
      user.stats.totalScore += player.score;
      
      const isWinner = game.winner && game.winner.toString() === player.userId.toString();
      
      if (isWinner) {
        user.stats.gamesWon++;
        // Winner gets bonus XP
        const xpReward = user.calculateXPReward(player.score, 'medium', 50); // 50 bonus for winning
        user.addXP(xpReward);
      } else {
        // Loser still gets some XP for participation
        const xpReward = user.calculateXPReward(player.score, 'medium', 10);
        user.addXP(xpReward);
      }
      
      // Check for perfect score (all answers correct with high scores)
      const avgAnswerScore = player.answers.length > 0 
        ? player.answers.reduce((sum, a) => sum + a.score, 0) / player.answers.length 
        : 0;
      if (avgAnswerScore >= 95) {
        user.stats.perfectScores++;
      }
      
      user.updateAverageScore();
      user.checkAchievements();
      await user.save();
    }
  }

  io.to(game.roomCode).emit('game-ended', {
    game: game.toObject(),
    winner: game.winner
  });

  console.log(`🏁 Game ended in room ${game.roomCode}`);
}
