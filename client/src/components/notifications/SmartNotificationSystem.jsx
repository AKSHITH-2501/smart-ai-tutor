import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BellIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XMarkIcon,
  ClockIcon,
  AcademicCapIcon,
  CalendarIcon,
  TrophyIcon
} from '@heroicons/react/24/outline';
import { notificationAPI } from '../../services/api';
import { useTheme } from '../../contexts/ThemeContext_new';

const SmartNotificationSystem = ({ userId, isMinimized = false }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Notification types and their configurations
  const notificationTypes = {
    intervention: {
      icon: ExclamationTriangleIcon,
      color: 'red',
      priority: 'high'
    },
    reminder: {
      icon: ClockIcon,
      color: 'blue',
      priority: 'medium'
    },
    achievement: {
      icon: TrophyIcon,
      color: 'green',
      priority: 'low'
    },
    schedule: {
      icon: CalendarIcon,
      color: 'purple',
      priority: 'medium'
    },
    academic: {
      icon: AcademicCapIcon,
      color: 'indigo',
      priority: 'high'
    },
    info: {
      icon: InformationCircleIcon,
      color: 'gray',
      priority: 'low'
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Set up real-time notification polling
    const interval = setInterval(fetchNotifications, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, [userId]);

  const fetchNotifications = async () => {
    try {
      const response = await notificationAPI.getActiveNotifications();
      
      if (response.success && response.notifications) {
        const processedNotifications = processNotifications(response.notifications);
        setNotifications(processedNotifications);
        setUnreadCount(processedNotifications.filter(n => !n.read).length);
      } else {
        // Use mock data if API fails
        const mockNotifications = getMockNotifications();
        setNotifications(mockNotifications);
        setUnreadCount(mockNotifications.filter(n => !n.read).length);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      const mockNotifications = getMockNotifications();
      setNotifications(mockNotifications);
      setUnreadCount(mockNotifications.filter(n => !n.read).length);
    } finally {
      setLoading(false);
    }
  };

  const processNotifications = (rawNotifications) => {
    return rawNotifications.map(notification => ({
      id: notification._id || Math.random().toString(36).substr(2, 9),
      type: notification.type || 'info',
      title: notification.title || 'Notification',
      message: notification.message || notification.content || '',
      timestamp: new Date(notification.createdAt || Date.now()),
      read: notification.read || false,
      priority: notification.priority || notificationTypes[notification.type]?.priority || 'medium',
      actionUrl: notification.actionUrl,
      actionText: notification.actionText
    }));
  };

  const getMockNotifications = () => [
    {
      id: '1',
      type: 'intervention',
      title: 'Study Break Recommended',
      message: 'You\'ve been studying for 2 hours. Consider taking a 10-minute break to maintain focus.',
      timestamp: new Date(Date.now() - 5 * 60 * 1000),
      read: false,
      priority: 'high',
      actionText: 'Start Break Timer',
      actionUrl: '/break-timer'
    },
    {
      id: '2',
      type: 'reminder',
      title: 'Assignment Due Tomorrow',
      message: 'Math Assignment #5 is due tomorrow at 11:59 PM. You have 2 problems remaining.',
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      read: false,
      priority: 'high',
      actionText: 'Continue Assignment',
      actionUrl: '/assignments/math-5'
    },
    {
      id: '3',
      type: 'achievement',
      title: 'Study Streak Achievement!',
      message: 'Congratulations! You\'ve maintained a 7-day study streak.',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      read: true,
      priority: 'low'
    },
    {
      id: '4',
      type: 'schedule',
      title: 'Optimal Study Time',
      message: 'Based on your performance patterns, now is an optimal time for mathematics study.',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
      read: false,
      priority: 'medium',
      actionText: 'Start Math Session',
      actionUrl: '/study/mathematics'
    },
    {
      id: '5',
      type: 'academic',
      title: 'Performance Alert',
      message: 'Your Science quiz average has dropped below your target. Consider reviewing recent materials.',
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
      read: true,
      priority: 'high',
      actionText: 'Review Materials',
      actionUrl: '/subjects/science/review'
    }
  ];

  const markAsRead = async (notificationId) => {
    try {
      await notificationAPI.markAsRead(notificationId);
      
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === notificationId 
            ? { ...notification, read: true }
            : notification
        )
      );
      
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const dismissNotification = async (notificationId) => {
    try {
      await notificationAPI.dismiss(notificationId);
      
      const dismissedNotification = notifications.find(n => n.id === notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      if (dismissedNotification && !dismissedNotification.read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error dismissing notification:', error);
    }
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsRead(notification.id);
    }
    
    if (notification.actionUrl) {
      window.location.href = notification.actionUrl;
    }
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return timestamp.toLocaleDateString();
  };

  const sortedNotifications = notifications.sort((a, b) => {
    // Sort by priority first, then by timestamp
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
    if (priorityDiff !== 0) return priorityDiff;
    return b.timestamp - a.timestamp;
  });

  if (loading) {
    return (
      <div className="relative">
        <div className="p-2 glass-dark rounded-xl animate-pulse border border-dark-secondary">
          <BellIcon className="h-6 w-6 text-dark-secondary" />
        </div>
      </div>
    );
  }

  // Minimized view - just the bell icon with badge
  if (isMinimized) {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative p-2 text-dark-secondary hover:text-neon-cyan focus:outline-none focus:ring-2 focus:ring-neon-cyan rounded-xl glass-dark border border-dark-secondary transition-all duration-200 hover:border-neon-cyan"
        >
          <BellIcon className="h-6 w-6" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-gradient-to-r from-neon-pink to-neon-purple text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold neon-glow-pink animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute right-0 top-full mt-2 w-80 glass-dark-strong rounded-2xl border border-dark neon-glow-purple z-50"
            >
              <div className="p-4 border-b border-dark-secondary">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-dark-primary text-glow-cyan">Notifications</h3>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="text-dark-secondary hover:text-neon-pink transition-colors duration-200"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto custom-scrollbar">
                {sortedNotifications.length === 0 ? (
                  <div className="p-4 text-center text-dark-secondary">
                    No notifications
                  </div>
                ) : (
                  <div className="divide-y divide-dark-secondary">
                    {sortedNotifications.slice(0, 10).map((notification) => {
                      const TypeIcon = notificationTypes[notification.type]?.icon || InformationCircleIcon;
                      const color = notificationTypes[notification.type]?.color || 'gray';
                      
                      
                      const getNotificationColors = (type) => {
                        switch (type) {
                          case 'intervention':
                            return { icon: 'text-neon-pink', bg: 'bg-red-500/10', border: 'border-red-500/30' };
                          case 'achievement':
                            return { icon: 'text-neon-green', bg: 'bg-green-500/10', border: 'border-green-500/30' };
                          case 'reminder':
                            return { icon: 'text-neon-blue', bg: 'bg-blue-500/10', border: 'border-blue-500/30' };
                          case 'schedule':
                            return { icon: 'text-neon-purple', bg: 'bg-purple-500/10', border: 'border-purple-500/30' };
                          case 'academic':
                            return { icon: 'text-neon-cyan', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30' };
                          default:
                            return { icon: 'text-dark-secondary', bg: 'bg-gray-500/10', border: 'border-gray-500/30' };
                        }
                      };

                      const colors = getNotificationColors(notification.type);

                      return (
                        <motion.div
                          key={notification.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className={`p-4 hover:bg-dark-surface/50 cursor-pointer transition-all duration-200 ${!notification.read ? `${colors.bg} ${colors.border} border-l-4` : ''}`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex items-start space-x-3">
                            <TypeIcon className={`h-5 w-5 mt-0.5 ${colors.icon} flex-shrink-0`} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className={`text-sm font-medium ${!notification.read ? 'text-dark-primary text-glow' : 'text-dark-secondary'}`}>
                                  {notification.title}
                                </p>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    dismissNotification(notification.id);
                                  }}
                                  className="text-dark-secondary hover:text-neon-pink transition-colors duration-200"
                                >
                                  <XMarkIcon className="h-4 w-4" />
                                </button>
                              </div>
                              <p className="text-sm text-dark-secondary mt-1">
                                {notification.message}
                              </p>
                              <div className="flex items-center justify-between mt-2">
                                <span className="text-xs text-dark-secondary">
                                  {formatTimeAgo(notification.timestamp)}
                                </span>
                                {notification.actionText && (
                                  <span className="text-xs text-neon-cyan font-medium">
                                    {notification.actionText} →
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {sortedNotifications.length > 10 && (
                <div className="p-3 border-t border-dark-secondary glass-dark text-center">
                  <button className="text-sm text-neon-cyan hover:text-neon-blue transition-colors duration-200">
                    View all notifications
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Full notification panel view
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-dark-strong rounded-2xl border border-dark neon-glow-purple"
    >
      <div className="p-6 border-b border-dark-secondary">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-neon-cyan to-neon-blue p-2 rounded-xl">
              <BellIcon className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-dark-primary text-glow-cyan">Smart Notifications</h2>
          </div>
          {unreadCount > 0 && (
            <span className="bg-gradient-to-r from-neon-pink to-neon-purple text-white text-xs font-medium px-2.5 py-0.5 rounded-full neon-glow-pink">
              {unreadCount} unread
            </span>
          )}
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto custom-scrollbar">
        {sortedNotifications.length === 0 ? (
          <div className="p-8 text-center">
            <BellIcon className="h-12 w-12 text-dark-secondary mx-auto mb-4" />
            <p className="text-dark-secondary">No notifications yet</p>
            <p className="text-sm text-dark-surface mt-1">We'll notify you about important academic insights</p>
          </div>
        ) : (
          <div className="divide-y divide-dark-secondary">
            {sortedNotifications.map((notification) => {
              const TypeIcon = notificationTypes[notification.type]?.icon || InformationCircleIcon;
              
              const getNotificationColors = (type) => {
                switch (type) {
                  case 'intervention':
                    return { icon: 'text-neon-pink', bg: 'bg-red-500/10', border: 'border-red-500/30', tag: 'bg-red-500/20 text-neon-pink' };
                  case 'achievement':
                    return { icon: 'text-neon-green', bg: 'bg-green-500/10', border: 'border-green-500/30', tag: 'bg-green-500/20 text-neon-green' };
                  case 'reminder':
                    return { icon: 'text-neon-blue', bg: 'bg-blue-500/10', border: 'border-blue-500/30', tag: 'bg-blue-500/20 text-neon-blue' };
                  case 'schedule':
                    return { icon: 'text-neon-purple', bg: 'bg-purple-500/10', border: 'border-purple-500/30', tag: 'bg-purple-500/20 text-neon-purple' };
                  case 'academic':
                    return { icon: 'text-neon-cyan', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', tag: 'bg-cyan-500/20 text-neon-cyan' };
                  default:
                    return { icon: 'text-dark-secondary', bg: 'bg-gray-500/10', border: 'border-gray-500/30', tag: 'bg-gray-500/20 text-dark-secondary' };
                }
              };

              const colors = getNotificationColors(notification.type);
              
              return (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`p-4 hover:bg-dark-surface/50 transition-all duration-200 ${!notification.read ? `${colors.bg} border-l-4 ${colors.border}` : ''}`}
                >
                  <div className="flex items-start space-x-4">
                    <div className={`p-2 glass-dark rounded-xl border border-dark-secondary`}>
                      <TypeIcon className={`h-5 w-5 ${colors.icon}`} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className={`text-sm font-medium ${!notification.read ? 'text-dark-primary text-glow' : 'text-dark-secondary'}`}>
                          {notification.title}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-dark-secondary">
                            {formatTimeAgo(notification.timestamp)}
                          </span>
                          <button
                            onClick={() => dismissNotification(notification.id)}
                            className="text-dark-secondary hover:text-neon-pink transition-colors duration-200"
                          >
                            <XMarkIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      
                      <p className="text-sm text-dark-secondary mt-1 mb-3">
                        {notification.message}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${colors.tag}`}>
                            {notification.priority} priority
                          </span>
                          {!notification.read && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-neon-cyan to-neon-blue text-white neon-glow-cyan">
                              new
                            </span>
                          )}
                        </div>
                        
                        {notification.actionText && notification.actionUrl && (
                          <button
                            onClick={() => handleNotificationClick(notification)}
                            className="text-sm text-neon-cyan hover:text-neon-blue font-medium transition-colors duration-200"
                          >
                            {notification.actionText} →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default SmartNotificationSystem;
