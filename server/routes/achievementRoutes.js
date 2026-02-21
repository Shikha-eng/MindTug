import express from 'express';
import User from '../models/User.js';

const router = express.Router();

// Get all available achievements (definitions)
router.get('/available', async (req, res) => {
  try {
    const availableAchievements = [
      {
        id: 'first_win',
        name: 'First Victory',
        description: 'Win your first game',
        icon: '🏆',
        xpReward: 50
      },
      {
        id: 'winning_streak_3',
        name: 'On a Roll',
        description: 'Win 3 games in a row',
        icon: '🔥',
        xpReward: 100
      },
      {
        id: 'winning_streak_5',
        name: 'Unstoppable',
        description: 'Win 5 games in a row',
        icon: '⚡',
        xpReward: 200
      },
      {
        id: 'games_played_10',
        name: 'Getting Started',
        description: 'Play 10 games',
        icon: '🎮',
        xpReward: 75
      },
      {
        id: 'games_played_50',
        name: 'Dedicated Player',
        description: 'Play 50 games',
        icon: '🎯',
        xpReward: 250
      },
      {
        id: 'games_played_100',
        name: 'Century Mark',
        description: 'Play 100 games',
        icon: '💯',
        xpReward: 500
      },
      {
        id: 'perfect_score',
        name: 'Perfect Score',
        description: 'Get 100% in a game',
        icon: '⭐',
        xpReward: 150
      },
      {
        id: 'speed_demon',
        name: 'Speed Demon',
        description: 'Win a game in under 2 minutes',
        icon: '🚀',
        xpReward: 125
      },
      {
        id: 'comeback_king',
        name: 'Comeback King',
        description: 'Win after being behind by 50+ points',
        icon: '👑',
        xpReward: 175
      },
      {
        id: 'question_master',
        name: 'Question Master',
        description: 'Answer 100 questions correctly',
        icon: '📚',
        xpReward: 300
      },
      {
        id: 'subject_expert_physics',
        name: 'Physics Expert',
        description: 'Get 90%+ accuracy in Physics (min 20 questions)',
        icon: '⚛️',
        xpReward: 200
      },
      {
        id: 'subject_expert_math',
        name: 'Math Wizard',
        description: 'Get 90%+ accuracy in Mathematics (min 20 questions)',
        icon: '🔢',
        xpReward: 200
      },
      {
        id: 'subject_expert_chemistry',
        name: 'Chemistry Genius',
        description: 'Get 90%+ accuracy in Chemistry (min 20 questions)',
        icon: '🧪',
        xpReward: 200
      },
      {
        id: 'subject_expert_biology',
        name: 'Biology Pro',
        description: 'Get 90%+ accuracy in Biology (min 20 questions)',
        icon: '🧬',
        xpReward: 200
      },
      {
        id: 'level_10',
        name: 'Rising Star',
        description: 'Reach Level 10',
        icon: '🌟',
        xpReward: 150
      },
      {
        id: 'level_25',
        name: 'Elite Player',
        description: 'Reach Level 25',
        icon: '💫',
        xpReward: 500
      },
      {
        id: 'daily_streak_7',
        name: 'Week Warrior',
        description: 'Play for 7 days in a row',
        icon: '📅',
        xpReward: 200
      },
      {
        id: 'daily_streak_30',
        name: 'Monthly Master',
        description: 'Play for 30 days in a row',
        icon: '🗓️',
        xpReward: 750
      },
      {
        id: 'early_bird',
        name: 'Early Bird',
        description: 'Play before 8 AM',
        icon: '🌅',
        xpReward: 50
      },
      {
        id: 'night_owl',
        name: 'Night Owl',
        description: 'Play after 10 PM',
        icon: '🦉',
        xpReward: 50
      }
    ];

    res.json({
      success: true,
      achievements: availableAchievements,
      count: availableAchievements.length
    });
  } catch (error) {
    console.error('Error fetching available achievements:', error);
    res.status(500).json({ 
      error: 'Failed to fetch achievements',
      details: error.message 
    });
  }
});

// Check and award achievements for a user
router.post('/check/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const newAchievements = user.checkAchievements();
    await user.save();

    res.json({
      success: true,
      newAchievements,
      count: newAchievements.length,
      totalAchievements: user.achievements.length
    });
  } catch (error) {
    console.error('Error checking achievements:', error);
    res.status(500).json({ 
      error: 'Failed to check achievements',
      details: error.message 
    });
  }
});

// Manually award an achievement
router.post('/award/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { achievementId, name, description, icon, xpReward } = req.body;

    if (!achievementId || !name) {
      return res.status(400).json({ 
        error: 'Achievement ID and name are required' 
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already has this achievement
    const hasAchievement = user.achievements.some(a => a.id === achievementId);

    if (hasAchievement) {
      return res.status(400).json({ 
        error: 'User already has this achievement' 
      });
    }

    // Add achievement
    user.achievements.push({
      id: achievementId,
      name,
      description: description || '',
      icon: icon || '🏆',
      earnedAt: new Date()
    });

    // Award XP if specified
    if (xpReward && xpReward > 0) {
      user.addXP(xpReward);
    }

    await user.save();

    res.json({
      success: true,
      achievement: user.achievements[user.achievements.length - 1],
      user: user.toObject()
    });
  } catch (error) {
    console.error('Error awarding achievement:', error);
    res.status(500).json({ 
      error: 'Failed to award achievement',
      details: error.message 
    });
  }
});

// Get achievement leaderboard (most achievements)
router.get('/leaderboard', async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const users = await User.find({ role: 'student' })
      .select('username avatar achievements level')
      .sort({ 'achievements.length': -1, level: -1 })
      .limit(parseInt(limit));

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      _id: user._id,
      username: user.username,
      avatar: user.avatar,
      level: user.level,
      achievementCount: user.achievements.length,
      recentAchievements: user.achievements.slice(-3).reverse()
    }));

    res.json({
      success: true,
      leaderboard
    });
  } catch (error) {
    console.error('Error fetching achievement leaderboard:', error);
    res.status(500).json({ 
      error: 'Failed to fetch leaderboard',
      details: error.message 
    });
  }
});

// Get user's progress towards achievements
router.get('/progress/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate progress towards various achievements
    const progress = {
      gamesPlayed: {
        current: user.stats.gamesPlayed,
        milestones: [
          { target: 10, achieved: user.stats.gamesPlayed >= 10 },
          { target: 50, achieved: user.stats.gamesPlayed >= 50 },
          { target: 100, achieved: user.stats.gamesPlayed >= 100 }
        ]
      },
      gamesWon: {
        current: user.stats.gamesWon,
        milestones: [
          { target: 1, achieved: user.stats.gamesWon >= 1 },
          { target: 10, achieved: user.stats.gamesWon >= 10 },
          { target: 50, achieved: user.stats.gamesWon >= 50 }
        ]
      },
      correctAnswers: {
        current: user.stats.correctAnswers,
        milestones: [
          { target: 10, achieved: user.stats.correctAnswers >= 10 },
          { target: 100, achieved: user.stats.correctAnswers >= 100 },
          { target: 500, achieved: user.stats.correctAnswers >= 500 }
        ]
      },
      level: {
        current: user.level,
        milestones: [
          { target: 5, achieved: user.level >= 5 },
          { target: 10, achieved: user.level >= 10 },
          { target: 25, achieved: user.level >= 25 }
        ]
      },
      streak: {
        current: user.streak.current,
        milestones: [
          { target: 3, achieved: user.streak.current >= 3 },
          { target: 7, achieved: user.streak.current >= 7 },
          { target: 30, achieved: user.streak.current >= 30 }
        ]
      }
    };

    res.json({
      success: true,
      progress,
      currentAchievements: user.achievements.length
    });
  } catch (error) {
    console.error('Error fetching achievement progress:', error);
    res.status(500).json({ 
      error: 'Failed to fetch progress',
      details: error.message 
    });
  }
});

export default router;
