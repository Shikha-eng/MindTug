import mongoose from 'mongoose';

const schoolSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  address: {
    type: String,
    trim: true
  },
  city: {
    type: String,
    trim: true
  },
  state: {
    type: String,
    trim: true
  },
  country: {
    type: String,
    trim: true,
    default: 'India'
  },
  
  // School administrators (teachers who registered or have admin rights)
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // All teachers at this school
  teachers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Approved students
  students: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Pending student requests
  pendingRequests: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    username: String,
    avatar: String,
    requestedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Inter-school partnerships for cross-school battles
  interschoolPartners: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'School'
  }],
  
  // Pending inter-school partnership requests
  pendingPartnerRequests: [{
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true
    },
    schoolName: String,
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Enable/disable inter-school matchmaking
  interschoolEnabled: {
    type: Boolean,
    default: false
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

// Generate unique school code
schoolSchema.statics.generateSchoolCode = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Method to approve student
schoolSchema.methods.approveStudent = async function(userId) {
  // Remove from pending requests
  this.pendingRequests = this.pendingRequests.filter(
    req => req.userId.toString() !== userId.toString()
  );
  
  // Add to students if not already there
  if (!this.students.includes(userId)) {
    this.students.push(userId);
  }
  
  return this.save();
};

// Method to reject student
schoolSchema.methods.rejectStudent = async function(userId) {
  // Remove from pending requests
  this.pendingRequests = this.pendingRequests.filter(
    req => req.userId.toString() !== userId.toString()
  );
  
  return this.save();
};

const School = mongoose.model('School', schoolSchema);

export default School;
