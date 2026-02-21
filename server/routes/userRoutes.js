import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import GameHistory from '../models/GameHistory.js';

const router = express.Router();

// JWT Secret (in production, use environment variable)
const JWT_SECRET = process.env.JWT_SECRET || 'mindtug-secret-key-change-in-production';

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { username, password, role, avatar, email, gender } = req.body;

    if (!username || !password || !role) {
      return res.status(400).json({ 
        error: 'Username, password, and role are required' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Password must be at least 6 characters long' 
      });
    }

    // Check if username already exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ 
        error: 'Username already exists' 
      });
    }

    // Create new user (password will be hashed by pre-save hook)
    const user = await User.create({
      username,
      password,
      role,
      avatar: avatar || '🦁',
      email,
      gender
    });

    // Generate JWT token
    const token = generateToken(user._id);

    // Remove password from response
    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      user: userObj,
      token
    });
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ 
      error: 'Failed to register',
      details: error.message 
    });
  }
});

// Login existing user
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ 
        error: 'Username and password are required' 
      });
    }

    // Find user by username
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid username or password' 
      });
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Invalid username or password' 
      });
    }

    // Update last active
    user.lastActive = new Date();
    await user.save();

    // Generate JWT token
    const token = generateToken(user._id);

    // Remove password from response
    const userObj = user.toObject();
    delete userObj.password;

    res.json({
      success: true,
      user: userObj,
      token
    });
  } catch (error) {
    console.error('Error logging in user:', error);
    res.status(500).json({ 
      error: 'Failed to login',
      details: error.message 
    });
  }
});

// Get user by ID
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user',
      details: error.message 
    });
  }
});

// Get user stats
router.get('/:userId/stats', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get recent game history
    const recentGames = await GameHistory.find({
      'players.userId': userId
    })
    .sort({ completedAt: -1 })
    .limit(10)
    .populate('winner', 'username');

    res.json({
      success: true,
      stats: user.stats,
      recentGames: recentGames.map(g => g.toObject())
    });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ 
      error: 'Failed to fetch stats',
      details: error.message 
    });
  }
});

// Get leaderboard
router.get('/leaderboard/top', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const users = await User.find()
      .sort({ 'stats.averageScore': -1, 'stats.gamesWon': -1 })
      .limit(parseInt(limit))
      .select('username avatar stats');

    res.json({
      success: true,
      leaderboard: users.map(u => u.toObject())
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ 
      error: 'Failed to fetch leaderboard',
      details: error.message 
    });
  }
});

// Get student leaderboard by total score (filtered by school if provided)
router.get('/leaderboard/students', async (req, res) => {
  try {
    const { schoolId } = req.query;
    
    // Build query - filter by school if provided
    const query = { role: 'student' };
    if (schoolId) {
      query.school = schoolId;
      query.schoolApprovalStatus = 'approved'; // Only show approved students
    }
    
    const students = await User.find(query)
      .sort({ 'stats.totalScore': -1, 'stats.gamesWon': -1, 'stats.gamesPlayed': -1 })
      .select('username avatar stats level xp gender school');

    // Add rank to each student
    const leaderboard = students.map((student, index) => ({
      ...student.toObject(),
      rank: index + 1
    }));

    res.json({
      success: true,
      leaderboard,
      count: leaderboard.length
    });
  } catch (error) {
    console.error('Error fetching student leaderboard:', error);
    res.status(500).json({ 
      error: 'Failed to fetch leaderboard',
      details: error.message 
    });
  }
});

// Update user profile
router.patch('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { avatar, email } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (avatar) user.avatar = avatar;
    if (email) user.email = email;

    await user.save();

    res.json({
      success: true,
      user: user.toObject()
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ 
      error: 'Failed to update user',
      details: error.message 
    });
  }
});

// Get all teachers
router.get('/role/teachers', async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' })
      .select('username email avatar createdAt lastActive')
      .sort({ username: 1 });

    res.json({
      success: true,
      teachers: teachers.map(t => t.toObject()),
      count: teachers.length
    });
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({ 
      error: 'Failed to fetch teachers',
      details: error.message 
    });
  }
});

// Get all students
router.get('/role/students', async (req, res) => {
  try {
    const { limit, sort = 'level' } = req.query;

    let query = User.find({ role: 'student' })
      .select('username avatar level xp stats streak achievements lastActive');

    // Apply sorting
    if (sort === 'level') {
      query = query.sort({ level: -1, xp: -1 });
    } else if (sort === 'recent') {
      query = query.sort({ lastActive: -1 });
    } else if (sort === 'name') {
      query = query.sort({ username: 1 });
    }

    if (limit) {
      query = query.limit(parseInt(limit));
    }

    const students = await query;

    res.json({
      success: true,
      students: students.map(s => s.toObject()),
      count: students.length
    });
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ 
      error: 'Failed to fetch students',
      details: error.message 
    });
  }
});

// Search users by username
router.get('/search/:searchTerm', async (req, res) => {
  try {
    const { searchTerm } = req.params;
    const { role } = req.query;

    let query = {
      username: { $regex: searchTerm, $options: 'i' }
    };

    if (role) {
      query.role = role;
    }

    const users = await User.find(query)
      .select('username email avatar role level stats')
      .limit(20);

    res.json({
      success: true,
      users: users.map(u => u.toObject()),
      count: users.length
    });
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({ 
      error: 'Failed to search users',
      details: error.message 
    });
  }
});

// Update user XP
router.post('/:userId/xp', async (req, res) => {
  try {
    const { userId } = req.params;
    const { xp, reason } = req.body;

    if (!xp || xp <= 0) {
      return res.status(400).json({ 
        error: 'Valid XP amount required' 
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const levelUpResult = user.addXP(xp);
    await user.save();

    res.json({
      success: true,
      xpAdded: xp,
      reason: reason || 'Manual XP award',
      levelUpResult,
      user: user.toObject()
    });
  } catch (error) {
    console.error('Error updating user XP:', error);
    res.status(500).json({ 
      error: 'Failed to update XP',
      details: error.message 
    });
  }
});

// Get user achievements
router.get('/:userId/achievements', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select('username avatar achievements');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      achievements: user.achievements,
      count: user.achievements.length
    });
  } catch (error) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ 
      error: 'Failed to fetch achievements',
      details: error.message 
    });
  }
});

// Update user streak
router.post('/:userId/streak', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.updateStreak();
    await user.save();

    res.json({
      success: true,
      streak: user.streak,
      user: user.toObject()
    });
  } catch (error) {
    console.error('Error updating streak:', error);
    res.status(500).json({ 
      error: 'Failed to update streak',
      details: error.message 
    });
  }
});

export default router;
