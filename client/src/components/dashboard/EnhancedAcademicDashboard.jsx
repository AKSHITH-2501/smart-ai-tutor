import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AcademicCapIcon,
  ChartBarIcon,
  BellIcon,
  ClockIcon,
  Cog6ToothIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import { useTheme } from '../../contexts/ThemeContext_new';

// Import new components
import PerformanceWidget from './PerformanceWidget';
import SmartNotificationSystem from '../notifications/SmartNotificationSystem';
import StudySessionTracker from '../study/StudySessionTracker';
import ProgressVisualization from '../analytics/ProgressVisualization';

const EnhancedAcademicDashboard = ({ userId }) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [compactMode, setCompactMode] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState({
    performance: true,
    notifications: true,
    studyTracker: true,
    progressViz: true
  });

  const tabs = [
    { id: 'overview', name: 'Overview', icon: AcademicCapIcon },
    { id: 'analytics', name: 'Analytics', icon: ChartBarIcon },
    { id: 'study', name: 'Study Tracker', icon: ClockIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon }
  ];

  const toggleWidget = (widgetId) => {
    setVisibleWidgets(prev => ({
      ...prev,
      [widgetId]: !prev[widgetId]
    }));
  };

  const handleSessionComplete = (sessionSummary) => {
    // Handle completed study session
    console.log('Session completed:', sessionSummary);
    // You could trigger a notification or update other components here
  };

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Quick Actions Bar */}
      <div className="glass-dark-strong rounded-2xl p-6 border-l-4 border-neon-cyan neon-glow-cyan">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-gradient-to-r from-neon-cyan to-neon-purple p-3 rounded-xl neon-glow-purple">
              <AcademicCapIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-dark-primary text-glow-cyan">Academic Dashboard</h3>
              <p className="text-sm text-dark-secondary">Track your learning progress and optimize study habits</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCompactMode(!compactMode)}
              className="btn-dark-secondary p-2 rounded-lg hover:neon-glow-cyan transition-all duration-300"
              title={compactMode ? "Expand widgets" : "Compact widgets"}
            >
              {compactMode ? <EyeIcon className="h-5 w-5 text-dark-accent" /> : <EyeSlashIcon className="h-5 w-5 text-dark-accent" />}
            </button>
            
            <div className="relative group">
              <button className="btn-dark-secondary p-2 rounded-lg hover:neon-glow-purple transition-all duration-300">
                <Cog6ToothIcon className="h-5 w-5 text-dark-accent" />
              </button>
              
              {/* Widget visibility controls */}
              <div className="absolute right-0 top-full mt-2 w-56 glass-dark-strong rounded-xl border border-dark z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <div className="p-4">
                  <p className="text-sm font-medium text-dark-primary mb-3">Widget Visibility</p>
                  <div className="space-y-3">
                    {[
                      { id: 'performance', name: 'Performance Widget' },
                      { id: 'notifications', name: 'Smart Notifications' },
                      { id: 'studyTracker', name: 'Study Tracker' },
                      { id: 'progressViz', name: 'Progress Charts' }
                    ].map((widget) => (
                      <label key={widget.id} className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visibleWidgets[widget.id]}
                          onChange={() => toggleWidget(widget.id)}
                          className="rounded bg-dark-tertiary border-dark text-neon-cyan focus:ring-neon-cyan"
                        />
                        <span className="text-sm text-dark-secondary hover:text-dark-accent transition-colors">{widget.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Widgets Grid */}
      <div className={`grid gap-6 ${compactMode ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 lg:grid-cols-2'}`}>
        {/* Performance Widget */}
        {visibleWidgets.performance && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <PerformanceWidget userId={userId} compact={compactMode} />
          </motion.div>
        )}

        {/* Study Session Tracker */}
        {visibleWidgets.studyTracker && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <StudySessionTracker 
              userId={userId} 
              compact={compactMode} 
              onSessionComplete={handleSessionComplete}
            />
          </motion.div>
        )}

        {/* Smart Notifications */}
        {visibleWidgets.notifications && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={compactMode ? '' : 'lg:col-span-2'}
          >
            <SmartNotificationSystem userId={userId} isMinimized={compactMode} />
          </motion.div>
        )}
      </div>

      {/* Progress Visualization - Full Width */}
      {visibleWidgets.progressViz && !compactMode && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <ProgressVisualization userId={userId} />
        </motion.div>
      )}
    </div>
  );

  const renderAnalyticsTab = () => (
    <div className="space-y-6">
      <ProgressVisualization userId={userId} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PerformanceWidget userId={userId} compact={false} />
        <SmartNotificationSystem userId={userId} isMinimized={false} />
      </div>
    </div>
  );

  const renderStudyTab = () => (
    <div className="space-y-6">
      <StudySessionTracker 
        userId={userId} 
        compact={false} 
        onSessionComplete={handleSessionComplete}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PerformanceWidget userId={userId} compact={false} />
        <div className="glass-dark-strong rounded-2xl border border-dark neon-glow-purple p-6">
          <h3 className="text-lg font-semibold text-dark-primary mb-4 text-glow-cyan">Study Tips</h3>
          <div className="space-y-3">
            <div className="p-3 glass-dark rounded-xl border border-dark-secondary bg-gradient-to-r from-blue-500/20 to-cyan-500/20 neon-glow-subtle">
              <p className="text-sm text-neon-cyan font-medium">Pomodoro Technique</p>
              <p className="text-xs text-dark-secondary mt-1">Study for 25 minutes, then take a 5-minute break</p>
            </div>
            <div className="p-3 glass-dark rounded-xl border border-dark-secondary bg-gradient-to-r from-green-500/20 to-emerald-500/20 neon-glow-subtle">
              <p className="text-sm text-neon-green font-medium">Active Recall</p>
              <p className="text-xs text-dark-secondary mt-1">Test yourself regularly instead of just re-reading</p>
            </div>
            <div className="p-3 glass-dark rounded-xl border border-dark-secondary bg-gradient-to-r from-purple-500/20 to-pink-500/20 neon-glow-subtle">
              <p className="text-sm text-neon-purple font-medium">Spaced Repetition</p>
              <p className="text-xs text-dark-secondary mt-1">Review material at increasing intervals</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNotificationsTab = () => (
    <div className="space-y-6">
      <SmartNotificationSystem userId={userId} isMinimized={false} />
      <div className="glass-dark-strong rounded-2xl border border-dark neon-glow-purple p-6">
        <h3 className="text-lg font-semibold text-dark-primary mb-4 text-glow-cyan">Notification Settings</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 glass-dark rounded-xl border border-dark-secondary">
            <div>
              <p className="text-sm font-medium text-dark-primary">Study Reminders</p>
              <p className="text-xs text-dark-secondary">Get notified about optimal study times</p>
            </div>
            <input type="checkbox" defaultChecked className="rounded bg-dark-surface border-dark-secondary text-neon-cyan focus:ring-neon-cyan" />
          </div>
          
          <div className="flex items-center justify-between p-3 glass-dark rounded-xl border border-dark-secondary">
            <div>
              <p className="text-sm font-medium text-dark-primary">Performance Alerts</p>
              <p className="text-xs text-dark-secondary">Alerts when performance drops below targets</p>
            </div>
            <input type="checkbox" defaultChecked className="rounded bg-dark-surface border-dark-secondary text-neon-pink focus:ring-neon-pink" />
          </div>
          
          <div className="flex items-center justify-between p-3 glass-dark rounded-xl border border-dark-secondary">
            <div>
              <p className="text-sm font-medium text-dark-primary">Achievement Celebrations</p>
              <p className="text-xs text-dark-secondary">Celebrate study streaks and milestones</p>
            </div>
            <input type="checkbox" defaultChecked className="rounded bg-dark-surface border-dark-secondary text-neon-green focus:ring-neon-green" />
          </div>
          
          <div className="flex items-center justify-between p-3 glass-dark rounded-xl border border-dark-secondary">
            <div>
              <p className="text-sm font-medium text-dark-primary">Break Reminders</p>
              <p className="text-xs text-dark-secondary">Reminders to take breaks during long study sessions</p>
            </div>
            <input type="checkbox" defaultChecked className="rounded bg-dark-surface border-dark-secondary text-neon-purple focus:ring-neon-purple" />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-dark-primary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="mb-8">
          <div className="glass-dark-strong rounded-2xl p-1 border border-dark">
            <nav className="flex space-x-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-3 px-4 rounded-xl font-medium text-sm whitespace-nowrap flex items-center space-x-2 transition-all duration-300 ${
                      activeTab === tab.id
                        ? 'bg-gradient-to-r from-neon-cyan to-neon-purple text-black neon-glow-cyan'
                        : 'text-dark-secondary hover:text-dark-accent hover:bg-glass-dark'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-semibold">{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'overview' && renderOverviewTab()}
          {activeTab === 'analytics' && renderAnalyticsTab()}
          {activeTab === 'study' && renderStudyTab()}
          {activeTab === 'notifications' && renderNotificationsTab()}
        </motion.div>
      </div>
    </div>
  );
};

export default EnhancedAcademicDashboard;
