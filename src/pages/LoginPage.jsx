import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { motion } from 'framer-motion';
import { Users, GraduationCap, School, Lock, User } from 'lucide-react';
import api from '../lib/api';

const AVATARS = [
  '😊', '🤓', '😎', '🥳', '🤖', '👾', '🦸', '🧙'
];

export default function LoginPage() {
  const { login, register, loading, error } = useUser();
  const [isLoginMode, setIsLoginMode] = useState(true); // Toggle between login/register
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedGender, setSelectedGender] = useState(null);
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [schools, setSchools] = useState([]);
  const [step, setStep] = useState(1); // 1: credentials & role, 2: school selection (students only)

  useEffect(() => {
    if (selectedRole === 'student' && step === 2) {
      fetchSchools();
    }
  }, [selectedRole, step]);

  const fetchSchools = async () => {
    try {
      const response = await api.get('/schools/list');
      setSchools(response.data.schools || []);
    } catch (err) {
      console.error('Error fetching schools:', err);
    }
  };

  const handleContinue = (e) => {
    e.preventDefault();
    
    if (!username.trim() || !password.trim()) {
      alert('Please enter username and password');
      return;
    }

    if (!isLoginMode && password.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    if (!isLoginMode && password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (!isLoginMode && !selectedRole) {
      alert('Please select a role');
      return;
    }

    if (!isLoginMode && selectedRole === 'student' && !selectedGender) {
      alert('Please select your gender');
      return;
    }

    // Login mode - directly authenticate
    if (isLoginMode) {
      handleAuth();
    } else {
      // Register mode - check role
      if (selectedRole === 'student') {
        setStep(2); // Move to school selection
      } else {
        handleAuth(); // Teacher directly registers
      }
    }
  };

  const handleAuth = async () => {
    try {
      if (isLoginMode) {
        // Login
        await login(username.trim(), password);
      } else {
        // Register
        await register(username.trim(), password, selectedRole, selectedAvatar, selectedSchool, selectedGender);
      }
    } catch (err) {
      console.error('Auth error:', err);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card max-w-md w-full"
      >
        <div className="text-center mb-8">
          <motion.h1 
            className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-2"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            MindTug
          </motion.h1>
          <p className="text-gray-600">AI-Powered Learning Battle</p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleContinue} className="space-y-6">
            {/* Toggle Login/Register */}
            <div className="flex rounded-lg bg-gray-100 p-1">
              <button
                type="button"
                onClick={() => setIsLoginMode(true)}
                className={`flex-1 py-2 px-4 rounded-md transition-all ${
                  isLoginMode
                    ? 'bg-white text-indigo-600 shadow-sm font-semibold'
                    : 'text-gray-600'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setIsLoginMode(false)}
                className={`flex-1 py-2 px-4 rounded-md transition-all ${
                  !isLoginMode
                    ? 'bg-white text-indigo-600 shadow-sm font-semibold'
                    : 'text-gray-600'
                }`}
              >
                Register
              </button>
            </div>

            {/* Username Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 inline mr-1" />
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="Enter your username"
                required
              />
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Lock className="w-4 h-4 inline mr-1" />
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Enter your password"
                required
                minLength={6}
              />
            </div>

            {/* Confirm Password (Register only) */}
            {!isLoginMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Lock className="w-4 h-4 inline mr-1" />
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-field"
                  placeholder="Confirm your password"
                  required
                  minLength={6}
                />
              </motion.div>
            )}

            {/* Role Selection (Register only) */}
            {!isLoginMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Select Role
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedRole('teacher')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      selectedRole === 'teacher'
                        ? 'border-indigo-600 bg-indigo-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <GraduationCap className="w-8 h-8 mx-auto mb-2 text-indigo-600" />
                    <span className="block font-semibold">Teacher</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedRole('student')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      selectedRole === 'student'
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Users className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                    <span className="block font-semibold">Student</span>
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* Gender Selection (Register + Student only) */}
            {!isLoginMode && selectedRole === 'student' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Select Gender
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedGender('male')}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      selectedGender === 'male'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="block text-2xl mb-1">👦</span>
                    <span className="block text-sm font-semibold">Male</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedGender('female')}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      selectedGender === 'female'
                        ? 'border-pink-600 bg-pink-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="block text-2xl mb-1">👧</span>
                    <span className="block text-sm font-semibold">Female</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedGender('other')}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      selectedGender === 'other'
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="block text-2xl mb-1">🧑</span>
                    <span className="block text-sm font-semibold">Other</span>
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* Avatar Selection (Register + Student only) */}
            {!isLoginMode && selectedRole === 'student' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Choose Avatar
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {AVATARS.map((avatar) => (
                    <button
                      key={avatar}
                      type="button"
                      onClick={() => setSelectedAvatar(avatar)}
                      className={`text-3xl p-3 rounded-lg border-2 transition-all ${
                        selectedAvatar === avatar
                          ? 'border-purple-600 bg-purple-50 scale-110'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {avatar}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !username.trim() || !password.trim() || (!isLoginMode && !selectedRole)}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <div className="spinner mr-2"></div>
                  {isLoginMode ? 'Logging in...' : 'Registering...'}
                </span>
              ) : isLoginMode ? (
                'Login'
              ) : selectedRole === 'teacher' ? (
                'Register'
              ) : (
                'Continue'
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-6">{/* School Selection for Students */}
            <div className="text-center mb-4">
              <School className="w-12 h-12 mx-auto text-purple-600 mb-2" />
              <h2 className="text-2xl font-bold text-gray-800">Select Your School</h2>
              <p className="text-sm text-gray-600 mt-1">Choose your school to join</p>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {schools.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No schools available yet</p>
                  <p className="text-sm text-gray-400 mt-2">Ask your teacher to register your school</p>
                </div>
              ) : (
                schools.map((school) => (
                  <motion.button
                    key={school._id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedSchool(school._id)}
                    className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                      selectedSchool === school._id
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-800">{school.name}</h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {school.city && school.state ? `${school.city}, ${school.state}` : 'Location not specified'}
                        </p>
                        <p className="text-xs text-purple-600 mt-1 font-mono">Code: {school.code}</p>
                      </div>
                      {selectedSchool === school._id && (
                        <div className="text-2xl">✓</div>
                      )}
                    </div>
                  </motion.button>
                ))
              )}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="btn-secondary flex-1"
              >
                Back
              </button>
              <button
                onClick={handleAuth}
                disabled={loading || !selectedSchool}
                className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="spinner mr-2"></div>
                    Registering...
                  </span>
                ) : (
                  'Request to Join'
                )}
              </button>
            </div>

            <p className="text-xs text-center text-gray-500">
              Your request will be sent to the school's teachers for approval
            </p>
          </div>
        )}

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Teachers create battles • Students compete • AI judges</p>
        </div>
      </motion.div>
    </div>
  );
}
