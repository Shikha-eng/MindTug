import mongoose from 'mongoose';

const gameHistorySchema = new mongoose.Schema({
  gameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  roomCode: String,
  players: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: String,
    finalScore: Number,
    answersCount: Number
  }],
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  duration: Number, // in seconds
  questionsCount: Number,
  completedAt: {
    type: Date,
    default: Date.now
  }
});

const GameHistory = mongoose.model('GameHistory', gameHistorySchema);

export default GameHistory;
