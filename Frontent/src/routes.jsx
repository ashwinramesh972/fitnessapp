// src/routes.jsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import MobileAppLayout from './components/layout/MobileAppLayout';
import Login        from './pages/Auth/Login';
import Register     from './pages/Auth/Register';
import Dashboard    from './pages/Dashboard/Dashboard';
import WorkoutToday from './pages/Workout/WorkoutToday';
import PlanSelection from './pages/Workout/PlanSelection';
import FoodPage     from './pages/Food/FoodPage';
import JournalPage  from './pages/Journal/JournalPage';
import ProgressPage from './pages/Progress/ProgressPage';  // weight-log page
import CardioPage   from './pages/Cardio/CardioPage';
import StatsPage    from './pages/Stats/StatsPage';        // NEW stats hub

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login"    element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute><MobileAppLayout /></ProtectedRoute>}>
        <Route path="/"         element={<Dashboard />} />
        <Route path="/workout"  element={<WorkoutToday />} />
        <Route path="/plans"    element={<PlanSelection />} />
        <Route path="/food"     element={<FoodPage />} />
        <Route path="/cardio"   element={<CardioPage />} />
        <Route path="/journal"  element={<JournalPage />} />
        <Route path="/progress" element={<ProgressPage />} />  {/* weight log — keep for direct link */}
        <Route path="/stats"    element={<StatsPage />} />     {/* new hub — linked from bottom nav */}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
