import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  id: String,
  text: String,
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard']
  },
  correctAnswerKey: String,
  topic: String
});

const playerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  username: String,
  avatar: String,
  gender: String,
  score: {
    type: Number,
    default: 0
  },
  answers: [{
    questionId: String,
    answer: String,
    score: Number,
    feedback: String,
    timestamp: Date
  }]
});

const gameSchema = new mongoose.Schema({
  roomCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  school: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'School'
  },
  interschool: {
    type: Boolean,
    default: false
  },
  participatingSchools: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'School'
  }],
  syllabus: {
    type: String,
    required: true
  },
  questions: [questionSchema],
  players: [playerSchema],
  status: {
    type: String,
    enum: ['waiting', 'active', 'completed'],
    default: 'waiting'
  },
  currentQuestionIndex: {
    type: Number,
    default: 0
  },
  currentQuestionStartTime: {
    type: Date
  },
  questionTimeLimit: {
    type: Number,
    default: 59 // seconds
  },
  pendingAnswers: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    answer: String,
    submittedAt: Date
  }],
  ropePosition: {
    type: Number,
    default: 50, // Starts at center (0-100)
    min: 0,
    max: 100
  },
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  startedAt: Date,
  completedAt: Date
});

// Generate unique room code
gameSchema.statics.generateRoomCode = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Update rope position based on player scores
gameSchema.methods.updateRopePosition = function() {
  if (this.players.length !== 2) return;
  
  const player1Score = this.players[0].score;
  const player2Score = this.players[1].score;
  const totalScore = player1Score + player2Score;
  
  if (totalScore === 0) {
    this.ropePosition = 50;
  } else {
    // Position from 0 (player 2 wins) to 100 (player 1 wins)
    this.ropePosition = Math.round((player1Score / totalScore) * 100);
  }
};

const Game = mongoose.model('Game', gameSchema);

export default Game;
