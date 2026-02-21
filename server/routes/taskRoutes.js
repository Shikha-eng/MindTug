import express from 'express';
import Task from '../models/Task.js';
import User from '../models/User.js';

const router = express.Router();

// Create a new task (teacher)
router.post('/create', async (req, res) => {
    try {
        const {
            teacherId,
            studentIds,
            title,
            description,
            subject,
            gameType,
            difficulty,
            dueDate,
            points
        } = req.body;

        if (!teacherId || !title || !description || !dueDate) {
            return res.status(400).json({
                error: 'Teacher ID, title, description, and due date are required'
            });
        }

        const task = await Task.create({
            teacherId,
            studentIds: studentIds || [],
            title,
            description,
            subject: subject || 'general',
            gameType: gameType || 'tug-of-war',
            difficulty: difficulty || 'medium',
            dueDate: new Date(dueDate),
            points: points || 100
        });

        res.status(201).json({
            success: true,
            task: task.toObject()
        });
    } catch (error) {
        console.error('Error creating task:', error);
        res.status(500).json({
            error: 'Failed to create task',
            details: error.message
        });
    }
});

// Get all tasks created by a teacher
router.get('/teacher/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const { status } = req.query;

        let query = { teacherId };
        if (status) query.status = status;

        const tasks = await Task.find(query)
            .populate('studentIds', 'username avatar')
            .populate('completions.studentId', 'username avatar')
            .sort({ createdAt: -1 });

        const tasksWithStats = tasks.map(task => ({
            ...task.toObject(),
            completionPercentage: task.getCompletionPercentage(),
            isOverdue: task.isOverdue()
        }));

        res.json({
            success: true,
            tasks: tasksWithStats
        });
    } catch (error) {
        console.error('Error fetching teacher tasks:', error);
        res.status(500).json({
            error: 'Failed to fetch tasks',
            details: error.message
        });
    }
});

// Get tasks for a specific student
router.get('/student/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const { status } = req.query;

        let query = {
            $or: [
                { studentIds: studentId },
                { studentIds: { $size: 0 } } // Tasks assigned to all students
            ]
        };

        if (status) query.status = status;

        const tasks = await Task.find(query)
            .populate('teacherId', 'username')
            .sort({ dueDate: 1 });

        const tasksWithCompletion = tasks.map(task => {
            const completion = task.completions.find(
                c => c.studentId.toString() === studentId
            );

            return {
                ...task.toObject(),
                isCompleted: !!completion,
                completion: completion || null,
                isOverdue: task.isOverdue()
            };
        });

        res.json({
            success: true,
            tasks: tasksWithCompletion
        });
    } catch (error) {
        console.error('Error fetching student tasks:', error);
        res.status(500).json({
            error: 'Failed to fetch tasks',
            details: error.message
        });
    }
});

// Mark task as completed by student
router.put('/:taskId/complete', async (req, res) => {
    try {
        const { taskId } = req.params;
        const { studentId, score, feedback } = req.body;

        if (!studentId || score === undefined) {
            return res.status(400).json({
                error: 'Student ID and score are required'
            });
        }

        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        // Get student to calculate XP
        const student = await User.findById(studentId);

        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        // Calculate XP reward
        const xpEarned = student.calculateXPReward(score, task.difficulty);

        // Mark task as completed
        const completed = task.completeByStudent(studentId, score, xpEarned, feedback);

        if (!completed) {
            return res.status(400).json({
                error: 'Task already completed by this student'
            });
        }

        await task.save();

        // Add XP to student
        const levelUpResult = student.addXP(xpEarned);

        // Update student stats
        student.tasksCompleted.push(taskId);

        // Check for achievements
        const newAchievements = student.checkAchievements();

        await student.save();

        res.json({
            success: true,
            task: task.toObject(),
            xpEarned,
            levelUpResult,
            newAchievements
        });
    } catch (error) {
        console.error('Error completing task:', error);
        res.status(500).json({
            error: 'Failed to complete task',
            details: error.message
        });
    }
});

// Update task
router.put('/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;
        const updates = req.body;

        const task = await Task.findByIdAndUpdate(
            taskId,
            updates,
            { new: true, runValidators: true }
        );

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.json({
            success: true,
            task: task.toObject()
        });
    } catch (error) {
        console.error('Error updating task:', error);
        res.status(500).json({
            error: 'Failed to update task',
            details: error.message
        });
    }
});

// Delete task
router.delete('/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;

        const task = await Task.findByIdAndDelete(taskId);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.json({
            success: true,
            message: 'Task deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting task:', error);
        res.status(500).json({
            error: 'Failed to delete task',
            details: error.message
        });
    }
});

export default router;
