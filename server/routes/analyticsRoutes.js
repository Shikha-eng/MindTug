import express from 'express';
import User from '../models/User.js';
import Game from '../models/Game.js';
import Task from '../models/Task.js';

const router = express.Router();

// Get all students with their stats (for teacher dashboard)
router.get('/teacher/:teacherId/students', async (req, res) => {
    try {
        const { teacherId } = req.params;

        // Find all students (for now, all students in the system)
        // In production, you'd filter by class/teacher relationship
        const students = await User.find({ role: 'student' })
            .select('username avatar level xp stats streak achievements lastActive createdAt')
            .sort({ level: -1, xp: -1 });

        const studentsWithDetails = students.map(student => ({
            _id: student._id,
            username: student.username,
            avatar: student.avatar,
            level: student.level,
            xp: student.xp,
            xpNeeded: student.getXPForNextLevel(),
            stats: student.stats,
            streak: student.streak,
            achievementCount: student.achievements.length,
            accuracy: student.getAccuracy(),
            lastActive: student.lastActive,
            joinedDate: student.createdAt
        }));

        res.json({
            success: true,
            students: studentsWithDetails,
            totalStudents: studentsWithDetails.length
        });
    } catch (error) {
        console.error('Error fetching students:', error);
        res.status(500).json({
            error: 'Failed to fetch students',
            details: error.message
        });
    }
});

// Get detailed student progress
router.get('/student/:studentId/progress', async (req, res) => {
    try {
        const { studentId } = req.params;

        const student = await User.findById(studentId);

        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        // Get recent games
        const recentGames = await Game.find({
            'players.userId': studentId,
            status: 'completed'
        })
            .sort({ completedAt: -1 })
            .limit(10)
            .select('gameType completedAt winner players ropePosition');

        // Get completed tasks
        const completedTasks = await Task.find({
            'completions.studentId': studentId
        })
            .select('title subject completions createdAt')
            .sort({ 'completions.completedAt': -1 })
            .limit(10);

        // Calculate subject-wise performance
        const subjectPerformance = {};
        for (const subject of ['physics', 'mathematics', 'chemistry', 'biology', 'general']) {
            subjectPerformance[subject] = {
                accuracy: student.getSubjectAccuracy(subject),
                ...student.subjectStats[subject]
            };
        }

        res.json({
            success: true,
            student: {
                _id: student._id,
                username: student.username,
                avatar: student.avatar,
                level: student.level,
                xp: student.xp,
                xpNeeded: student.getXPForNextLevel(),
                stats: student.stats,
                streak: student.streak,
                achievements: student.achievements,
                accuracy: student.getAccuracy()
            },
            subjectPerformance,
            recentGames,
            completedTasks
        });
    } catch (error) {
        console.error('Error fetching student progress:', error);
        res.status(500).json({
            error: 'Failed to fetch student progress',
            details: error.message
        });
    }
});

// Get class-wide statistics (for teacher dashboard)
router.get('/class/:teacherId/overview', async (req, res) => {
    try {
        const { teacherId } = req.params;

        // Get all students
        const students = await User.find({ role: 'student' });

        // Calculate class statistics
        const totalStudents = students.length;
        const totalGamesPlayed = students.reduce((sum, s) => sum + s.stats.gamesPlayed, 0);
        const averageLevel = totalStudents > 0
            ? Math.round(students.reduce((sum, s) => sum + s.level, 0) / totalStudents)
            : 0;
        const averageAccuracy = totalStudents > 0
            ? Math.round(students.reduce((sum, s) => sum + s.getAccuracy(), 0) / totalStudents)
            : 0;

        // Get active students (active in last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const activeStudents = students.filter(s => s.lastActive >= sevenDaysAgo).length;

        // Get top performers
        const topPerformers = students
            .sort((a, b) => (b.level * 1000 + b.xp) - (a.level * 1000 + a.xp))
            .slice(0, 5)
            .map(s => ({
                _id: s._id,
                username: s.username,
                avatar: s.avatar,
                level: s.level,
                xp: s.xp,
                stats: s.stats
            }));

        // Get struggling students (low accuracy or inactive)
        const strugglingStudents = students
            .filter(s => s.getAccuracy() < 50 || s.stats.gamesPlayed < 3)
            .slice(0, 5)
            .map(s => ({
                _id: s._id,
                username: s.username,
                avatar: s.avatar,
                accuracy: s.getAccuracy(),
                gamesPlayed: s.stats.gamesPlayed,
                reason: s.getAccuracy() < 50 ? 'Low accuracy' : 'Needs more practice'
            }));

        // Get recent activity
        const recentGames = await Game.find({ status: 'completed' })
            .sort({ completedAt: -1 })
            .limit(10)
            .populate('players.userId', 'username avatar')
            .populate('winner', 'username avatar');

        res.json({
            success: true,
            overview: {
                totalStudents,
                activeStudents,
                totalGamesPlayed,
                averageLevel,
                averageAccuracy
            },
            topPerformers,
            strugglingStudents,
            recentActivity: recentGames
        });
    } catch (error) {
        console.error('Error fetching class overview:', error);
        res.status(500).json({
            error: 'Failed to fetch class overview',
            details: error.message
        });
    }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
    try {
        const { limit = 50, classId } = req.query;

        let query = { role: 'student' };

        // In production, filter by class if provided
        // if (classId) query.classId = classId;

        const students = await User.find(query)
            .select('username avatar level xp stats streak achievements')
            .sort({ level: -1, xp: -1 })
            .limit(parseInt(limit));

        const leaderboard = students.map((student, index) => ({
            rank: index + 1,
            _id: student._id,
            username: student.username,
            avatar: student.avatar,
            level: student.level,
            xp: student.xp,
            gamesWon: student.stats.gamesWon,
            accuracy: student.getAccuracy(),
            streak: student.streak.current,
            achievementCount: student.achievements.length
        }));

        res.json({
            success: true,
            leaderboard
        });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({
            error: 'Failed to fetch leaderboard',
            details: error.message
        });
    }
});

export default router;
