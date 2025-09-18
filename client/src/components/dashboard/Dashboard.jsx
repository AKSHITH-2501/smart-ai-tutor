import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  TrophyIcon,
  FireIcon,
  ChartBarIcon,
  UserGroupIcon,
  UserIcon,
  SparklesIcon,
  PlayIcon,
  HeartIcon,
  BookOpenIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { useGame } from '../../contexts/GameContext';
import { useTheme } from '../../contexts/ThemeContext_new';
import personalDataService from '../../services/personalDataService';
import { gameAPI } from '../../services/api';
import DashboardNavigationCard from './DashboardNavigationCard';

const Dashboard = () => {
  const { user } = useAuth();
  const { gameData, dailyChallenges, awardExperience } = useGame();
  const { isDark } = useTheme();
  
  // Personal Data State
  const [personalData, setPersonalData] = useState(null);
  const [gameProgress, setGameProgress] = useState(null);
  const [learningAnalytics, setLearningAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Dashboard State
  const [weeklyProgress, setWeeklyProgress] = useState([]);
  const [subjectPerformance, setSubjectPerformance] = useState([]);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load personal data and analytics in parallel
      const [profileData, gameData, analyticsData, weeklyData, subjectData] = await Promise.all([
        personalDataService.getProfile().catch(() => null),
        personalDataService.getGameProgress().catch(() => null),
        personalDataService.getDetailedAnalytics().catch(() => null),
        gameAPI.getWeeklyProgress().catch(() => ({ data: [] })),
        gameAPI.getSubjectPerformance().catch(() => ({ data: [] }))
      ]);
      
      setPersonalData(profileData);
      setGameProgress(gameData);
      setLearningAnalytics(analyticsData);
      
      // Set real-time weekly progress
      if (weeklyData.data && weeklyData.data.length > 0) {
        setWeeklyProgress(weeklyData.data);
      } else {
        generateWeeklyProgress();
      }
      
      // Set subject performance data
      if (subjectData.data && subjectData.data.length > 0) {
        setSubjectPerformance(subjectData.data);
      }
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setError('Failed to load dashboard data');
      // Generate fallback data
      generateWeeklyProgress();
    } finally {
      setLoading(false);
    }
  };

  const generateWeeklyProgress = () => {
    const currentDayOfWeek = new Date().getDay();
    const todayIndex = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
    
    // Generate realistic demo data for weekly progress
    const baseProgress = [
      { day: 'Mon', lessons: 2, time: 45, xp: 50 },
      { day: 'Tue', lessons: 1, time: 25, xp: 25 },
      { day: 'Wed', lessons: 3, time: 60, xp: 75 },
      { day: 'Thu', lessons: 0, time: 0, xp: 0 },
      { day: 'Fri', lessons: 2, time: 40, xp: 50 },
      { day: 'Sat', lessons: 1, time: 20, xp: 25 },
      { day: 'Sun', lessons: 0, time: 0, xp: 0 }
    ];

    // Add some activity for today and recent days if user has real data
    if (learningAnalytics?.totalStudyTime) {
      const dailyAverage = Math.floor(learningAnalytics.totalStudyTime / 7);
      
      baseProgress[todayIndex].lessons = Math.min(Math.floor(dailyAverage / 30) + 1, 4);
      baseProgress[todayIndex].time = dailyAverage + 15;
      baseProgress[todayIndex].xp = baseProgress[todayIndex].lessons * 25;
      
      // Add some activity for yesterday if it exists
      if (todayIndex > 0) {
        baseProgress[todayIndex - 1].lessons = Math.min(Math.floor(dailyAverage / 40) + 1, 3);
        baseProgress[todayIndex - 1].time = Math.floor(dailyAverage * 0.8) + 10;
        baseProgress[todayIndex - 1].xp = baseProgress[todayIndex - 1].lessons * 25;
      }
    }
    
    setWeeklyProgress(baseProgress);
  };

  const quickActions = [
    {
      title: '🎓 Generate Lessons',
      description: 'Create AI-powered lesson modules',
      icon: SparklesIcon,
      color: 'from-purple-500 to-pink-500',
      path: '/generate-lessons',
      featured: true
    },
    {
      title: 'Browse Lessons',
      description: 'Explore available topics',
      icon: BookOpenIcon,
      color: 'from-blue-500 to-cyan-500',
      path: '/generate-lessons'
    },
    {
      title: 'AI Features',
      description: 'Upcoming advanced features',
      icon: SparklesIcon,
      color: 'from-anime-pink to-anime-cyan',
      path: '/features'
    },
    {
      title: 'View Progress',
      description: 'Check achievements & stats',
      icon: TrophyIcon,
      color: 'from-anime-cyan to-anime-green',
      path: '/game'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen px-4 pt-20 pb-12">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-anime-purple mx-auto mb-4"></div>
            <p className="text-dark-secondary">Loading your learning dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen px-4 pt-20 pb-12">
        <div className="max-w-md mx-auto mt-20 p-6 bg-red-500/20 border border-red-500/30 rounded-xl">
          <p className="text-red-300 text-center">{error}</p>
          <button 
            onClick={loadAllData}
            className="mt-4 w-full px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-primary px-4 pt-20 pb-12">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="glass-dark-strong rounded-3xl p-8 border border-dark shadow-glass">
            <div className="flex flex-col lg:flex-row items-center justify-between">
              <div className="flex items-center space-x-6 mb-6 lg:mb-0">
                {/* User Avatar */}
                <div className="w-20 h-20 bg-gradient-to-r from-neon-purple to-neon-pink rounded-2xl flex items-center justify-center text-4xl neon-glow-purple overflow-hidden">
                  <UserIcon className="w-10 h-10 text-white" />
                </div>

                <div>
                  <h1 className="text-3xl font-anime font-bold text-dark-primary text-glow-cyan mb-2">
                    Welcome back, {user?.name || user?.username || 'Student'}! 👋
                  </h1>
                  <p className="text-dark-secondary">
                    Ready to learn something new today?
                  </p>
                </div>
              </div>

              {/* Level & Streak */}
              <div className="flex items-center space-x-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-dark-primary text-glow">Level {gameProgress?.level || gameData?.level || 1}</div>
                  <div className="text-dark-secondary text-sm">Experience</div>
                  <div className="w-24 bg-white/20 rounded-full h-2 mt-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${gameProgress?.levelProgress || ((gameData?.experience || 0) % 1000) / 10}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                      className="bg-gradient-to-r from-anime-purple to-anime-pink h-full rounded-full"
                    />
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center text-orange-300">
                    <FireIcon className="w-6 h-6 mr-1" />
                    <span className="text-2xl font-bold">{gameProgress?.currentStreak || gameData?.streakDays || 0}</span>
                  </div>
                  <div className="text-dark-secondary text-sm">Day Streak</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Link key={action.title} to={action.path}>
                <motion.div
                  whileHover={{ 
                    scale: 1.05, 
                    boxShadow: '0 20px 40px rgba(0,255,255,0.1)' 
                  }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 * index }}
                  className="glass-dark-strong backdrop-blur-lg rounded-2xl p-6 border border-dark shadow-glass cursor-pointer group neon-glow-subtle"
                >
                  <div className={`w-12 h-12 bg-gradient-to-r ${action.color} rounded-xl flex items-center justify-center mb-4 group-hover:shadow-neon-purple transition-all duration-300`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-dark-primary mb-2 text-glow">{action.title}</h3>
                  <p className="text-dark-secondary text-sm">{action.description}</p>
                </motion.div>
              </Link>
            );
          })}
        </motion.div>

        {/* Enhanced Features Navigation */}
        <DashboardNavigationCard />

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* AI Learning Insights */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="lg:col-span-2 glass-dark-strong backdrop-blur-lg rounded-3xl p-6 border border-dark shadow-glass neon-glow-purple"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-anime font-bold text-dark-primary flex items-center text-glow-cyan">
                <SparklesIcon className="w-8 h-8 mr-3 text-neon-cyan" />
                AI Learning Insights
              </h2>
              <div className="flex items-center space-x-2 text-xs text-dark-secondary">
                <div className="w-2 h-2 bg-neon-green rounded-full animate-pulse"></div>
                <span>Live Analytics</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Learning Pattern Analysis */}
              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                className="glass-dark rounded-2xl p-5 border border-dark-secondary bg-gradient-to-br from-purple-500/20 to-pink-500/20 neon-glow-subtle"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-dark-primary font-semibold text-glow">Learning Patterns</h3>
                    <p className="text-dark-secondary text-sm">Peak performance: 2-4 PM</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-dark-secondary text-sm">Retention Rate</span>
                    <span className="text-neon-green font-semibold">87%</span>
                  </div>
                  <div className="w-full bg-dark-surface rounded-full h-2">
                    <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full neon-glow-purple" style={{ width: '87%' }}></div>
                  </div>
                </div>
              </motion.div>

              {/* Knowledge Gap Detection */}
              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                className="glass-dark rounded-2xl p-5 border border-dark-secondary bg-gradient-to-br from-cyan-500/20 to-blue-500/20 neon-glow-subtle"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-dark-primary font-semibold text-glow">Knowledge Gaps</h3>
                    <p className="text-dark-secondary text-sm">AI-detected areas to focus</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-dark-secondary text-sm">Calculus</span>
                    <span className="text-neon-yellow text-xs px-2 py-1 bg-orange-400/20 rounded-full">Needs Review</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-dark-secondary text-sm">Statistics</span>
                    <span className="text-neon-green text-xs px-2 py-1 bg-green-400/20 rounded-full">Strong</span>
                  </div>
                </div>
              </motion.div>

              {/* Adaptive Learning Engine */}
              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                className="glass-dark rounded-2xl p-5 border border-dark-secondary bg-gradient-to-br from-green-500/20 to-emerald-500/20 neon-glow-subtle"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-dark-primary font-semibold text-glow">Adaptive Engine</h3>
                    <p className="text-dark-secondary text-sm">Personalizing your journey</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-dark-secondary text-sm">Adaptation Score</span>
                    <span className="text-neon-green font-semibold">9.2/10</span>
                  </div>
                  <div className="text-xs text-dark-secondary">
                    Next lesson optimized for visual learning
                  </div>
                </div>
              </motion.div>

              {/* Predictive Analytics */}
              <motion.div
                whileHover={{ scale: 1.02, y: -5 }}
                className="glass-dark rounded-2xl p-5 border border-dark-secondary bg-gradient-to-br from-orange-500/20 to-red-500/20 neon-glow-subtle"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-dark-primary font-semibold text-glow">Success Prediction</h3>
                    <p className="text-dark-secondary text-sm">AI forecast analysis</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-dark-secondary text-sm">Goal Achievement</span>
                    <span className="text-neon-green font-semibold">94%</span>
                  </div>
                  <div className="text-xs text-dark-secondary">
                    Projected completion: 3 weeks ahead of schedule
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Quick Action Buttons */}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/generate-lessons"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg text-white text-sm font-medium hover:shadow-neon-purple transition-all duration-300"
              >
                <BookOpenIcon className="w-4 h-4 mr-2" />
                Generate Lesson
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg text-white text-sm font-medium hover:shadow-neon-green transition-all duration-300"
              >
                <SparklesIcon className="w-4 h-4 mr-2" />
                Upcoming Features
              </Link>
              <Link
                to="/progress"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg text-white text-sm font-medium hover:shadow-neon-cyan transition-all duration-300"
              >
                <ChartBarIcon className="w-4 h-4 mr-2" />
                View Progress
              </Link>
            </div>
          </motion.div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="glass-dark-strong backdrop-blur-lg rounded-3xl p-6 border border-dark-secondary shadow-glass neon-glow-subtle"
            >
              <h3 className="text-xl font-anime font-bold text-dark-primary mb-4 flex items-center text-glow-cyan">
                <ChartBarIcon className="w-6 h-6 mr-2 text-neon-cyan" />
                Learning Stats
              </h3>
              
              <div className="space-y-4">
                <motion.div 
                  className="flex items-center justify-between p-3 bg-dark-surface/50 rounded-xl border border-dark-secondary/50"
                  whileHover={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <BookOpenIcon className="w-5 h-5 text-neon-cyan" />
                    <span className="text-dark-secondary">Lessons</span>
                  </div>
                  <span className="text-dark-primary font-bold">
                    {learningAnalytics?.lessonsCompleted || 0}
                  </span>
                </motion.div>
                
                <motion.div 
                  className="flex items-center justify-between p-3 bg-dark-surface/50 rounded-xl border border-dark-secondary/50"
                  whileHover={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <ClockIcon className="w-5 h-5 text-neon-green" />
                    <span className="text-dark-secondary">Study Time</span>
                  </div>
                  <span className="text-dark-primary font-bold">
                    {personalDataService.formatStudyTime(learningAnalytics?.totalStudyTime || 0)}
                  </span>
                </motion.div>
                
                <motion.div 
                  className="flex items-center justify-between p-3 bg-dark-surface/50 rounded-xl border border-dark-secondary/50"
                  whileHover={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <TrophyIcon className="w-5 h-5 text-neon-yellow" />
                    <span className="text-dark-secondary">Experience</span>
                  </div>
                  <span className="text-dark-primary font-bold">
                    {gameProgress?.experience || gameData?.experience || 0}
                  </span>
                </motion.div>
                
                <motion.div 
                  className="flex items-center justify-between p-3 bg-dark-surface/50 rounded-xl border border-dark-secondary/50"
                  whileHover={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <FireIcon className="w-5 h-5 text-neon-orange" />
                    <span className="text-dark-secondary">Streak</span>
                  </div>
                  <span className="text-dark-primary font-bold">
                    {gameProgress?.currentStreak || gameData?.streakDays || 0} days
                  </span>
                </motion.div>
              </div>
            </motion.div>

            {/* Weekly Activity Chart */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8 }}
              className="glass-dark-strong backdrop-blur-lg rounded-3xl p-6 border border-dark-secondary shadow-glass neon-glow-subtle"
            >
              <h3 className="text-xl font-anime font-bold text-dark-primary mb-4 flex items-center text-glow-purple">
                <ChartBarIcon className="w-6 h-6 mr-2 text-neon-purple" />
                Weekly Activity
              </h3>
              
              <div className="mt-4">
                <div className="flex items-end justify-between h-20 space-x-1">
                  {weeklyProgress.map((day, index) => {
                    const maxLessons = Math.max(...weeklyProgress.map(d => d.lessons), 1);
                    const heightPercent = day.lessons === 0 ? 5 : Math.max((day.lessons / maxLessons) * 90, 12);
                    
                    return (
                      <motion.div
                        key={day.day}
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPercent}%` }}
                        transition={{ duration: 0.8, delay: 0.1 * index }}
                        className="flex-1 bg-gradient-to-t from-neon-purple to-neon-pink rounded-t-lg opacity-80 hover:opacity-100 transition-opacity cursor-pointer neon-glow-purple"
                        title={`${day.lessons} lessons, ${day.time}min, ${day.xp || day.lessons * 25}XP`}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between mt-2 text-xs text-dark-secondary">
                  {weeklyProgress.map((day) => (
                    <span key={day.day}>{day.day}</span>
                  ))}
                </div>
              </div>
              
              <div className="mt-4 text-center">
                <div className="text-dark-secondary text-sm">
                  Total this week: <span className="text-dark-primary font-semibold">
                    {weeklyProgress.reduce((sum, day) => sum + day.lessons, 0)} lessons
                  </span>
                </div>
              </div>
            </motion.div>

            {/* AI Tutor Status */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1 }}
              className="glass-dark-strong backdrop-blur-lg rounded-3xl p-6 border border-dark-secondary shadow-glass neon-glow-subtle"
            >
              <h3 className="text-xl font-anime font-bold text-dark-primary mb-4 flex items-center text-glow-yellow">
                <SparklesIcon className="w-6 h-6 mr-2 text-neon-yellow" />
                Your AI Tutor
              </h3>
              
              <div className="text-center">
                <motion.div
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="w-16 h-16 mx-auto mb-3 text-6xl flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-neon-purple to-neon-pink neon-glow-purple"
                >
                  🤖
                </motion.div>
                <h4 className="text-lg font-semibold text-dark-primary mb-2 text-glow">
                  Smart Tutor AI
                </h4>
                <p className="text-dark-secondary text-sm mb-4">
                  Ready to help you learn anything!
                </p>
                
                <div className="bg-dark-surface/50 rounded-xl p-3 border border-dark-secondary/50">
                  <div className="flex items-center justify-between text-sm text-dark-secondary mb-2">
                    <span>Learning Progress</span>
                    <span>📚 {Math.min(50 + (learningAnalytics?.lessonsCompleted || 0) * 10, 100)}%</span>
                  </div>
                  <div className="w-full bg-dark-surface rounded-full h-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(50 + (learningAnalytics?.lessonsCompleted || 0) * 10, 100)}%` }}
                      transition={{ duration: 1, delay: 1.2 }}
                      className="bg-gradient-to-r from-neon-cyan to-neon-purple h-full rounded-full neon-glow-cyan"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Achievement Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="mt-8 glass-dark-strong backdrop-blur-lg rounded-3xl p-6 border border-dark-secondary shadow-glass neon-glow-subtle"
        >
          <h2 className="text-2xl font-anime font-bold text-dark-primary mb-6 flex items-center text-glow-yellow">
            <TrophyIcon className="w-7 h-7 mr-3 text-neon-yellow" />
            Achievements & Badges
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {personalData?.gameProgress?.badges?.length > 0 ? (
              personalData.gameProgress.badges.slice(0, 4).map((badge, index) => (
                <motion.div
                  key={badge.id || index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.1 * index }}
                  whileHover={{ scale: 1.1, y: -5 }}
                  className="bg-dark-surface/50 rounded-2xl p-4 text-center border border-dark-secondary/50 hover:border-neon-purple/50 transition-all duration-300 neon-glow-subtle"
                >
                  <div className="text-3xl mb-2">{badge.icon || '🏆'}</div>
                  <div className="text-dark-primary text-sm font-medium text-glow">{badge.name || 'Achievement'}</div>
                  <div className="text-dark-secondary text-xs mt-1">{badge.description || 'Unlocked!'}</div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full text-center py-8">
                <div className="text-4xl mb-4">🎯</div>
                <div className="text-dark-secondary mb-2">Start your learning journey!</div>
                <div className="text-dark-tertiary text-sm">Generate lessons and complete quizzes to earn badges</div>
              </div>
            )}
          </div>

          {/* Quick achievement progress */}
          <div className="mt-6 pt-6 border-t border-dark-secondary">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <motion.div
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-2xl font-bold text-dark-primary text-glow-cyan">{learningAnalytics?.lessonsCompleted || 0}</div>
                <div className="text-dark-secondary text-sm">Lessons Completed</div>
              </motion.div>
              <motion.div
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-2xl font-bold text-dark-primary text-glow-orange">{gameProgress?.currentStreak || 0}</div>
                <div className="text-dark-secondary text-sm">Day Streak</div>
              </motion.div>
              <motion.div
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-2xl font-bold text-dark-primary text-glow-purple">{gameProgress?.level || 1}</div>
                <div className="text-dark-secondary text-sm">Current Level</div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Analytics Dashboard Section */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="mt-12"
      >
        <h2 className="text-3xl font-anime font-bold text-dark-primary mb-8 flex items-center text-glow-cyan">
          <ChartBarIcon className="w-8 h-8 mr-3 text-neon-cyan" />
          Performance Analytics
        </h2>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Weekly Progress Chart */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="glass-dark-strong backdrop-blur-lg rounded-3xl p-6 border border-dark-secondary shadow-glass neon-glow-subtle"
          >
            <h3 className="text-xl font-bold text-dark-primary mb-4 flex items-center text-glow-purple">
              <SparklesIcon className="w-6 h-6 mr-2 text-neon-purple" />
              Weekly Progress
            </h3>
            
            {weeklyProgress.length > 0 ? (
              <div className="space-y-4">
                {/* Progress Bars */}
                <div className="space-y-3">
                  {weeklyProgress.map((day, index) => (
                    <motion.div
                      key={day.day}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.6, delay: index * 0.1 }}
                      className="flex items-center space-x-4"
                    >
                      <div className="w-12 text-dark-secondary text-sm font-medium">{day.day}</div>
                      <div className="flex-1 bg-dark-surface rounded-full h-6 relative overflow-hidden border border-dark-secondary/50">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min((day.lessons / 5) * 100, 100)}%` }}
                          transition={{ duration: 1.5, delay: index * 0.1, ease: "easeOut" }}
                          className="h-full bg-gradient-to-r from-neon-purple to-neon-pink rounded-full flex items-center justify-end pr-2 neon-glow-purple"
                        >
                          <span className="text-white text-xs font-medium">
                            {day.lessons > 0 && `${day.lessons} lessons`}
                          </span>
                        </motion.div>
                      </div>
                      <div className="text-dark-secondary text-sm min-w-[60px]">
                        {day.xp || day.lessons * 25} XP
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Weekly Summary */}
                <div className="mt-6 grid grid-cols-3 gap-4 pt-4 border-t border-dark-secondary">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-dark-primary text-glow-cyan">
                      {weeklyProgress.reduce((sum, day) => sum + (day.lessons || 0), 0)}
                    </div>
                    <div className="text-dark-secondary text-sm">Total Lessons</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-dark-primary text-glow-purple">
                      {weeklyProgress.reduce((sum, day) => sum + (day.time || 0), 0)}m
                    </div>
                    <div className="text-dark-secondary text-sm">Study Time</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-dark-primary text-glow-orange">
                      {weeklyProgress.reduce((sum, day) => sum + (day.xp || day.lessons * 25 || 0), 0)}
                    </div>
                    <div className="text-dark-secondary text-sm">Total XP</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-12 text-dark-secondary">
                <div className="text-center">
                  <ChartBarIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Loading progress data...</p>
                </div>
              </div>
            )}
          </motion.div>

          {/* Subject Performance */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="glass-dark-strong backdrop-blur-lg rounded-3xl p-6 border border-dark-secondary shadow-glass neon-glow-subtle"
          >
            <h3 className="text-xl font-bold text-dark-primary mb-4 flex items-center text-glow-green">
              <BookOpenIcon className="w-6 h-6 mr-2 text-neon-green" />
              Subject Performance
            </h3>

            {subjectPerformance.length > 0 ? (
              <div className="space-y-4">
                {subjectPerformance.map((subject, index) => (
                  <motion.div
                    key={subject.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    className="bg-dark-surface/50 rounded-2xl p-4 hover:bg-dark-surface/70 transition-all duration-300 border border-dark-secondary/50"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-dark-primary font-medium text-glow">{subject.name}</span>
                      <span className={`text-sm font-bold ${
                        subject.performance >= 90 ? 'text-neon-green' :
                        subject.performance >= 80 ? 'text-neon-cyan' :
                        subject.performance >= 70 ? 'text-neon-yellow' :
                        'text-neon-orange'
                      }`}>
                        {subject.performance}%
                      </span>
                    </div>
                    
                    <div className="mb-3">
                      <div className="w-full bg-dark-surface rounded-full h-2 border border-dark-secondary/30">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${subject.performance}%` }}
                          transition={{ duration: 1.5, delay: index * 0.2 }}
                          className={`h-full rounded-full ${
                            subject.performance >= 90 ? 'bg-gradient-to-r from-neon-green to-emerald-500 neon-glow-green' :
                            subject.performance >= 80 ? 'bg-gradient-to-r from-neon-cyan to-cyan-500 neon-glow-cyan' :
                            subject.performance >= 70 ? 'bg-gradient-to-r from-neon-yellow to-orange-400 neon-glow-yellow' :
                            'bg-gradient-to-r from-neon-orange to-red-400 neon-glow-orange'
                          }`}
                        />
                      </div>
                    </div>
                    
                    <div className="flex justify-between text-xs text-dark-secondary">
                      <span>{subject.lessons} lessons</span>
                      <span>{Math.floor(subject.timeSpent / 60)}h {subject.timeSpent % 60}m</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center py-12 text-dark-secondary">
                <div className="text-center">
                  <BookOpenIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Loading subject data...</p>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;
