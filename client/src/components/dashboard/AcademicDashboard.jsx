import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpenIcon,
  CalendarIcon,
  ChartBarIcon,
  BellIcon,
  PlayIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  FireIcon,
  TrophyIcon,
  ArrowTrendingUpIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';

const AcademicDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Simulate API calls to our backend services
      const [performance, schedules, interventions, subjects] = await Promise.all([
        fetch('/api/performance/analytics').then(res => res.json()),
        fetch('/api/schedules/quick-generate').then(res => res.json()),
        fetch('/api/interventions/status').then(res => res.json()),
        fetch('/api/subjects').then(res => res.json())
      ]);

      setDashboardData({
        performance: performance.data || getMockPerformanceData(),
        schedule: schedules.data || getMockScheduleData(),
        interventions: interventions.data || getMockInterventionData(),
        subjects: subjects.data || getMockSubjectsData()
      });
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      // Use mock data on error
      setDashboardData({
        performance: getMockPerformanceData(),
        schedule: getMockScheduleData(),
        interventions: getMockInterventionData(),
        subjects: getMockSubjectsData()
      });
    } finally {
      setLoading(false);
    }
  };

  // Mock data generators for development
  const getMockPerformanceData = () => ({
    overallGPA: 3.7,
    studyStreak: 12,
    weeklyStudyHours: 28,
    completionRate: 85,
    trends: {
      gpa: { current: 3.7, change: +0.2, trend: 'up' },
      studyTime: { current: 28, change: +3, trend: 'up' },
      productivity: { current: 82, change: -2, trend: 'down' }
    },
    recentAchievements: [
      { title: 'Study Streak Champion', description: '12 days in a row!', icon: '🔥' },
      { title: 'Assignment Master', description: '5 assignments completed early', icon: '🎯' },
      { title: 'Time Manager', description: 'Optimal schedule adherence', icon: '⏰' }
    ]
  });

  const getMockScheduleData = () => ({
    todaysSchedule: [
      { time: '09:00', subject: 'Mathematics', type: 'study', duration: 90, status: 'completed' },
      { time: '11:00', subject: 'Physics', type: 'assignment', duration: 60, status: 'in-progress' },
      { time: '14:00', subject: 'Chemistry', type: 'review', duration: 45, status: 'pending' },
      { time: '16:00', subject: 'Break', type: 'break', duration: 30, status: 'pending' },
      { time: '16:30', subject: 'Literature', type: 'study', duration: 75, status: 'pending' }
    ],
    upcomingDeadlines: [
      { subject: 'Physics', assignment: 'Lab Report', dueDate: '2025-09-20', priority: 'high' },
      { subject: 'Mathematics', assignment: 'Problem Set 5', dueDate: '2025-09-22', priority: 'medium' },
      { subject: 'Chemistry', assignment: 'Research Paper', dueDate: '2025-09-25', priority: 'low' }
    ]
  });

  const getMockInterventionData = () => ({
    alerts: {
      hasOverdue: false,
      hasUpcomingCritical: true,
      lowStudyActivity: false,
      noActivityToday: false
    },
    recentInterventions: [
      {
        title: 'Physics Lab Report Due Soon',
        message: 'Complete your lab report in the next 2 days',
        priority: 'high',
        type: 'deadline_alert'
      },
      {
        title: 'Great Study Consistency!',
        message: 'You\'ve maintained excellent study habits this week',
        priority: 'low',
        type: 'motivation'
      }
    ],
    riskLevel: 'low'
  });

  const getMockSubjectsData = () => ([
    {
      _id: '1',
      name: 'Mathematics',
      code: 'MATH301',
      currentGrade: 88,
      studyHours: 12,
      assignments: 8,
      completedAssignments: 7,
      trend: 'up'
    },
    {
      _id: '2',
      name: 'Physics',
      code: 'PHYS201',
      currentGrade: 82,
      studyHours: 10,
      assignments: 6,
      completedAssignments: 5,
      trend: 'stable'
    },
    {
      _id: '3',
      name: 'Chemistry',
      code: 'CHEM101',
      currentGrade: 91,
      studyHours: 8,
      assignments: 4,
      completedAssignments: 4,
      trend: 'up'
    }
  ]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your academic dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <AcademicCapIcon className="h-8 w-8 text-indigo-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Academic Dashboard</h1>
                <p className="text-sm text-gray-500">
                  {new Date().toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <BellIcon className="h-6 w-6 text-gray-400 hover:text-gray-600 cursor-pointer" />
                {dashboardData?.interventions?.alerts?.hasUpcomingCritical && (
                  <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full"></span>
                )}
              </div>
              <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors">
                Start Study Session
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column - Main Dashboard */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Performance Overview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="bg-white rounded-xl shadow-lg p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <ChartBarIcon className="h-5 w-5 mr-2 text-indigo-600" />
                  Performance Overview
                </h2>
                <span className="text-sm text-gray-500">This Week</span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-indigo-600">
                    {dashboardData?.performance?.overallGPA}
                  </div>
                  <div className="text-sm text-gray-500">Overall GPA</div>
                  <div className="flex items-center justify-center mt-1">
                    <ArrowTrendingUpIcon className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-xs text-green-500">+0.2</span>
                  </div>
                </div>

                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-600 flex items-center justify-center">
                    <FireIcon className="h-8 w-8 mr-1" />
                    {dashboardData?.performance?.studyStreak}
                  </div>
                  <div className="text-sm text-gray-500">Study Streak</div>
                  <div className="text-xs text-orange-500">Days</div>
                </div>

                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {dashboardData?.performance?.weeklyStudyHours}h
                  </div>
                  <div className="text-sm text-gray-500">Weekly Hours</div>
                  <div className="flex items-center justify-center mt-1">
                    <ArrowTrendingUpIcon className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-xs text-green-500">+3h</span>
                  </div>
                </div>

                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {dashboardData?.performance?.completionRate}%
                  </div>
                  <div className="text-sm text-gray-500">Completion</div>
                  <div className="text-xs text-green-500">On track</div>
                </div>
              </div>
            </motion.div>

            {/* Today's Schedule */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-white rounded-xl shadow-lg p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <CalendarIcon className="h-5 w-5 mr-2 text-indigo-600" />
                  Today's Schedule
                </h2>
                <button className="text-sm text-indigo-600 hover:text-indigo-800">
                  View Full Schedule
                </button>
              </div>

              <div className="space-y-4">
                {dashboardData?.schedule?.todaysSchedule?.map((item, index) => (
                  <div
                    key={index}
                    className={`flex items-center p-4 rounded-lg border-l-4 ${
                      item.status === 'completed'
                        ? 'bg-green-50 border-green-500'
                        : item.status === 'in-progress'
                        ? 'bg-blue-50 border-blue-500'
                        : 'bg-gray-50 border-gray-300'
                    }`}
                  >
                    <div className="flex-shrink-0 mr-4">
                      {item.status === 'completed' ? (
                        <CheckCircleIcon className="h-6 w-6 text-green-500" />
                      ) : item.status === 'in-progress' ? (
                        <PlayIcon className="h-6 w-6 text-blue-500" />
                      ) : (
                        <ClockIcon className="h-6 w-6 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">{item.subject}</h3>
                          <p className="text-sm text-gray-500 capitalize">{item.type}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-900">{item.time}</div>
                          <div className="text-xs text-gray-500">{item.duration} min</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Subject Performance */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-white rounded-xl shadow-lg p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <BookOpenIcon className="h-5 w-5 mr-2 text-indigo-600" />
                  Subject Performance
                </h2>
                <button className="text-sm text-indigo-600 hover:text-indigo-800">
                  View Details
                </button>
              </div>

              <div className="grid gap-4">
                {dashboardData?.subjects?.map((subject) => (
                  <div key={subject._id} className="flex items-center p-4 bg-gray-50 rounded-lg">
                    <div className="flex-grow">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-gray-900">{subject.name}</h3>
                        <span className="text-sm font-medium text-gray-700">
                          {subject.currentGrade}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>{subject.code}</span>
                        <span>{subject.completedAssignments}/{subject.assignments} assignments</span>
                      </div>
                      <div className="mt-2">
                        <div className="bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              subject.currentGrade >= 90
                                ? 'bg-green-500'
                                : subject.currentGrade >= 80
                                ? 'bg-blue-500'
                                : subject.currentGrade >= 70
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${subject.currentGrade}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    <div className="ml-4 text-right">
                      <div className="text-sm text-gray-500">{subject.studyHours}h</div>
                      <div className={`text-xs ${
                        subject.trend === 'up' ? 'text-green-500' : 
                        subject.trend === 'down' ? 'text-red-500' : 'text-gray-500'
                      }`}>
                        {subject.trend === 'up' ? '↗' : subject.trend === 'down' ? '↘' : '→'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-8">
            
            {/* Alerts & Interventions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-white rounded-xl shadow-lg p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <ExclamationTriangleIcon className="h-5 w-5 mr-2 text-yellow-600" />
                Academic Alerts
              </h2>

              <div className="space-y-4">
                {dashboardData?.interventions?.recentInterventions?.map((intervention, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border-l-4 ${
                      intervention.priority === 'high'
                        ? 'bg-red-50 border-red-500'
                        : intervention.priority === 'medium'
                        ? 'bg-yellow-50 border-yellow-500'
                        : 'bg-blue-50 border-blue-500'
                    }`}
                  >
                    <h3 className="font-medium text-gray-900 text-sm">{intervention.title}</h3>
                    <p className="text-xs text-gray-600 mt-1">{intervention.message}</p>
                    <div className="mt-2">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        intervention.priority === 'high'
                          ? 'bg-red-100 text-red-800'
                          : intervention.priority === 'medium'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {intervention.type.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Upcoming Deadlines */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="bg-white rounded-xl shadow-lg p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <ClockIcon className="h-5 w-5 mr-2 text-indigo-600" />
                Upcoming Deadlines
              </h2>

              <div className="space-y-3">
                {dashboardData?.schedule?.upcomingDeadlines?.map((deadline, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="font-medium text-gray-900 text-sm">{deadline.assignment}</h3>
                      <p className="text-xs text-gray-600">{deadline.subject}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-500">
                        {new Date(deadline.dueDate).toLocaleDateString()}
                      </div>
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                        deadline.priority === 'high'
                          ? 'bg-red-100 text-red-800'
                          : deadline.priority === 'medium'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {deadline.priority}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Recent Achievements */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="bg-white rounded-xl shadow-lg p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <TrophyIcon className="h-5 w-5 mr-2 text-yellow-600" />
                Recent Achievements
              </h2>

              <div className="space-y-3">
                {dashboardData?.performance?.recentAchievements?.map((achievement, index) => (
                  <div key={index} className="flex items-center p-3 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg">
                    <div className="text-2xl mr-3">{achievement.icon}</div>
                    <div>
                      <h3 className="font-medium text-gray-900 text-sm">{achievement.title}</h3>
                      <p className="text-xs text-gray-600">{achievement.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AcademicDashboard;
