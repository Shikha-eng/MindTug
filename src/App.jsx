import { useState, useEffect } from 'react';
import { useUser } from './context/UserContext';
import { useGame } from './context/GameContext';
import LoginPage from './pages/LoginPage';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import GameBattle from './pages/GameBattle';

function App() {
  const { user } = useUser();
  const { gameState } = useGame();
  const [currentView, setCurrentView] = useState('login');

  useEffect(() => {
    if (!user) {
      setCurrentView('login');
    } else if (gameState.status === 'waiting' || gameState.status === 'active' || gameState.status === 'completed') {
      setCurrentView('battle');
    } else if (user.role === 'teacher') {
      setCurrentView('teacher-dashboard');
    } else {
      setCurrentView('student-dashboard');
    }
  }, [user, gameState.status]);

  const renderView = () => {
    switch (currentView) {
      case 'login':
        return <LoginPage />;
      case 'teacher-dashboard':
        return <TeacherDashboard />;
      case 'student-dashboard':
        return <StudentDashboard />;
      case 'battle':
        return <GameBattle />;
      default:
        return <LoginPage />;
    }
  };

  return (
    <div className="min-h-screen">
      {renderView()}
    </div>
  );
}

export default App;
