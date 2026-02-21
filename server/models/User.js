import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 2,
    maxlength: 30
  },
  email: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['student', 'teacher'],
    required: true
  },
  avatar: {
    type: String,
    default: '🦁'
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: false
  },

  // School relationship
  school: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'School'
  },
  schoolApprovalStatus: {
    type: String,
    enum: ['none', 'pending', 'approved', 'rejected'],
    default: 'none'
  },

  // Gamification - Level & XP System
  level: {
    type: Number,
    default: 1,
    min: 1
  },
  xp: {
    type: Number,
    default: 0,
    min: 0
  },

  // Achievements & Badges
  achievements: [{
    achievementId: {
      type: String,
      required: true
    },
    name: String,
    unlockedAt: {
      type: Date,
      default: Date.now
    }
  }],
  badges: [{
    type: String
  }],

  // Task Tracking
  tasksCompleted: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],

  // Game Statistics
  stats: {
    gamesPlayed: {
      type: Number,
      default: 0
    },
    gamesWon: {
      type: Number,
      default: 0
    },
    totalScore: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    perfectScores: {
      type: Number,
      default: 0
    },
    questionsAnswered: {
      type: Number,
      default: 0
    },
    questionsCorrect: {
      type: Number,
      default: 0
    }
  },

  // Subject-wise Performance
  subjectStats: {
    physics: {
      correct: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },
    mathematics: {
      correct: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },
    chemistry: {
      correct: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },
    biology: {
      correct: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },
    general: {
      correct: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    }
  },

  // Streak & Activity
  streak: {
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    lastActiveDate: Date
  },

  // Teacher-specific fields
  teacherInfo: {
    studentsTeaching: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    classCode: String,
    subject: String
  },

  createdAt: {
    type: Date,
    default: Date.now
  },
  lastActive: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  // Only hash password if it has been modified (or is new)
  if (!this.isModified('password')) {
    // Update lastActive and streak
    this.lastActive = new Date();

    // Update streak
    if (this.streak.lastActiveDate) {
      const lastDate = new Date(this.streak.lastActiveDate);
      const today = new Date();
      lastDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);

      const daysDiff = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

      if (daysDiff === 1) {
        // Consecutive day
        this.streak.current += 1;
        if (this.streak.current > this.streak.longest) {
          this.streak.longest = this.streak.current;
        }
      } else if (daysDiff > 1) {
        // Streak broken
        this.streak.current = 1;
      }
      // daysDiff === 0 means same day, no change
    } else {
      this.streak.current = 1;
    }

    this.streak.lastActiveDate = new Date();
    return next();
  }

  try {
    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    
    // Update lastActive and streak
    this.lastActive = new Date();

    // Update streak
    if (this.streak.lastActiveDate) {
      const lastDate = new Date(this.streak.lastActiveDate);
      const today = new Date();
      lastDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);

      const daysDiff = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

      if (daysDiff === 1) {
        // Consecutive day
        this.streak.current += 1;
        if (this.streak.current > this.streak.longest) {
          this.streak.longest = this.streak.current;
        }
      } else if (daysDiff > 1) {
        // Streak broken
        this.streak.current = 1;
      }
      // daysDiff === 0 means same day, no change
    } else {
      this.streak.current = 1;
    }

    this.streak.lastActiveDate = new Date();
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password for login
userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Password comparison failed');
  }
};

// Calculate average score
userSchema.methods.updateAverageScore = function () {
  if (this.stats.gamesPlayed > 0) {
    this.stats.averageScore = Math.round(this.stats.totalScore / this.stats.gamesPlayed);
  }
};

// Calculate XP needed for next level
userSchema.methods.getXPForNextLevel = function () {
  // Formula: 100 * level^1.5 (exponential growth)
  return Math.floor(100 * Math.pow(this.level, 1.5));
};

// Add XP and handle level up
userSchema.methods.addXP = function (amount) {
  this.xp += amount;

  let leveledUp = false;
  let xpNeeded = this.getXPForNextLevel();

  // Check for level up (can level up multiple times)
  while (this.xp >= xpNeeded) {
    this.xp -= xpNeeded;
    this.level += 1;
    leveledUp = true;
    xpNeeded = this.getXPForNextLevel();
  }

  return { leveledUp, newLevel: this.level, xp: this.xp, xpNeeded };
};

// Calculate XP reward based on performance
userSchema.methods.calculateXPReward = function (score, difficulty = 'medium', timeBonus = 0) {
  let baseXP = 0;

  // Base XP from score
  if (score >= 90) baseXP = 50;
  else if (score >= 75) baseXP = 35;
  else if (score >= 60) baseXP = 25;
  else if (score >= 40) baseXP = 15;
  else baseXP = 5;

  // Difficulty multiplier
  const difficultyMultiplier = {
    easy: 1.0,
    medium: 1.5,
    hard: 2.0
  };

  baseXP *= (difficultyMultiplier[difficulty] || 1.0);

  // Add time bonus
  baseXP += timeBonus;

  return Math.floor(baseXP);
};

// Unlock achievement
userSchema.methods.unlockAchievement = function (achievementId, achievementName) {
  const alreadyUnlocked = this.achievements.some(a => a.achievementId === achievementId);

  if (!alreadyUnlocked) {
    this.achievements.push({
      achievementId,
      name: achievementName,
      unlockedAt: new Date()
    });
    return true;
  }

  return false;
};

// Check and unlock achievements based on stats
userSchema.methods.checkAchievements = function () {
  const newAchievements = [];

  // First Win
  if (this.stats.gamesWon === 1) {
    if (this.unlockAchievement('first_win', 'First Victory')) {
      newAchievements.push('first_win');
    }
  }

  // Perfect Score
  if (this.stats.perfectScores >= 1) {
    if (this.unlockAchievement('perfect_score', 'Perfect Score')) {
      newAchievements.push('perfect_score');
    }
  }

  // Speed Demon (10 games played)
  if (this.stats.gamesPlayed >= 10) {
    if (this.unlockAchievement('speed_demon', 'Speed Demon')) {
      newAchievements.push('speed_demon');
    }
  }

  // Streak Master (7 day streak)
  if (this.streak.current >= 7) {
    if (this.unlockAchievement('streak_master', 'Streak Master')) {
      newAchievements.push('streak_master');
    }
  }

  // Champion (50 wins)
  if (this.stats.gamesWon >= 50) {
    if (this.unlockAchievement('champion', 'Champion')) {
      newAchievements.push('champion');
    }
  }

  return newAchievements;
};

// Get accuracy percentage
userSchema.methods.getAccuracy = function () {
  if (this.stats.questionsAnswered === 0) return 0;
  return Math.round((this.stats.questionsCorrect / this.stats.questionsAnswered) * 100);
};

// Get subject accuracy
userSchema.methods.getSubjectAccuracy = function (subject) {
  const subjectData = this.subjectStats[subject.toLowerCase()];
  if (!subjectData || subjectData.total === 0) return 0;
  return Math.round((subjectData.correct / subjectData.total) * 100);
};

const User = mongoose.model('User', userSchema);

export default User;
