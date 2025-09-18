import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import SmartNotificationSystem from './SmartNotificationSystem';
import LoadingScreen from '../ui/LoadingScreen';

const NotificationsWrapper = () => {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) return <div>Please log in</div>;

  return (
    <div className="min-h-screen bg-dark-primary py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <SmartNotificationSystem userId={user._id || user.id} />
      </div>
    </div>
  );
};

export default NotificationsWrapper;
