import express from 'express';
import School from '../models/School.js';
import User from '../models/User.js';

const router = express.Router();

// Get all schools (for student selection)
router.get('/list', async (req, res) => {
  try {
    const schools = await School.find({ isActive: true })
      .select('name code city state')
      .sort({ name: 1 });

    res.json({
      success: true,
      schools: schools.map(s => s.toObject())
    });
  } catch (error) {
    console.error('Error fetching schools:', error);
    res.status(500).json({ 
      error: 'Failed to fetch schools',
      details: error.message 
    });
  }
});

// Register a new school (teacher only)
router.post('/register', async (req, res) => {
  try {
    const { teacherId, name, address, city, state, country } = req.body;

    if (!teacherId || !name) {
      return res.status(400).json({ 
        error: 'Teacher ID and school name are required' 
      });
    }

    // Verify teacher exists
    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can register schools' });
    }

    // Check if teacher already has a school
    const existingSchool = await School.findOne({ admins: teacherId });
    if (existingSchool) {
      return res.status(400).json({ 
        error: 'You have already registered a school',
        school: existingSchool.toObject()
      });
    }

    // Generate unique school code
    let code;
    let isUnique = false;
    while (!isUnique) {
      code = School.generateSchoolCode();
      const existing = await School.findOne({ code });
      if (!existing) isUnique = true;
    }

    // Create school
    const school = await School.create({
      name,
      code,
      address,
      city,
      state,
      country: country || 'India',
      admins: [teacherId],
      teachers: [teacherId],
      createdBy: teacherId
    });

    // Update teacher's school reference
    teacher.school = school._id;
    await teacher.save();

    res.status(201).json({
      success: true,
      school: school.toObject(),
      message: 'School registered successfully'
    });
  } catch (error) {
    console.error('Error registering school:', error);
    res.status(500).json({ 
      error: 'Failed to register school',
      details: error.message 
    });
  }
});

// Get school details
router.get('/:schoolId', async (req, res) => {
  try {
    const { schoolId } = req.params;

    const school = await School.findById(schoolId)
      .populate('admins', 'username avatar')
      .populate('teachers', 'username avatar')
      .populate('students', 'username avatar stats');

    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    res.json({
      success: true,
      school: school.toObject()
    });
  } catch (error) {
    console.error('Error fetching school:', error);
    res.status(500).json({ 
      error: 'Failed to fetch school',
      details: error.message 
    });
  }
});

// Student requests to join school
router.post('/join-request', async (req, res) => {
  try {
    const { schoolId, studentId, username, avatar } = req.body;

    if (!schoolId || !studentId) {
      return res.status(400).json({ 
        error: 'School ID and student ID are required' 
      });
    }

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(403).json({ error: 'Only students can request to join schools' });
    }

    const school = await School.findById(schoolId);
    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Check if already a member
    if (school.students.includes(studentId)) {
      return res.status(400).json({ error: 'You are already a member of this school' });
    }

    // Check if request already pending
    const existingRequest = school.pendingRequests.find(
      req => req.userId.toString() === studentId
    );
    if (existingRequest) {
      return res.status(400).json({ error: 'You already have a pending request' });
    }

    // Add to pending requests
    school.pendingRequests.push({
      userId: studentId,
      username,
      avatar,
      requestedAt: new Date()
    });
    await school.save();

    // Update student status
    student.school = schoolId;
    student.schoolApprovalStatus = 'pending';
    await student.save();

    res.json({
      success: true,
      message: 'Request sent successfully. Wait for teacher approval.'
    });
  } catch (error) {
    console.error('Error sending join request:', error);
    res.status(500).json({ 
      error: 'Failed to send join request',
      details: error.message 
    });
  }
});

// Get pending requests for a school (teacher only)
router.get('/:schoolId/pending-requests', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId } = req.query;

    const school = await School.findById(schoolId)
      .populate('pendingRequests.userId', 'username avatar stats');

    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin of this school
    if (!school.admins.includes(teacherId) && !school.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({
      success: true,
      pendingRequests: school.pendingRequests
    });
  } catch (error) {
    console.error('Error fetching pending requests:', error);
    res.status(500).json({ 
      error: 'Failed to fetch pending requests',
      details: error.message 
    });
  }
});

// Approve student (teacher only)
router.post('/:schoolId/approve', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId, studentId } = req.body;

    const school = await School.findById(schoolId);
    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin/teacher of this school
    if (!school.admins.includes(teacherId) && !school.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Approve student
    await school.approveStudent(studentId);

    // Update student status
    const student = await User.findById(studentId);
    if (student) {
      student.schoolApprovalStatus = 'approved';
      await student.save();
    }

    res.json({
      success: true,
      message: 'Student approved successfully'
    });
  } catch (error) {
    console.error('Error approving student:', error);
    res.status(500).json({ 
      error: 'Failed to approve student',
      details: error.message 
    });
  }
});

// Reject student (teacher only)
router.post('/:schoolId/reject', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId, studentId } = req.body;

    const school = await School.findById(schoolId);
    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin/teacher of this school
    if (!school.admins.includes(teacherId) && !school.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Reject student
    await school.rejectStudent(studentId);

    // Update student status
    const student = await User.findById(studentId);
    if (student) {
      student.schoolApprovalStatus = 'rejected';
      student.school = null;
      await student.save();
    }

    res.json({
      success: true,
      message: 'Student rejected'
    });
  } catch (error) {
    console.error('Error rejecting student:', error);
    res.status(500).json({ 
      error: 'Failed to reject student',
      details: error.message 
    });
  }
});

// Send inter-school partnership request
router.post('/:schoolId/partnership-request', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId, targetSchoolId } = req.body;

    if (!targetSchoolId) {
      return res.status(400).json({ error: 'Target school ID is required' });
    }

    const sourceSchool = await School.findById(schoolId);
    const targetSchool = await School.findById(targetSchoolId);

    if (!sourceSchool || !targetSchool) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin of source school
    if (!sourceSchool.admins.includes(teacherId) && !sourceSchool.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if already partners
    if (sourceSchool.interschoolPartners.includes(targetSchoolId)) {
      return res.status(400).json({ error: 'Already partners with this school' });
    }

    // Check if request already exists
    const existingRequest = targetSchool.pendingPartnerRequests.find(
      req => req.schoolId.toString() === schoolId
    );
    if (existingRequest) {
      return res.status(400).json({ error: 'Partnership request already sent' });
    }

    // Add to target school's pending requests
    targetSchool.pendingPartnerRequests.push({
      schoolId,
      schoolName: sourceSchool.name,
      requestedBy: teacherId,
      requestedAt: new Date()
    });
    await targetSchool.save();

    res.json({
      success: true,
      message: 'Partnership request sent successfully'
    });
  } catch (error) {
    console.error('Error sending partnership request:', error);
    res.status(500).json({ 
      error: 'Failed to send partnership request',
      details: error.message 
    });
  }
});

// Get pending partnership requests
router.get('/:schoolId/partnership-requests', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId } = req.query;

    const school = await School.findById(schoolId)
      .populate('pendingPartnerRequests.schoolId', 'name code city state')
      .populate('pendingPartnerRequests.requestedBy', 'username');

    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin/teacher of this school
    if (!school.admins.includes(teacherId) && !school.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({
      success: true,
      pendingRequests: school.pendingPartnerRequests
    });
  } catch (error) {
    console.error('Error fetching partnership requests:', error);
    res.status(500).json({ 
      error: 'Failed to fetch partnership requests',
      details: error.message 
    });
  }
});

// Approve inter-school partnership
router.post('/:schoolId/approve-partnership', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId, partnerSchoolId } = req.body;

    const school = await School.findById(schoolId);
    const partnerSchool = await School.findById(partnerSchoolId);

    if (!school || !partnerSchool) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin/teacher of this school
    if (!school.admins.includes(teacherId) && !school.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Remove from pending requests
    school.pendingPartnerRequests = school.pendingPartnerRequests.filter(
      req => req.schoolId.toString() !== partnerSchoolId
    );

    // Add to partners (both schools)
    if (!school.interschoolPartners.includes(partnerSchoolId)) {
      school.interschoolPartners.push(partnerSchoolId);
    }
    if (!partnerSchool.interschoolPartners.includes(schoolId)) {
      partnerSchool.interschoolPartners.push(schoolId);
    }

    await school.save();
    await partnerSchool.save();

    res.json({
      success: true,
      message: 'Partnership approved successfully'
    });
  } catch (error) {
    console.error('Error approving partnership:', error);
    res.status(500).json({ 
      error: 'Failed to approve partnership',
      details: error.message 
    });
  }
});

// Reject inter-school partnership
router.post('/:schoolId/reject-partnership', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId, partnerSchoolId } = req.body;

    const school = await School.findById(schoolId);
    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin/teacher of this school
    if (!school.admins.includes(teacherId) && !school.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Remove from pending requests
    school.pendingPartnerRequests = school.pendingPartnerRequests.filter(
      req => req.schoolId.toString() !== partnerSchoolId
    );
    await school.save();

    res.json({
      success: true,
      message: 'Partnership request rejected'
    });
  } catch (error) {
    console.error('Error rejecting partnership:', error);
    res.status(500).json({ 
      error: 'Failed to reject partnership',
      details: error.message 
    });
  }
});

// Get school partners
router.get('/:schoolId/partners', async (req, res) => {
  try {
    const { schoolId } = req.params;

    const school = await School.findById(schoolId)
      .populate('interschoolPartners', 'name code city state interschoolEnabled');

    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    res.json({
      success: true,
      partners: school.interschoolPartners,
      interschoolEnabled: school.interschoolEnabled
    });
  } catch (error) {
    console.error('Error fetching partners:', error);
    res.status(500).json({ 
      error: 'Failed to fetch partners',
      details: error.message 
    });
  }
});

// Toggle inter-school matchmaking
router.post('/:schoolId/toggle-interschool', async (req, res) => {
  try {
    const { schoolId } = req.params;
    const { teacherId, enabled } = req.body;

    const school = await School.findById(schoolId);
    if (!school) {
      return res.status(404).json({ error: 'School not found' });
    }

    // Verify teacher is admin/teacher of this school
    if (!school.admins.includes(teacherId) && !school.teachers.includes(teacherId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    school.interschoolEnabled = enabled;
    await school.save();

    res.json({
      success: true,
      interschoolEnabled: school.interschoolEnabled,
      message: `Inter-school battles ${enabled ? 'enabled' : 'disabled'}`
    });
  } catch (error) {
    console.error('Error toggling inter-school:', error);
    res.status(500).json({ 
      error: 'Failed to toggle inter-school setting',
      details: error.message 
    });
  }
});

export default router;
