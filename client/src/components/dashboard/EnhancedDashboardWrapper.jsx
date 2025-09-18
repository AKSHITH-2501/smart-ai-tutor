import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import EnhancedAcademicDashboard from './EnhancedAcademicDashboard';
import LoadingScreen from '../ui/LoadingScreen';

const EnhancedDashboardWrapper = () => {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
          <p className="text-gray-600">Please log in to access the enhanced dashboard.</p>
        </div>
      </div>
    );
  }

  return <EnhancedAcademicDashboard userId={user._id || user.id} user={user} />;
};

export default EnhancedDashboardWrapper;
