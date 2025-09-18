import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  AcademicCapIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { useTheme } from '../../contexts/ThemeContext_new';

const PerformanceWidget = ({ userId, compact = false }) => {
  const { isDark } = useTheme();
  const [performanceData, setPerformanceData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformanceData();
  }, [userId]);

  const fetchPerformanceData = async () => {
    try {
      const response = await fetch(`/api/performance/analytics?userId=${userId}`);
      const data = await response.json();
      
      if (data.success) {
        setPerformanceData(data.data);
      } else {
        setPerformanceData(getMockData());
      }
    } catch (error) {
      console.error('Performance data fetch error:', error);
      setPerformanceData(getMockData());
    } finally {
      setLoading(false);
    }
  };

  const getMockData = () => ({
    overallMetrics: {
      gpa: 3.7,
      studyEfficiency: 78,
      completionRate: 85,
      trend: 'up'
    },
    recentAssignments: [
      { name: 'Math Quiz', score: 88, maxScore: 100, subject: 'Mathematics' },
      { name: 'Science Lab', score: 92, maxScore: 100, subject: 'Science' },
      { name: 'History Essay', score: 85, maxScore: 100, subject: 'History' }
    ],
    weeklyProgress: {
      hoursStudied: 24,
      hoursPlanned: 30,
      tasksCompleted: 15,
      tasksTotal: 18
    }
  });

  if (loading) {
    return (
      <div className="glass-dark-strong rounded-2xl p-6 border border-dark animate-pulse">
        <div className="h-4 bg-dark-surface rounded w-1/4 mb-4"></div>
        <div className="h-8 bg-dark-surface rounded w-1/2 mb-2"></div>
        <div className="h-4 bg-dark-surface rounded w-3/4"></div>
      </div>
    );
  }

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-xl p-4 border border-dark-secondary"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-dark-primary">Performance</h3>
          {performanceData.overallMetrics.trend === 'up' ? (
            <ArrowTrendingUpIcon className="h-4 w-4 text-neon-green" />
          ) : (
            <ArrowTrendingDownIcon className="h-4 w-4 text-neon-pink" />
          )}
        </div>
        
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-dark-secondary">GPA</span>
            <span className="text-sm font-semibold text-dark-primary">{performanceData.overallMetrics.gpa}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-dark-secondary">Efficiency</span>
            <span className="text-sm font-semibold text-dark-primary">{performanceData.overallMetrics.studyEfficiency}%</span>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-dark-strong rounded-2xl p-6 border border-dark neon-glow-purple"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-r from-neon-cyan to-neon-blue p-2 rounded-xl">
            <ChartBarIcon className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-lg font-semibold text-dark-primary text-glow-cyan">Academic Performance</h2>
        </div>
        {performanceData.overallMetrics.trend === 'up' ? (
          <div className="flex items-center space-x-1 text-neon-green">
            <ArrowTrendingUpIcon className="h-5 w-5" />
            <span className="text-sm font-medium">Improving</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1 text-neon-pink">
            <ArrowTrendingDownIcon className="h-5 w-5" />
            <span className="text-sm font-medium">Needs Attention</span>
          </div>
        )}
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-blue-500/20 to-cyan-500/20 neon-glow-subtle">
          <div className="flex items-center space-x-2 mb-2">
            <AcademicCapIcon className="h-5 w-5 text-neon-cyan" />
            <span className="text-sm font-medium text-neon-cyan">Overall GPA</span>
          </div>
          <div className="text-2xl font-bold text-neon-cyan text-glow">
            {performanceData.overallMetrics.gpa}
          </div>
          <div className="text-xs text-dark-secondary">out of 4.0</div>
        </div>

        <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-green-500/20 to-emerald-500/20 neon-glow-subtle">
          <div className="flex items-center space-x-2 mb-2">
            <ClockIcon className="h-5 w-5 text-neon-green" />
            <span className="text-sm font-medium text-neon-green">Study Efficiency</span>
          </div>
          <div className="text-2xl font-bold text-neon-green text-glow">
            {performanceData.overallMetrics.studyEfficiency}%
          </div>
          <div className="text-xs text-dark-secondary">productivity score</div>
        </div>

        <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-purple-500/20 to-pink-500/20 neon-glow-subtle">
          <div className="flex items-center space-x-2 mb-2">
            <CheckCircleIcon className="h-5 w-5 text-neon-purple" />
            <span className="text-sm font-medium text-neon-purple">Completion Rate</span>
          </div>
          <div className="text-2xl font-bold text-neon-purple text-glow">
            {performanceData.overallMetrics.completionRate}%
          </div>
          <div className="text-xs text-dark-secondary">assignments completed</div>
        </div>
      </div>

      {/* Recent Assignments */}
      <div className="mb-6">
        <h3 className="text-sm font-medium text-dark-primary mb-3 text-glow-cyan">Recent Assignments</h3>
        <div className="space-y-2">
          {performanceData.recentAssignments.map((assignment, index) => (
            <div key={index} className="flex items-center justify-between p-3 glass-dark rounded-xl border border-dark-secondary">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  {assignment.score >= 90 ? (
                    <CheckCircleIcon className="h-5 w-5 text-neon-green" />
                  ) : assignment.score >= 70 ? (
                    <CheckCircleIcon className="h-5 w-5 text-neon-yellow" />
                  ) : (
                    <ExclamationTriangleIcon className="h-5 w-5 text-neon-pink" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-medium text-dark-primary">{assignment.name}</div>
                  <div className="text-xs text-dark-secondary">{assignment.subject}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-dark-primary">
                  {assignment.score}/{assignment.maxScore}
                </div>
                <div className="text-xs text-dark-secondary">
                  {Math.round((assignment.score / assignment.maxScore) * 100)}%
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Progress */}
      <div>
        <h3 className="text-sm font-medium text-dark-primary mb-3 text-glow-cyan">This Week's Progress</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="glass-dark rounded-xl p-3 border border-dark-secondary">
            <div className="text-xs text-dark-secondary mb-1">Study Hours</div>
            <div className="flex items-center space-x-2">
              <div className="text-lg font-bold text-neon-cyan text-glow">
                {performanceData.weeklyProgress.hoursStudied}
              </div>
              <div className="text-xs text-dark-secondary">
                / {performanceData.weeklyProgress.hoursPlanned}
              </div>
            </div>
            <div className="w-full bg-dark-surface rounded-full h-2 mt-2">
              <div 
                className="bg-gradient-to-r from-neon-blue to-neon-cyan h-2 rounded-full neon-glow-cyan" 
                style={{ 
                  width: `${(performanceData.weeklyProgress.hoursStudied / performanceData.weeklyProgress.hoursPlanned) * 100}%` 
                }}
              ></div>
            </div>
          </div>

          <div className="glass-dark rounded-xl p-3 border border-dark-secondary">
            <div className="text-xs text-dark-secondary mb-1">Tasks Completed</div>
            <div className="flex items-center space-x-2">
              <div className="text-lg font-bold text-neon-green text-glow">
                {performanceData.weeklyProgress.tasksCompleted}
              </div>
              <div className="text-xs text-dark-secondary">
                / {performanceData.weeklyProgress.tasksTotal}
              </div>
            </div>
            <div className="w-full bg-dark-surface rounded-full h-2 mt-2">
              <div 
                className="bg-gradient-to-r from-green-500 to-emerald-500 h-2 rounded-full neon-glow-green" 
                style={{ 
                  width: `${(performanceData.weeklyProgress.tasksCompleted / performanceData.weeklyProgress.tasksTotal) * 100}%` 
                }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default PerformanceWidget;
