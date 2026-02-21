import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useGame } from '../context/GameContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, ArrowLeft, Trophy, Clock } from 'lucide-react';
import TugOfWarGame from '../components/TugOfWarGame';

export default function GameBattle() {
  const { user } = useUser();
  const { gameState, currentQuestion, submitAnswer, nextQuestion, leaveGame, startGame } = useGame();
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [questionTimer, setQuestionTimer] = useState(59); // Countdown timer for current question
  const [gameTime, setGameTime] = useState(0); // Total game time
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Question countdown timer - synchronized from server
  useEffect(() => {
    // Update local timer from server-synchronized time remaining
    if (gameState.status === 'active' && typeof gameState.timeRemaining === 'number') {
      setQuestionTimer(gameState.timeRemaining);
      
      // Auto-submit when timer reaches 0 (only for students)
      if (gameState.timeRemaining === 0 && !gameState.hasSubmittedAnswer && user?.role === 'student') {
        console.log('⏰ Time\'s up! Auto-submitting answer for', user.username, ':', answer || '(empty)');
        handleAutoSubmit();
      }
    }
  }, [gameState.status, gameState.timeRemaining, gameState.hasSubmittedAnswer, user?.role]);

  // Total game timer
  useEffect(() => {
    if (gameState.status === 'active') {
      const interval = setInterval(() => {
        setGameTime(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [gameState.status]);

  // Prevent accidental page close/navigation during active battle
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      // Show confirmation only when game is waiting or active
      if (gameState.status === 'waiting' || gameState.status === 'active') {
        e.preventDefault();
        e.returnValue = 'You are in an ongoing battle. Do you really want to leave?';
        return 'You are in an ongoing battle. Do you really want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [gameState.status]);

  const handleAutoSubmit = () => {
    if (!gameState.hasSubmittedAnswer && currentQuestion && user?.role === 'student' && !isSubmitting) {
      console.log('🔄 Executing auto-submit for', user.username);
      setIsSubmitting(true);
      submitAnswer(user._id, answer.trim() || ''); // Submit current answer or empty string
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    
    if (gameState.hasSubmittedAnswer) {
      return; // Already submitted
    }

    if (!answer.trim()) {
      alert('Please enter an answer');
      return;
    }

    setIsSubmitting(true);
    submitAnswer(user._id, answer);
  };

  // Reset answer and submission state when new question arrives
  useEffect(() => {
    if (currentQuestion) {
      setAnswer('');
      setIsSubmitting(false);
      setQuestionTimer(gameState.questionTimeLimit);
    }
  }, [currentQuestion?.id, gameState.questionTimeLimit]);

  const handleStartGame = () => {
    if (gameState.players.length < 2) {
      alert('Waiting for more players...');
      return;
    }
    startGame();
  };

  const handleLeaveGame = () => {
    // Show confirmation if game is waiting or active
    if (gameState.status === 'waiting' || gameState.status === 'active') {
      const confirmed = window.confirm(
        'You are in an ongoing battle. Do you really want to leave? This will count as a forfeit.'
      );
      if (!confirmed) {
        return;
      }
    }
    leaveGame();
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getRopePosition = () => {
    // Convert 0-100 to -50 to 50 for rope position
    return gameState.ropePosition - 50;
  };

  // Waiting screen
  if (gameState.status === 'waiting') {
    const isTeacher = user?.role === 'teacher';
    const studentPlayers = gameState.players || [];
    const canStartGame = studentPlayers.length >= 2;
    
    // Debug logging
    console.log('🎮 Waiting Room State:', {
      userRole: user?.role,
      isTeacher,
      studentPlayersCount: studentPlayers.length,
      canStartGame,
      players: studentPlayers
    });
    
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card max-w-lg w-full text-center"
        >
          <h2 className="text-3xl font-bold mb-4">
            {isTeacher ? '🎓 Battle Control Room' : 'Waiting Room'}
          </h2>
          <p className="text-gray-600 mb-2">Room Code: <span className="font-mono font-bold text-2xl text-purple-600">{gameState.roomCode}</span></p>
          {isTeacher && (
            <p className="text-sm text-gray-500 mb-6">You're the moderator - students will compete</p>
          )}
          
          <div className="mb-6">
            <p className="text-lg font-semibold mb-4">{isTeacher ? 'Student Players' : 'Players'} ({studentPlayers.length}/2)</p>
            <div className="flex justify-center gap-4">
              {studentPlayers.map((player, idx) => (
                <div key={idx} className="bg-purple-50 p-4 rounded-xl border-2 border-purple-200">
                  <div className="text-4xl mb-2">{player.avatar}</div>
                  <div className="text-sm font-semibold">{player.username}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {!isTeacher && player.userId === user?._id ? '(You)' : ''}
                  </div>
                </div>
              ))}
              {/* Show empty slots */}
              {[...Array(Math.max(0, 2 - studentPlayers.length))].map((_, idx) => (
                <div key={`empty-${idx}`} className="bg-gray-100 p-4 rounded-xl border-2 border-dashed border-gray-300 w-24 h-24 flex items-center justify-center">
                  <div className="text-gray-400 text-2xl">?</div>
                </div>
              ))}
            </div>
          </div>

          {/* Status messages */}
          {!canStartGame && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-yellow-700 font-medium">⏳ Waiting for more players to join...</p>
              <p className="text-sm text-yellow-600 mt-1">Share the room code with another player</p>
            </div>
          )}

          {canStartGame && isTeacher && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-700 font-medium">✅ Ready to start!</p>
              <p className="text-sm text-green-600 mt-1">Both players have joined. Click the button below to begin the battle.</p>
            </div>
          )}

          {canStartGame && !isTeacher && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-blue-700 font-medium">✅ Ready to start!</p>
              <p className="text-sm text-blue-600 mt-1">Waiting for the teacher to start the battle...</p>
            </div>
          )}

          {/* Start button - only show for teacher when ready */}
          {isTeacher && (
            <button 
              onClick={handleStartGame} 
              disabled={!canStartGame}
              className={`w-full py-4 px-6 rounded-xl font-bold text-lg mb-4 transition-all ${
                canStartGame 
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700 shadow-lg hover:shadow-xl transform hover:scale-105' 
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {canStartGame ? '🎮 Start Battle Now!' : '⏳ Waiting for Players...'}
            </button>
          )}

          <button onClick={handleLeaveGame} className="btn-secondary w-full">
            <ArrowLeft className="w-4 h-4 inline mr-2" />
            Leave Room
          </button>
        </motion.div>
      </div>
    );
  }

  // Completed screen
  if (gameState.status === 'completed') {
    const winner = gameState.players?.find(p => p.userId === gameState.winner);
    const isWinner = user._id === gameState.winner;
    const playerData = gameState.players?.find(p => p.userId === user._id);
    const isStudent = user?.role === 'student';

    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card max-w-lg w-full text-center"
        >
          <Trophy className={`w-20 h-20 mx-auto mb-4 ${isWinner ? 'text-yellow-500' : 'text-gray-400'}`} />
          
          <h2 className="text-4xl font-bold mb-2">
            {isWinner ? '🎉 Victory!' : isStudent ? '😔 Better Luck Next Time' : '🏁 Battle Complete'}
          </h2>
          
          <p className="text-xl text-gray-600 mb-6">
            Winner: {winner?.avatar} {winner?.username}
          </p>

          <div className="bg-gray-50 rounded-xl p-6 mb-6">
            <h3 className="font-semibold mb-4">Final Scores</h3>
            <div className="space-y-3">
              {gameState.players?.map((player, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="flex items-center gap-2">
                    <span className="text-2xl">{player.avatar}</span>
                    <span className="font-medium">{player.username}</span>
                    {player.userId === user._id && <span className="text-xs text-purple-600">(You)</span>}
                  </span>
                  <span className="text-2xl font-bold text-indigo-600">{player.score}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rewards section for students */}
          {isStudent && playerData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className={`rounded-xl p-6 mb-6 ${
                isWinner 
                  ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300' 
                  : 'bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-300'
              }`}
            >
              <h3 className="font-bold text-lg mb-3">
                {isWinner ? '🎁 Victory Rewards!' : '📊 Battle Rewards'}
              </h3>
              <div className="space-y-2 text-sm">
                <p className="flex items-center justify-between">
                  <span className="text-gray-700">XP Earned:</span>
                  <span className="font-bold text-purple-600">
                    +{isWinner ? Math.floor(playerData.score * 1.2) : Math.floor(playerData.score * 0.8)} XP
                  </span>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-gray-700">Answers Submitted:</span>
                  <span className="font-bold text-indigo-600">{playerData.answers?.length || 0}</span>
                </p>
                {isWinner && (
                  <p className="text-green-700 font-semibold mt-3">
                    🏆 +50 Bonus XP for winning!
                  </p>
                )}
              </div>
            </motion.div>
          )}

          <button onClick={handleLeaveGame} className="btn-primary w-full">
            {isStudent ? '📊 View Updated Stats' : 'Back to Dashboard'}
          </button>
        </motion.div>
      </div>
    );
  }

  // Active battle screen
  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button onClick={handleLeaveGame} className="btn-secondary text-sm">
            <ArrowLeft className="w-4 h-4 inline mr-1" />
            Leave
          </button>
          
          <div className="flex items-center gap-4">
            {/* Question Timer - Countdown */}
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg shadow ${
              questionTimer <= 10 ? 'bg-red-100 border-2 border-red-500 animate-pulse' : 
              questionTimer <= 30 ? 'bg-yellow-100' : 'bg-white'
            }`}>
              <Clock className={`w-4 h-4 ${
                questionTimer <= 10 ? 'text-red-600' : 
                questionTimer <= 30 ? 'text-yellow-600' : 'text-gray-600'
              }`} />
              <span className={`font-mono font-bold text-lg ${
                questionTimer <= 10 ? 'text-red-600' : 
                questionTimer <= 30 ? 'text-yellow-600' : 'text-gray-800'
              }`}>
                {questionTimer}s
              </span>
            </div>
            {/* Game Time */}
            <div className="bg-white px-4 py-2 rounded-lg shadow">
              <Clock className="w-4 h-4 text-gray-600 inline mr-1" />
              <span className="text-sm font-mono">{formatTime(gameTime)}</span>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg shadow">
              <span className="text-sm text-gray-600">Question {gameState.currentQuestionIndex + 1}/{gameState.questions?.length || 0}</span>
            </div>
          </div>
        </div>

        {/* Tug of War Animation */}
        <div className="mb-6">
          <TugOfWarGame
            ropePosition={gameState.ropePosition || 50}
            player1Name={gameState.players?.[0]?.username || 'Player 1'}
            player2Name={gameState.players?.[1]?.username || 'Player 2'}
            player1Score={gameState.players?.[0]?.score || 0}
            player2Score={gameState.players?.[1]?.score || 0}
            player1Gender={gameState.players?.[0]?.gender || 'male'}
            player2Gender={gameState.players?.[1]?.gender || 'female'}
            gameDuration={60}
            isActive={gameState.status === 'active'}
            p1Id={gameState.players?.[0]?.userId}
            p2Id={gameState.players?.[1]?.userId}
          />
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          {currentQuestion && (
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="card mb-6"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-2xl font-bold text-gray-800 flex-1">
                  {currentQuestion.text}
                </h3>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  currentQuestion.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                  currentQuestion.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {currentQuestion.difficulty}
                </span>
              </div>

              {user?.role === 'student' && (
                <>
                  {gameState.hasSubmittedAnswer ? (
                    <div className="mt-6 bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-300 p-6 rounded-lg text-center">
                      <div className="text-4xl mb-3">⏳</div>
                      <p className="text-lg font-bold text-green-800 mb-2">Answer Submitted!</p>
                      <p className="text-sm text-green-600">Waiting for other player...</p>
                      <p className="text-xs text-gray-500 mt-2">Results will appear when both players have answered or time runs out</p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitAnswer} className="mt-6">
                      <textarea
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        className="input-field min-h-[120px] resize-y"
                        placeholder="Type your answer here..."
                        disabled={gameState.hasSubmittedAnswer}
                      />
                      
                      <button
                        type="submit"
                        disabled={gameState.hasSubmittedAnswer || !answer.trim()}
                        className="btn-primary mt-4 w-full disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="spinner"></div>
                            Submitting...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            <Send className="w-4 h-4" />
                            Submit Answer ({questionTimer}s remaining)
                          </span>
                        )}
                      </button>
                      {questionTimer <= 10 && (
                        <p className="text-center text-red-600 text-sm font-semibold mt-2 animate-pulse">
                          ⚠️ Hurry! Only {questionTimer} seconds left!
                        </p>
                      )}
                    </form>
                  )}
                </>
              )}

              {user?.role === 'teacher' && (
                <div className="mt-6 space-y-3">
                  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 p-4 rounded-lg">
                    <p className="text-sm font-semibold text-yellow-900 mb-1">📖 Expected Answer:</p>
                    <p className="text-gray-800">{currentQuestion.correctAnswerKey}</p>
                  </div>
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-300 p-4 rounded-lg">
                    <p className="text-sm font-semibold text-blue-900 mb-2">🎮 Timer Info</p>
                    <p className="text-xs text-gray-700">
                      Questions automatically advance after {gameState.questionTimeLimit}s or when both players submit their answers.
                    </p>
                    <p className="text-xs text-gray-600 mt-2">
                      Time remaining: <span className="font-mono font-bold">{questionTimer}s</span>
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Feedback */}
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card bg-gradient-to-r from-green-50 to-blue-50"
          >
            <h4 className="font-semibold text-lg mb-2">AI Feedback</h4>
            <p className="text-gray-700">{feedback}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
