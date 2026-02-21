import { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('mindtug_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (err) {
        console.error('Error parsing saved user:', err);
        localStorage.removeItem('mindtug_user');
      }
    }
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/users/login', {
        username,
        password
      });

      const userData = response.data.user;
      const token = response.data.token;
      
      setUser(userData);
      localStorage.setItem('mindtug_user', JSON.stringify(userData));
      localStorage.setItem('mindtug_token', token);
      
      return userData;
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to login';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const register = async (username, password, role, avatar = '🦁', schoolId = null, gender = null) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/users/register', {
        username,
        password,
        role,
        avatar,
        gender
      });

      const userData = response.data.user;
      const token = response.data.token;
      
      // If student selected a school, send join request
      if (role === 'student' && schoolId) {
        try {
          await api.post('/schools/join-request', {
            schoolId,
            studentId: userData._id,
            username: userData.username,
            avatar: userData.avatar
          });
          // Update local user data to reflect pending status
          userData.school = schoolId;
          userData.schoolApprovalStatus = 'pending';
        } catch (schoolErr) {
          console.error('Error sending school request:', schoolErr);
          setError(schoolErr.response?.data?.error || 'Failed to send school request');
          // Still allow registration even if school request fails
        }
      }
      
      setUser(userData);
      localStorage.setItem('mindtug_user', JSON.stringify(userData));
      localStorage.setItem('mindtug_token', token);
      
      return userData;
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to register';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('mindtug_user');
    localStorage.removeItem('mindtug_game');
  };

  const updateUser = async (updates) => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.patch(`/users/${user._id}`, updates);
      const updatedUser = response.data.user;
      
      setUser(updatedUser);
      localStorage.setItem('mindtug_user', JSON.stringify(updatedUser));
      
      return updatedUser;
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to update user';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    if (!user) return;

    try {
      const response = await api.get(`/users/${user._id}`);
      const updatedUser = response.data.user;
      
      setUser(updatedUser);
      localStorage.setItem('mindtug_user', JSON.stringify(updatedUser));
      
      return updatedUser;
    } catch (err) {
      console.error('Error refreshing user:', err);
      return null;
    }
  };

  const getUserStats = async () => {
    if (!user) return null;

    try {
      const response = await api.get(`/users/${user._id}/stats`);
      return response.data;
    } catch (err) {
      console.error('Error fetching user stats:', err);
      return null;
    }
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    updateUser,
    refreshUser,
    getUserStats
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within UserProvider');
  }
  return context;
};

export default UserContext;
