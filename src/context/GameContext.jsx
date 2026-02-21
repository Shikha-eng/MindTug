import { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from '../lib/api';
import { useUser } from './UserContext';

const GameContext = createContext();

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const GameProvider = ({ children }) => {
  const { refreshUser } = useUser();
  const [socket, setSocket] = useState(null);
  const [gameState, setGameState] = useState({
    roomCode: null,
    status: 'idle', // idle, waiting, active, completed
    players: [],
    questions: [],
    currentQuestionIndex: 0,
    ropePosition: 50,
    winner: null,
    questionTimeLimit: 59,
    questionStartTime: null,
    hasSubmittedAnswer: false,
    timeRemaining: 59 // Server-synchronized time remaining
  });
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [matchmaking, setMatchmaking] = useState({
    searching: false,
    queuePosition: 0,
    message: ''
  });

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io(SOCKET_URL, {
      autoConnect: false
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  // Setup socket event listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('connect', () => {
      console.log('Connected to server');
    });

    // Matchmaking events
    socket.on('matchmaking-status', (data) => {
      console.log('Matchmaking status:', data);
      setMatchmaking({
        searching: data.status === 'searching',
        queuePosition: data.queuePosition || 0,
        message: data.message
      });
    });

    socket.on('match-found', (data) => {
      console.log('Match found:', data);
      setMatchmaking({
        searching: false,
        queuePosition: 0,
        message: data.message
      });
      // Update game state with room code
      setGameState(prev => ({
        ...prev,
        roomCode: data.roomCode,
        status: 'waiting'
      }));
    });

    socket.on('matchmaking-cancelled', (data) => {
      console.log('Matchmaking cancelled:', data);
      setMatchmaking({
        searching: false,
        queuePosition: 0,
        message: ''
      });
    });

    socket.on('player-joined', (data) => {
      setGameState(prev => ({
        ...prev,
        players: data.game.players
      }));
    });

    socket.on('spectator-joined', (data) => {
      setGameState(prev => ({
        ...prev,
        players: data.game.players,
        roomCode: data.game.roomCode,
        status: data.game.status
      }));
    });

    socket.on('game-started', (data) => {
      console.log('🎮 Game started event received:', {
        questionTimeLimit: data.questionTimeLimit,
        currentQuestion: data.currentQuestion?.text?.substring(0, 50)
      });
      setGameState(prev => ({
        ...prev,
        status: 'active',
        questionTimeLimit: data.questionTimeLimit || 59,
        questionStartTime: Date.now(),
        timeRemaining: data.questionTimeLimit || 59,
        hasSubmittedAnswer: false
      }));
      setCurrentQuestion(data.currentQuestion);
    });

    socket.on('timer-sync', (data) => {
      if (data && typeof data.timeRemaining === 'number') {
        setGameState(prev => ({
          ...prev,
          timeRemaining: data.timeRemaining
        }));
      }
    });

    socket.on('answer-submitted', (data) => {
      console.log('✅ Answer submitted confirmation received');
      setGameState(prev => ({
        ...prev,
        hasSubmittedAnswer: true
      }));
    });

    socket.on('answers-evaluated', (data) => {
      console.log('📊 Answers evaluated event received:', {
        evaluationCount: data.evaluations?.length,
        ropePosition: data.ropePosition
      });
      setGameState(prev => ({
        ...prev,
        players: data.game.players,
        ropePosition: data.ropePosition
      }));
    });

    socket.on('next-question', (data) => {
      console.log('➡️ Next question event received:', {
        questionIndex: data.game.currentQuestionIndex,
        questionText: data.currentQuestion?.text?.substring(0, 50),
        timeLimit: data.questionTimeLimit
      });
      setCurrentQuestion(data.currentQuestion);
      setGameState(prev => ({
        ...prev,
        currentQuestionIndex: data.game.currentQuestionIndex,
        questionTimeLimit: data.questionTimeLimit || 59,
        questionStartTime: Date.now(),
        timeRemaining: data.questionTimeLimit || 59,
        hasSubmittedAnswer: false
      }));
    });

    socket.on('game-ended', (data) => {
      setGameState(prev => ({
        ...prev,
        status: 'completed',
        winner: data.winner
      }));
      
      // Refresh user data to get updated stats, XP, and level
      if (refreshUser) {
        setTimeout(() => refreshUser(), 1000);
      }
    });

    socket.on('player-disconnected', (data) => {
      console.log('Player disconnected:', data.message);
    });

    socket.on('error', (data) => {
      setError(data.message);
    });

    return () => {
      socket.off('connect');
      socket.off('player-joined');
      socket.off('spectator-joined');
      socket.off('game-started');
      socket.off('answer-submitted');
      socket.off('answers-evaluated');
      socket.off('next-question');
      socket.off('game-ended');
      socket.off('player-disconnected');
      socket.off('error');
    };
  }, [socket]);

  const createGame = async (teacherId, syllabus, questionCount = 5) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post('/game/create', {
        teacherId,
        syllabus,
        questionCount
      });

      const { game, roomCode } = response.data;
      
      setGameState({
        roomCode,
        status: 'waiting',
        players: game.players,
        questions: game.questions,
        currentQuestionIndex: 0,
        ropePosition: 50,
        winner: null
      });

      // Save to localStorage
      localStorage.setItem('mindtug_game', JSON.stringify({ roomCode }));

      return { game, roomCode };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to create game';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const joinGame = async (roomCode, userId, username, avatar, gender) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post('/game/join', {
        roomCode,
        userId,
        username,
        avatar
      });

      const { game } = response.data;
      
      setGameState({
        roomCode,
        status: game.status,
        players: game.players,
        questions: game.questions,
        currentQuestionIndex: game.currentQuestionIndex,
        ropePosition: game.ropePosition,
        winner: null
      });

      // Connect socket and join room
      if (socket && !socket.connected) {
        socket.connect();
      }

      socket.emit('join-room', {
        roomCode,
        userId,
        username,
        avatar,
        gender
      });

      // Save to localStorage
      localStorage.setItem('mindtug_game', JSON.stringify({ roomCode }));

      return game;
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to join game';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const startGame = () => {
    if (!socket || !gameState.roomCode) return;
    
    socket.emit('start-game', {
      roomCode: gameState.roomCode
    });
  };

  const submitAnswer = (userId, answer) => {
    if (!socket || !gameState.roomCode || !currentQuestion) return;
    
    socket.emit('submit-answer', {
      roomCode: gameState.roomCode,
      userId,
      questionId: currentQuestion.id,
      answer
    });
  };

  const nextQuestion = () => {
    if (!socket || !gameState.roomCode) return;
    
    socket.emit('next-question', {
      roomCode: gameState.roomCode
    });
  };

  const leaveGame = () => {
    if (socket && socket.connected) {
      socket.disconnect();
    }
    
    setGameState({
      roomCode: null,
      status: 'idle',
      players: [],
      questions: [],
      currentQuestionIndex: 0,
      ropePosition: 50,
      winner: null
    });
    
    setCurrentQuestion(null);
    localStorage.removeItem('mindtug_game');
  };

  const findMatch = async (userId, username, avatar, gender, schoolId) => {
    setLoading(true);
    setError(null);

    try {
      // Connect socket if not connected
      if (socket && !socket.connected) {
        socket.connect();
      }

      // Wait a bit for socket to connect
      await new Promise(resolve => setTimeout(resolve, 500));

      // Emit find-match event
      socket.emit('find-match', {
        userId,
        username,
        avatar,
        gender,
        schoolId
      });

      setMatchmaking({
        searching: true,
        queuePosition: 0,
        message: 'Searching for opponent...'
      });

    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to find match';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const cancelMatchmaking = (userId, schoolId) => {
    if (socket && socket.connected) {
      socket.emit('cancel-matchmaking', { userId, schoolId });
    }
    setMatchmaking({
      searching: false,
      queuePosition: 0,
      message: ''
    });
  };

  const value = {
    socket,
    gameState,
    currentQuestion,
    loading,
    error,
    matchmaking,
    createGame,
    joinGame,
    startGame,
    submitAnswer,
    nextQuestion,
    leaveGame,
    findMatch,
    cancelMatchmaking
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within GameProvider');
  }
  return context;
};

export default GameContext;
