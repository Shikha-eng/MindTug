import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useGame } from '../context/GameContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Loader2, LogOut, FileText, School, Users, Check, X, Trophy, TrendingUp, Globe, Send, Shield } from 'lucide-react';
import api from '../lib/api';

export default function TeacherDashboard() {
  const { user, logout, refreshUser } = useUser();
  const { createGame, loading, gameState, socket } = useGame();
  const [syllabus, setSyllabus] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [showSuccess, setShowSuccess] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  
  // School related state
  const [showSchoolForm, setShowSchoolForm] = useState(false);
  const [schoolData, setSchoolData] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [schoolForm, setSchoolForm] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    country: 'India'
  });

  // Inter-school partnership state
  const [showPartnershipSection, setShowPartnershipSection] = useState(false);
  const [allSchools, setAllSchools] = useState([]);
  const [partners, setPartners] = useState([]);
  const [pendingPartnerRequests, setPendingPartnerRequests] = useState([]);
  const [interschoolEnabled, setInterschoolEnabled] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState('');

  useEffect(() => {
    if (user) {
      fetchSchoolData();
      fetchLeaderboard();
    }
  }, [user]);

  // Poll leaderboard every 10 seconds for real-time updates
  useEffect(() => {
    if (!user?.school) return; // Only poll if teacher has a school
    
    const interval = setInterval(() => {
      fetchLeaderboard();
    }, 10000);
    return () => clearInterval(interval);
  }, [user?.school]);

  const fetchLeaderboard = async () => {
    try {
      // Only fetch leaderboard if teacher has a school
      if (!user?.school) {
        setLeaderboard([]);
        return;
      }
      
      const response = await api.get(`/users/leaderboard/students?schoolId=${user.school}`);
      setLeaderboard(response.data.leaderboard || []);
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
    }
  };

  const fetchSchoolData = async () => {
    try {
      if (user.school) {
        const response = await api.get(`/schools/${user.school}`);
        setSchoolData(response.data.school);
        fetchPendingRequests();
      }
    } catch (err) {
      console.error('Error fetching school data:', err);
    }
  };

  const fetchPendingRequests = async () => {
    try {
      if (user.school) {
        const response = await api.get(`/schools/${user.school}/pending-requests?teacherId=${user._id}`);
        setPendingRequests(response.data.pendingRequests || []);
      }
    } catch (err) {
      console.error('Error fetching pending requests:', err);
    }
  };

  const handleRegisterSchool = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/schools/register', {
        teacherId: user._id,
        ...schoolForm
      });
      setSchoolData(response.data.school);
      setShowSchoolForm(false);
      refreshUser();
      alert('School registered successfully!');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to register school');
    }
  };

  const handleApproveStudent = async (studentId) => {
    try {
      await api.post(`/schools/${user.school}/approve`, {
        teacherId: user._id,
        studentId
      });
      alert('Student approved!');
      fetchPendingRequests();
      fetchSchoolData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve student');
    }
  };

  const handleRejectStudent = async (studentId) => {
    try {
      await api.post(`/schools/${user.school}/reject`, {
        teacherId: user._id,
        studentId
      });
      alert('Student rejected');
      fetchPendingRequests();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject student');
    }
  };

  // Inter-school partnership functions
  const fetchAllSchools = async () => {
    try {
      const response = await api.get('/schools/list');
      // Filter out own school
      const otherSchools = response.data.schools.filter(s => s._id !== user.school);
      setAllSchools(otherSchools);
    } catch (err) {
      console.error('Error fetching schools:', err);
    }
  };

  const fetchPartners = async () => {
    try {
      if (user.school) {
        const response = await api.get(`/schools/${user.school}/partners`);
        setPartners(response.data.partners || []);
        setInterschoolEnabled(response.data.interschoolEnabled || false);
      }
    } catch (err) {
      console.error('Error fetching partners:', err);
    }
  };

  const fetchPartnershipRequests = async () => {
    try {
      if (user.school) {
        const response = await api.get(`/schools/${user.school}/partnership-requests?teacherId=${user._id}`);
        setPendingPartnerRequests(response.data.pendingRequests || []);
      }
    } catch (err) {
      console.error('Error fetching partnership requests:', err);
    }
  };

  const handleSendPartnershipRequest = async () => {
    if (!selectedSchool) {
      alert('Please select a school');
      return;
    }

    try {
      await api.post(`/schools/${user.school}/partnership-request`, {
        teacherId: user._id,
        targetSchoolId: selectedSchool
      });
      alert('Partnership request sent!');
      setSelectedSchool('');
      fetchAllSchools();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to send partnership request');
    }
  };

  const handleApprovePartnership = async (partnerSchoolId) => {
    try {
      await api.post(`/schools/${user.school}/approve-partnership`, {
        teacherId: user._id,
        partnerSchoolId
      });
      alert('Partnership approved!');
      fetchPartnershipRequests();
      fetchPartners();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve partnership');
    }
  };

  const handleRejectPartnership = async (partnerSchoolId) => {
    try {
      await api.post(`/schools/${user.school}/reject-partnership`, {
        teacherId: user._id,
        partnerSchoolId
      });
      alert('Partnership rejected');
      fetchPartnershipRequests();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject partnership');
    }
  };

  const handleToggleInterschool = async () => {
    try {
      const newState = !interschoolEnabled;
      await api.post(`/schools/${user.school}/toggle-interschool`, {
        teacherId: user._id,
        enabled: newState
      });
      setInterschoolEnabled(newState);
      alert(`Inter-school battles ${newState ? 'enabled' : 'disabled'}!`);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to toggle inter-school setting');
    }
  };

  useEffect(() => {
    if (user?.school && showPartnershipSection) {
      fetchAllSchools();
      fetchPartners();
      fetchPartnershipRequests();
    }
  }, [user?.school, showPartnershipSection]);

  const handleCreateGame = async (e) => {
    e.preventDefault();

    if (!syllabus.trim()) {
      alert('Please enter syllabus content');
      return;
    }

    // Check if teacher has registered school
    if (!user.school) {
      alert('⚠️ Please register your school before creating battles');
      setShowSchoolForm(true);
      return;
    }

    try {
      const { roomCode } = await createGame(user._id, syllabus, questionCount);
      
      // Teacher joins as spectator (not a player)
      if (socket && !socket.connected) {
        socket.connect();
      }
      socket.emit('join-room-spectator', {
        roomCode,
        userId: user._id,
        username: user.username,
        role: 'teacher'
      });
      
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error creating game:', error);
      if (error.message.includes('register your school')) {
        alert('⚠️ Please register your school first');
        setShowSchoolForm(true);
      }
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(gameState.roomCode);
    alert('Room code copied!');
  };

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              Welcome, {user?.username}! 👋
            </h1>
            <p className="text-gray-600 mt-1">Create battles and manage your students</p>
          </div>
          <button
            onClick={logout}
            className="btn-secondary flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* School Info & Management */}
          <div className="lg:col-span-1 space-y-6">
            {!schoolData ? (
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <School className="w-6 h-6 text-indigo-600" />
                  <h2 className="text-xl font-bold text-gray-800">Register School</h2>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Register your school to manage students
                </p>
                <button
                  onClick={() => setShowSchoolForm(!showSchoolForm)}
                  className="btn-primary w-full"
                >
                  {showSchoolForm ? 'Cancel' : '+ Register School'}
                </button>

                <AnimatePresence>
                  {showSchoolForm && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleRegisterSchool}
                      className="mt-4 space-y-4"
                    >
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">School Name *</label>
                        <input
                          type="text"
                          value={schoolForm.name}
                          onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                          className="input-field text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                        <input
                          type="text"
                          value={schoolForm.address}
                          onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
                          className="input-field text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                          <input
                            type="text"
                            value={schoolForm.city}
                            onChange={(e) => setSchoolForm({ ...schoolForm, city: e.target.value })}
                            className="input-field text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                          <input
                            type="text"
                            value={schoolForm.state}
                            onChange={(e) => setSchoolForm({ ...schoolForm, state: e.target.value })}
                            className="input-field text-sm"
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn-primary w-full text-sm">
                        Register
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <div className="card bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                  <div className="flex items-center gap-2 mb-3">
                    <School className="w-6 h-6" />
                    <h2 className="text-xl font-bold">Your School</h2>
                  </div>
                  <h3 className="text-2xl font-bold mb-2">{schoolData.name}</h3>
                  <p className="text-sm opacity-90 mb-3">
                    {schoolData.city && schoolData.state ? `${schoolData.city}, ${schoolData.state}` : 'Location not set'}
                  </p>
                  <div className="bg-white/20 rounded-lg p-3">
                    <p className="text-xs opacity-75 mb-1">School Code</p>
                    <p className="text-2xl font-bold font-mono">{schoolData.code}</p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs opacity-75">Students</p>
                      <p className="text-2xl font-bold">{schoolData.students?.length || 0}</p>
                    </div>
                    <div>
                      <p className="text-xs opacity-75">Pending</p>
                      <p className="text-2xl font-bold">{pendingRequests.length}</p>
                    </div>
                  </div>
                </div>

                {/* Pending Requests */}
                {pendingRequests.length > 0 && (
                  <div className="card">
                    <div className="flex items-center gap-2 mb-4">
                      <Users className="w-5 h-5 text-orange-600" />
                      <h3 className="font-bold text-gray-800">Pending Requests</h3>
                      <span className="ml-auto bg-orange-100 text-orange-700 px-2 py-1 rounded-full text-xs font-bold">
                        {pendingRequests.length}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {pendingRequests.map((request) => (
                        <div key={request.userId._id} className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{request.avatar}</span>
                              <div>
                                <p className="font-semibold text-sm">{request.username}</p>
                                <p className="text-xs text-gray-500">
                                  {new Date(request.requestedAt).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveStudent(request.userId._id)}
                              className="flex-1 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                            >
                              <Check className="w-4 h-4" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectStudent(request.userId._id)}
                              className="flex-1 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                            >
                              <X className="w-4 h-4" />
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inter-school Partnerships */}
                <div className="card bg-gradient-to-br from-blue-50 to-indigo-50">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Globe className="w-6 h-6 text-indigo-600" />
                      <h3 className="font-bold text-gray-800">Inter-school Battles</h3>
                    </div>
                    <button
                      onClick={() => setShowPartnershipSection(!showPartnershipSection)}
                      className="text-sm text-indigo-600 hover:text-indigo-700 font-semibold"
                    >
                      {showPartnershipSection ? 'Hide' : 'Manage'}
                    </button>
                  </div>

                  {/* Enable/Disable Toggle */}
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg mb-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-indigo-600" />
                      <div>
                        <p className="text-sm font-semibold text-gray-800">Inter-school Matchmaking</p>
                        <p className="text-xs text-gray-500">Allow students to battle other schools</p>
                      </div>
                    </div>
                    <button
                      onClick={handleToggleInterschool}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        interschoolEnabled ? 'bg-indigo-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          interschoolEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <p className="text-xs text-gray-600 mb-3">
                    {interschoolEnabled 
                      ? `✅ Enabled with ${partners.length} partner school(s)` 
                      : '🔒 Disabled - Enable to allow cross-school battles'}
                  </p>

                  <AnimatePresence>
                    {showPartnershipSection && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-4"
                      >
                        {/* Send Partnership Request */}
                        <div className="bg-white p-3 rounded-lg">
                          <label className="block text-xs font-medium text-gray-700 mb-2">
                            Send Partnership Request
                          </label>
                          <div className="flex gap-2">
                            <select
                              value={selectedSchool}
                              onChange={(e) => setSelectedSchool(e.target.value)}
                              className="flex-1 text-sm border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                              <option value="">Select a school...</option>
                              {allSchools.map(school => (
                                <option key={school._id} value={school._id}>
                                  {school.name} ({school.city || 'Unknown'})
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={handleSendPartnershipRequest}
                              disabled={!selectedSchool}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 flex items-center gap-1"
                            >
                              <Send className="w-4 h-4" />
                              Send
                            </button>
                          </div>
                        </div>

                        {/* Partner Schools */}
                        {partners.length > 0 && (
                          <div className="bg-white p-3 rounded-lg">
                            <p className="text-xs font-semibold text-gray-700 mb-2">Partner Schools ({partners.length})</p>
                            <div className="space-y-2">
                              {partners.map(partner => (
                                <div key={partner._id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                  <div>
                                    <p className="text-sm font-semibold text-gray-800">{partner.name}</p>
                                    <p className="text-xs text-gray-500">
                                      {partner.city}, {partner.state} • {partner.interschoolEnabled ? '✅ Active' : '🔒 Inactive'}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Pending Partnership Requests */}
                        {pendingPartnerRequests.length > 0 && (
                          <div className="bg-white p-3 rounded-lg">
                            <p className="text-xs font-semibold text-gray-700 mb-2">
                              Pending Requests ({pendingPartnerRequests.length})
                            </p>
                            <div className="space-y-2">
                              {pendingPartnerRequests.map(request => (
                                <div key={request.schoolId._id} className="p-2 bg-gray-50 rounded-lg">
                                  <div className="flex items-center justify-between mb-2">
                                    <div>
                                      <p className="text-sm font-semibold text-gray-800">{request.schoolName}</p>
                                      <p className="text-xs text-gray-500">
                                        {new Date(request.requestedAt).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleApprovePartnership(request.schoolId._id)}
                                      className="flex-1 bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs font-semibold flex items-center justify-center gap-1"
                                    >
                                      <Check className="w-3 h-3" />
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => handleRejectPartnership(request.schoolId._id)}
                                      className="flex-1 bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded text-xs font-semibold flex items-center justify-center gap-1"
                                    >
                                      <X className="w-3 h-3" />
                                      Reject
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </div>

          {/* Battle Management */}
          <div className="lg:col-span-2 space-y-6">
            {/* Room Code Display (if game created) */}
            {gameState.roomCode && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card bg-gradient-to-r from-indigo-500 to-purple-600 text-white"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm opacity-90 mb-1">Room Code</p>
                    <p className="text-4xl font-bold tracking-wider">{gameState.roomCode}</p>
                    <p className="text-sm opacity-90 mt-2">
                      Share this code with your students
                    </p>
                  </div>
                  <button
                    onClick={copyRoomCode}
                    className="bg-white text-indigo-600 px-4 py-2 rounded-lg hover:bg-gray-100 transition-all flex items-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    Copy
                  </button>
                </div>

                {/* Players Waiting */}
                <div className="mt-4 pt-4 border-t border-white/20">
                  <p className="text-sm mb-2">Students joined: {gameState.players?.length || 0}/2</p>
                  <div className="flex gap-2">
                    {gameState.players?.map((player, idx) => (
                      <div
                        key={idx}
                        className="bg-white/20 px-3 py-1 rounded-lg text-sm"
                      >
                        {player.avatar} {player.username}
                      </div>
                    ))}
                  </div>
                  {gameState.players?.length < 2 && (
                    <p className="text-xs mt-2 opacity-75">Waiting for students to join...</p>
                  )}
                  {gameState.players?.length >= 2 && (
                    <p className="text-xs mt-2 opacity-90 font-semibold">✅ Ready to start!</p>
                  )}
                </div>
              </motion.div>
            )}

        {/* Create Game Form */}
        <div className="card">
          <div className="flex items-center gap-2 mb-6">
            <FileText className="w-6 h-6 text-indigo-600" />
            <h2 className="text-2xl font-bold text-gray-800">Create New Battle</h2>
          </div>

          {!schoolData && (
            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4 mb-4">
              <p className="text-yellow-800 font-semibold mb-2">⚠️ School Registration Required</p>
              <p className="text-sm text-yellow-700">
                You must register your school before creating battles. Please complete the school registration form on the left.
              </p>
            </div>
          )}

          <form onSubmit={handleCreateGame} className="space-y-6">
            {/* Syllabus Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Syllabus / Topic Content
              </label>
              <textarea
                value={syllabus}
                onChange={(e) => setSyllabus(e.target.value)}
                className="input-field min-h-[200px] resize-y"
                placeholder="Enter the syllabus or topic content. The AI will generate questions based on this..."
                required
                disabled={!schoolData}
              />
              <p className="text-xs text-gray-500 mt-1">
                Tip: Be specific and include key concepts you want to test
              </p>
            </div>

            {/* Question Count */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Questions
              </label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="input-field"
                disabled={!schoolData}
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={7}>7 Questions</option>
                <option value={10}>10 Questions</option>
              </select>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !syllabus.trim() || !schoolData}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              title={!schoolData ? 'Register your school first to create battles' : ''}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating Questions with AI...
                </span>
              ) : !schoolData ? (
                '🔒 Register School First'
              ) : (
                '🎮 Generate Battle'
              )}
            </button>
          </form>

          {/* Success Message */}
          {showSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg"
            >
              ✅ Battle created successfully! Share the room code with your students.
            </motion.div>
          )}
        </div>

        {/* Instructions */}
        <div className="card bg-gradient-to-br from-gray-50 to-gray-100">
          <h3 className="font-semibold text-gray-800 mb-3">📚 How it works</h3>
          <ol className="space-y-2 text-sm text-gray-700">
            <li>1. Register your school to manage students</li>
            <li>2. Students request to join - approve them</li>
            <li>3. Create battles by entering syllabus content</li>
            <li>4. Share room code with approved students</li>
            <li>5. Students compete - AI evaluates answers</li>
            <li>6. Watch the tug-of-war battle live!</li>
          </ol>
        </div>
          </div>
        </div>

        {/* Leaderboard Section */}
        <div className="card bg-gradient-to-br from-amber-50 to-orange-50">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-3 rounded-xl shadow-lg">
                <Trophy className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Student Leaderboard</h2>
                <p className="text-sm text-gray-600">
                  {schoolData ? `${schoolData.name} - Top performers by total score` : 'Real-time rankings based on total scores'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <TrendingUp className="w-4 h-4" />
              <span>Updates every 10s</span>
            </div>
          </div>

          {!schoolData ? (
            <div className="text-center py-12">
              <School className="w-16 h-16 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">Register your school first</p>
              <p className="text-sm text-gray-400 mt-1">The leaderboard will show students from your school once registered</p>
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="text-center py-12">
              <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No students from your school have participated yet</p>
              <p className="text-sm text-gray-400 mt-1">Rankings will appear once approved students complete battles</p>
            </div>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((student, index) => {
                const isTop3 = index < 3;
                const medals = ['🥇', '🥈', '🥉'];
                const gradients = [
                  'from-yellow-400 to-amber-500',
                  'from-gray-300 to-gray-400',
                  'from-orange-400 to-amber-600'
                ];

                return (
                  <motion.div
                    key={student._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`
                      relative flex items-center gap-4 p-4 rounded-xl
                      ${isTop3 
                        ? `bg-gradient-to-r ${gradients[index]} text-white shadow-lg` 
                        : 'bg-white border-2 border-gray-200'
                      }
                    `}
                  >
                    {/* Rank Badge */}
                    <div className={`
                      flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg
                      ${isTop3 
                        ? 'bg-white/30 backdrop-blur-sm' 
                        : 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white'
                      }
                    `}>
                      {isTop3 ? medals[index] : `#${student.rank}`}
                    </div>

                    {/* Student Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{student.avatar}</span>
                        <h3 className={`font-bold text-lg truncate ${isTop3 ? 'text-white' : 'text-gray-800'}`}>
                          {student.username}
                        </h3>
                        {student.gender && (
                          <span className="text-xs opacity-75">
                            {student.gender === 'male' ? '👦' : student.gender === 'female' ? '👧' : '🧑'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className={`flex items-center gap-1 ${isTop3 ? 'text-white/90' : 'text-gray-600'}`}>
                          Level {student.level || 1}
                        </span>
                        <span className={`${isTop3 ? 'text-white/90' : 'text-gray-600'}`}>
                          {student.stats?.gamesWon || 0}W / {student.stats?.gamesPlayed || 0}G
                        </span>
                      </div>
                    </div>

                    {/* Score Display */}
                    <div className="text-right">
                      <div className={`text-3xl font-bold ${isTop3 ? 'text-white' : 'text-indigo-600'}`}>
                        {student.stats?.totalScore || 0}
                      </div>
                      <div className={`text-xs ${isTop3 ? 'text-white/75' : 'text-gray-500'}`}>
                        Total Score
                      </div>
                      {student.stats?.averageScore > 0 && (
                        <div className={`text-xs mt-1 ${isTop3 ? 'text-white/75' : 'text-gray-500'}`}>
                          Avg: {student.stats.averageScore.toFixed(1)}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Stats Summary */}
          {leaderboard.length > 0 && (
            <div className="mt-6 pt-6 border-t-2 border-amber-200 grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-800">{leaderboard.length}</p>
                <p className="text-xs text-gray-600">Total Students</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-800">
                  {leaderboard.reduce((sum, s) => sum + (s.stats?.gamesPlayed || 0), 0)}
                </p>
                <p className="text-xs text-gray-600">Total Battles</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-800">
                  {Math.round(leaderboard.reduce((sum, s) => sum + (s.stats?.averageScore || 0), 0) / leaderboard.length) || 0}
                </p>
                <p className="text-xs text-gray-600">Avg Score</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
