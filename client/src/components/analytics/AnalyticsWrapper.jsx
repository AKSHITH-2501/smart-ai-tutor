import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import ProgressVisualization from '../analytics/ProgressVisualization';
import LoadingScreen from '../ui/LoadingScreen';

const AnalyticsWrapper = () => {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <div>Please log in</div>;

  return (
    <div className="min-h-screen bg-dark-primary py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ProgressVisualization userId={user._id || user.id} />
      </div>
    </div>
  );
};

export default AnalyticsWrapper;
