import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useGame } from '../context/GameContext';
import { motion } from 'framer-motion';
import { LogOut, Trophy, TrendingUp, Star, Award, Target, Search, X } from 'lucide-react';
import api from '../lib/api';

// Rank system based on level
const getRank = (level) => {
  if (level >= 50) return { name: 'Legendary', color: 'from-yellow-400 to-orange-500', icon: '👑' };
  if (level >= 40) return { name: 'Master', color: 'from-purple-500 to-pink-500', icon: '⭐' };
  if (level >= 30) return { name: 'Diamond', color: 'from-blue-400 to-cyan-400', icon: '💎' };
  if (level >= 20) return { name: 'Platinum', color: 'from-gray-300 to-gray-400', icon: '🥈' };
  if (level >= 10) return { name: 'Gold', color: 'from-yellow-300 to-yellow-500', icon: '🥇' };
  return { name: 'Bronze', color: 'from-orange-400 to-orange-600', icon: '🥉' };
};

export default function StudentDashboard() {
  const { user, logout, refreshUser } = useUser();
  const { joinGame, findMatch, cancelMatchmaking, loading, error, matchmaking, gameState } = useGame();
  const [roomCode, setRoomCode] = useState('');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (user) {
      // Refresh user data when component mounts
      refreshUser();
      fetchUserStats();
    }
  }, [user?._id]);

  const fetchUserStats = async () => {
    try {
      const response = await api.get(`/users/${user._id}/stats`);
      setStats(response.data.stats);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const handleJoinGame = async (e) => {
    e.preventDefault();

    if (!roomCode.trim()) {
      alert('Please enter a room code');
      return;
    }

    // Check if student is approved
    if (user.schoolApprovalStatus !== 'approved') {
      if (user.schoolApprovalStatus === 'pending') {
        alert('⏳ Please wait for your teacher to approve your school registration before joining battles');
      } else if (user.schoolApprovalStatus === 'rejected') {
        alert('❌ Your school registration was not approved. Please contact your teacher');
      } else {
        alert('⚠️ Please select a school and get approval before joining battles');
      }
      return;
    }

    try {
      await joinGame(
        roomCode.toUpperCase().trim(),
        user._id,
        user.username,
        user.avatar,
        user.gender
      );
    } catch (err) {
      console.error('Error joining game:', err);
      if (err.message.includes('approved student')) {
        alert('⚠️ You must be an approved student to join battles');
      }
    }
  };

  const handleFindMatch = async () => {
    // Check if student is approved
    if (user.schoolApprovalStatus !== 'approved') {
      if (user.schoolApprovalStatus === 'pending') {
        alert('⏳ Please wait for your teacher to approve your school registration before joining battles');
      } else if (user.schoolApprovalStatus === 'rejected') {
        alert('❌ Your school registration was not approved. Please contact your teacher');
      } else {
        alert('⚠️ Please select a school and get approval before joining battles');
      }
      return;
    }

    if (!user.school) {
      alert('⚠️ Please join a school first to find matches');
      return;
    }

    try {
      await findMatch(
        user._id,
        user.username,
        user.avatar,
        user.gender,
        user.school
      );
    } catch (err) {
      console.error('Error finding match:', err);
      alert(err.message || 'Failed to find match');
    }
  };

  const handleCancelMatchmaking = () => {
    cancelMatchmaking(user._id, user.school);
  };

  const rank = getRank(user?.level || 1);
  const winRate = user?.stats?.gamesPlayed > 0 
    ? Math.round((user.stats.gamesWon / user.stats.gamesPlayed) * 100) 
    : 0;
  
  // Calculate XP progress (assuming we have xp and level info)
  const xpForNextLevel = Math.floor(100 * Math.pow(user?.level || 1, 1.5));
  const xpProgress = user?.xp || 0;
  const xpPercentage = (xpProgress / xpForNextLevel) * 100;

  // Check if student can join battles
  const canJoinBattles = user?.schoolApprovalStatus === 'approved';

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              {user?.avatar} {user?.username}
            </h1>
            <p className="text-gray-600 mt-1">Ready to compete?</p>
          </div>
          <button
            onClick={logout}
            className="btn-secondary flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {/* School Approval Status Banner */}
        {user?.schoolApprovalStatus === 'pending' && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card bg-yellow-50 border-2 border-yellow-300 mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="text-3xl">⏳</div>
              <div className="flex-1">
                <h3 className="font-bold text-yellow-800">Approval Pending</h3>
                <p className="text-sm text-yellow-700 mt-1">
                  Your school registration is pending approval from your teacher. You'll be able to join battles once approved.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {user?.schoolApprovalStatus === 'rejected' && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card bg-red-50 border-2 border-red-300 mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="text-3xl">❌</div>
              <div className="flex-1">
                <h3 className="font-bold text-red-800">Request Rejected</h3>
                <p className="text-sm text-red-700 mt-1">
                  Your school registration was not approved. Please contact your teacher or try a different school.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {user?.schoolApprovalStatus === 'approved' && user?.school && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card bg-green-50 border-2 border-green-300 mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="text-3xl">✅</div>
              <div className="flex-1">
                <h3 className="font-bold text-green-800">Approved Student</h3>
                <p className="text-sm text-green-700 mt-1">
                  You're an approved member of your school. Ready to join battles!
                </p>
              </div>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Profile & Rank Card */}
          <div className="lg:col-span-1">
            <div className={`card bg-gradient-to-br ${rank.color} text-white`}>
              <div className="text-center">
                <div className="text-6xl mb-3">{rank.icon}</div>
                <h2 className="text-2xl font-bold mb-1">{rank.name}</h2>
                <p className="text-sm opacity-90 mb-4">Level {user?.level || 1}</p>
                
                {/* XP Progress */}
                <div className="bg-white/20 rounded-full h-3 mb-2 overflow-hidden">
                  <div 
                    className="bg-white h-full transition-all duration-500"
                    style={{ width: `${xpPercentage}%` }}
                  ></div>
                </div>
                <p className="text-xs opacity-90">
                  {xpProgress} / {xpForNextLevel} XP
                </p>
              </div>
            </div>

            {/* Achievements */}
            {user?.achievements && user.achievements.length > 0 && (
              <div className="card mt-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-500" />
                  Recent Achievements
                </h3>
                <div className="space-y-2">
                  {user.achievements.slice(-3).reverse().map((achievement, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-yellow-50 p-2 rounded-lg">
                      <span className="text-2xl">🏆</span>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-800">{achievement.name}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(achievement.unlockedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Stats & Join Game */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stats Grid */}
            <div className="card bg-gradient-to-br from-purple-50 to-pink-50">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Star className="w-6 h-6 text-purple-600" />
                Your Battle Stats
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center bg-white rounded-xl p-4">
                  <div className="flex items-center justify-center gap-1 text-3xl font-bold text-purple-600 mb-1">
                    <Trophy className="w-7 h-7" />
                    {user?.stats?.gamesWon || 0}
                  </div>
                  <div className="text-xs text-gray-600">Wins</div>
                </div>
                <div className="text-center bg-white rounded-xl p-4">
                  <div className="text-3xl font-bold text-indigo-600 mb-1">
                    {user?.stats?.gamesPlayed || 0}
                  </div>
                  <div className="text-xs text-gray-600">Games</div>
                </div>
                <div className="text-center bg-white rounded-xl p-4">
                  <div className="flex items-center justify-center gap-1 text-3xl font-bold text-pink-600 mb-1">
                    <TrendingUp className="w-7 h-7" />
                    {user?.stats?.averageScore || 0}
                  </div>
                  <div className="text-xs text-gray-600">Avg Score</div>
                </div>
                <div className="text-center bg-white rounded-xl p-4">
                  <div className="flex items-center justify-center gap-1 text-3xl font-bold text-green-600 mb-1">
                    <Target className="w-7 h-7" />
                    {winRate}%
                  </div>
                  <div className="text-xs text-gray-600">Win Rate</div>
                </div>
              </div>
            </div>

            {/* Auto Matchmaking */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card bg-gradient-to-br from-purple-50 to-indigo-50"
            >
              <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Search className="w-6 h-6 text-indigo-600" />
                Auto Match
              </h2>
              
              <p className="text-sm text-gray-600 mb-6">
                Find an opponent with similar score and skill level automatically
              </p>

              {matchmaking.searching ? (
                <div className="space-y-4">
                  <div className="bg-indigo-100 border-2 border-indigo-300 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
                      <p className="font-semibold text-indigo-800">{matchmaking.message}</p>
                    </div>
                    {matchmaking.queuePosition > 0 && (
                      <p className="text-sm text-indigo-600 mt-2">
                        Position in queue: {matchmaking.queuePosition}
                      </p>
                    )}
                    <p className="text-xs text-indigo-600 mt-2">
                      Your score: {user?.stats?.totalScore || 0} points
                    </p>
                  </div>
                  <button
                    onClick={handleCancelMatchmaking}
                    className="btn-secondary w-full flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    Cancel Search
                  </button>
                </div>
              ) : (
                <>
                  {!canJoinBattles && (
                    <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg text-sm mb-4">
                      {user?.schoolApprovalStatus === 'pending' && '⏳ Waiting for teacher approval'}
                      {user?.schoolApprovalStatus === 'rejected' && '❌ School registration not approved'}
                      {!user?.schoolApprovalStatus && '⚠️ Select a school first'}
                    </div>
                  )}
                  
                  <button
                    onClick={handleFindMatch}
                    disabled={loading || !canJoinBattles}
                    className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    title={!canJoinBattles ? 'You must be an approved student to find matches' : ''}
                  >
                    {loading ? (
                      <>
                        <div className="spinner"></div>
                        Finding Match...
                      </>
                    ) : !canJoinBattles ? (
                      '🔒 Approval Required'
                    ) : (
                      <>
                        <Search className="w-5 h-5" />
                        🎯 Find Match
                      </>
                    )}
                  </button>
                  
                  <div className="mt-4 pt-4 border-t border-indigo-200">
                    <p className="text-xs text-gray-500 text-center">
                      Or manually enter a room code below
                    </p>
                  </div>
                </>
              )}
            </motion.div>

            {/* Join Game Form */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card"
            >
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Join Battle</h2>

              <form onSubmit={handleJoinGame} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Enter Room Code
                  </label>
                  <input
                    type="text"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    className="input-field text-center text-2xl tracking-wider font-mono"
                    placeholder="ABC123"
                    maxLength={6}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Get the room code from your teacher
                  </p>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                {!canJoinBattles && (
                  <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg text-sm">
                    {user?.schoolApprovalStatus === 'pending' && '⏳ Waiting for teacher approval to join battles'}
                    {user?.schoolApprovalStatus === 'rejected' && '❌ School registration not approved. Contact your teacher'}
                    {!user?.schoolApprovalStatus && '⚠️ Select a school to join battles'}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !roomCode.trim() || !canJoinBattles}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                  title={!canJoinBattles ? 'You must be an approved student to join battles' : ''}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="spinner"></div>
                      Joining...
                    </span>
                  ) : !canJoinBattles ? (
                    '🔒 Approval Required'
                  ) : (
                    '⚔️ Join Battle'
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        </div>

        {/* Instructions */}
        <div className="card mt-6 bg-gradient-to-br from-gray-50 to-gray-100">
          <h3 className="font-semibold text-gray-800 mb-3">⚔️ Battle Rules</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            <li>• Enter the room code provided by your teacher</li>
            <li>• Answer questions to pull the rope towards you</li>
            <li>• AI evaluates your answers (0-100 points)</li>
            <li>• Pull the rope to your side to win!</li>
            <li>• Better answers = stronger pulls</li>
            <li>• Earn XP and level up to climb the ranks!</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
