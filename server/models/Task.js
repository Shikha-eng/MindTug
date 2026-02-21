import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
    teacherId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    studentIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        required: true,
        maxlength: 500
    },
    subject: {
        type: String,
        enum: ['physics', 'mathematics', 'chemistry', 'biology', 'general'],
        default: 'general'
    },
    gameType: {
        type: String,
        enum: ['tug-of-war', 'quiz-battle', 'speed-challenge'],
        default: 'tug-of-war'
    },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    },
    dueDate: {
        type: Date,
        required: true
    },
    points: {
        type: Number,
        default: 100,
        min: 0
    },
    status: {
        type: String,
        enum: ['active', 'completed', 'overdue'],
        default: 'active'
    },
    completions: [{
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        completedAt: Date,
        score: Number,
        xpEarned: Number,
        feedback: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Check if task is overdue
taskSchema.methods.isOverdue = function () {
    return new Date() > this.dueDate && this.status !== 'completed';
};

// Get completion percentage
taskSchema.methods.getCompletionPercentage = function () {
    if (this.studentIds.length === 0) return 0;
    return Math.round((this.completions.length / this.studentIds.length) * 100);
};

// Mark as completed by a student
taskSchema.methods.completeByStudent = function (studentId, score, xpEarned, feedback = '') {
    const alreadyCompleted = this.completions.some(
        c => c.studentId.toString() === studentId.toString()
    );

    if (!alreadyCompleted) {
        this.completions.push({
            studentId,
            completedAt: new Date(),
            score,
            xpEarned,
            feedback
        });

        // Update status if all students completed
        if (this.completions.length === this.studentIds.length) {
            this.status = 'completed';
        }

        return true;
    }

    return false;
};

// Update status based on due date
taskSchema.pre('save', function (next) {
    if (this.isOverdue() && this.status === 'active') {
        this.status = 'overdue';
    }
    next();
});

const Task = mongoose.model('Task', taskSchema);

export default Task;
