import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  AcademicCapIcon,
  TrophyIcon,
  FireIcon,
  ChartBarIcon,
  UserGroupIcon,
  SparklesIcon,
  PlayIcon,
  HeartIcon,
  BookOpenIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { useGame } from '../../contexts/GameContext';
import personalDataService from '../../services/personalDataService';

const Dashboard = () => {
  const { user } = useAuth();
  const { gameData, dailyChallenges, awardExperience } = useGame();
  
  // Personal Data State
  const [personalData, setPersonalData] = useState(null);
  const [gameProgress, setGameProgress] = useState(null);
  const [learningAnalytics, setLearningAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Dashboard State
  const [recentLessons, setRecentLessons] = useState([]);
  const [weeklyProgress, setWeeklyProgress] = useState([]);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load personal data in parallel
      const [profileData, gameData, analyticsData] = await Promise.all([
        personalDataService.getProfile().catch(() => null),
        personalDataService.getGameProgress().catch(() => null),
        personalDataService.getDetailedAnalytics().catch(() => null)
      ]);
      
      setPersonalData(profileData);
      setGameProgress(gameData);
      setLearningAnalytics(analyticsData);
      
      // Load recent lessons
      await loadRecentLessons();
      
      // Generate weekly progress
      generateWeeklyProgress();
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const loadRecentLessons = async () => {
    try {
      const response = await fetch('/api/lessons/recent', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setRecentLessons(data.lessons || []);
      } else {
        setRecentLessons([
          { id: 'temp_1', title: 'Getting Started', progress: 0, subject: 'Tutorial' }
        ]);
      }
    } catch (error) {
      setRecentLessons([
        { id: 'temp_1', title: 'Getting Started', progress: 0, subject: 'Tutorial' }
      ]);
    }
  };

  const generateWeeklyProgress = () => {
    const currentDayOfWeek = new Date().getDay();
    const baseProgress = [
      { day: 'Mon', lessons: 0, time: 0 },
      { day: 'Tue', lessons: 0, time: 0 },
      { day: 'Wed', lessons: 0, time: 0 },
      { day: 'Thu', lessons: 0, time: 0 },
      { day: 'Fri', lessons: 0, time: 0 },
      { day: 'Sat', lessons: 0, time: 0 },
      { day: 'Sun', lessons: 0, time: 0 }
    ];

    // Add activity based on analytics if available
    if (learningAnalytics?.totalStudyTime) {
      const todayIndex = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
      const dailyAverage = Math.floor(learningAnalytics.totalStudyTime / 7);
      
      baseProgress[todayIndex].lessons = Math.min(Math.floor(dailyAverage / 30), 4);
      baseProgress[todayIndex].time = dailyAverage;
      
      if (todayIndex > 0) {
        baseProgress[todayIndex - 1].lessons = Math.min(Math.floor(dailyAverage / 40), 3);
        baseProgress[todayIndex - 1].time = Math.floor(dailyAverage * 0.8);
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
      path: '/lessons'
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
            <p className="text-white/60">Loading your learning dashboard...</p>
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
    <div className="min-h-screen px-4 pt-20 pb-12">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="bg-glass-white backdrop-blur-lg rounded-3xl p-8 border border-white/20 shadow-glass">
            <div className="flex flex-col lg:flex-row items-center justify-between">
              <div className="flex items-center space-x-6 mb-6 lg:mb-0">
                {/* AI Tutor Avatar */}
                <motion.div
                  animate={{ y: [-5, 5, -5] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="w-20 h-20 bg-gradient-to-r from-anime-purple to-anime-pink rounded-2xl flex items-center justify-center text-4xl shadow-anime"
                >
                  🤖
                </motion.div>

                <div>
                  <h1 className="text-3xl font-anime font-bold text-white mb-2">
                    Welcome back, {user?.username}! 👋
                  </h1>
                  <p className="text-white/80">
                    Smart Tutor AI is ready to help you learn!
                  </p>
                </div>
              </div>

              {/* Level & Streak */}
              <div className="flex items-center space-x-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">Level {gameProgress?.level || gameData?.level || 1}</div>
                  <div className="text-white/60 text-sm">Experience</div>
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
                  <div className="text-white/60 text-sm">Day Streak</div>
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
                    boxShadow: '0 20px 40px rgba(0,0,0,0.1)' 
                  }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 * index }}
                  className="bg-glass-white backdrop-blur-lg rounded-2xl p-6 border border-white/20 shadow-glass cursor-pointer group"
                >
                  <div className={`w-12 h-12 bg-gradient-to-r ${action.color} rounded-xl flex items-center justify-center mb-4 group-hover:shadow-neon-purple transition-all duration-300`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{action.title}</h3>
                  <p className="text-white/60 text-sm">{action.description}</p>
                </motion.div>
              </Link>
            );
          })}
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Recent Lessons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="lg:col-span-2 bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-anime font-bold text-white">Recent Lessons</h2>
              <Link to="/lessons" className="text-anime-cyan hover:text-anime-pink transition-colors">
                View All
              </Link>
            </div>

            <div className="space-y-4">
              {recentLessons && recentLessons.length > 0 ? (
                recentLessons.map((lesson, index) => (
                  <motion.div
                    key={lesson.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 * index }}
                    whileHover={{ x: 5 }}
                    className="bg-white/5 rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-all duration-300 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-anime-purple to-anime-pink rounded-xl flex items-center justify-center">
                          <AcademicCapIcon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="text-white font-semibold">{lesson.title}</h3>
                          <p className="text-white/60 text-sm">{lesson.subject || 'Lesson'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-white font-semibold">{lesson.progress || 0}%</div>
                        <div className="w-16 bg-white/20 rounded-full h-2 mt-1">
                          <div
                            className="bg-gradient-to-r from-anime-cyan to-anime-green h-full rounded-full"
                            style={{ width: `${lesson.progress || 0}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-12"
                >
                  <div className="text-6xl mb-4">🚀</div>
                  <h3 className="text-white font-semibold mb-2">Ready to start learning?</h3>
                  <p className="text-white/60 mb-6">Generate your first AI-powered lesson to get started!</p>
                  <Link
                    to="/generate-lessons"
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:shadow-neon-purple transition-all duration-300"
                  >
                    <SparklesIcon className="w-5 h-5 mr-2" />
                    Generate First Lesson
                  </Link>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
            >
              <h3 className="text-xl font-anime font-bold text-white mb-4 flex items-center">
                <ChartBarIcon className="w-6 h-6 mr-2 text-anime-cyan" />
                Learning Stats
              </h3>
              
              <div className="space-y-4">
                <motion.div 
                  className="flex items-center justify-between p-3 bg-white/5 rounded-xl"
                  whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <BookOpenIcon className="w-5 h-5 text-blue-400" />
                    <span className="text-white/80">Lessons</span>
                  </div>
                  <span className="text-white font-bold">
                    {learningAnalytics?.lessonsCompleted || recentLessons.length || 0}
                  </span>
                </motion.div>
                
                <motion.div 
                  className="flex items-center justify-between p-3 bg-white/5 rounded-xl"
                  whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <ClockIcon className="w-5 h-5 text-green-400" />
                    <span className="text-white/80">Study Time</span>
                  </div>
                  <span className="text-white font-bold">
                    {personalDataService.formatStudyTime(learningAnalytics?.totalStudyTime || 0)}
                  </span>
                </motion.div>
                
                <motion.div 
                  className="flex items-center justify-between p-3 bg-white/5 rounded-xl"
                  whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <TrophyIcon className="w-5 h-5 text-yellow-400" />
                    <span className="text-white/80">Experience</span>
                  </div>
                  <span className="text-white font-bold">
                    {gameProgress?.experience || gameData?.experience || 0}
                  </span>
                </motion.div>
                
                <motion.div 
                  className="flex items-center justify-between p-3 bg-white/5 rounded-xl"
                  whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                >
                  <div className="flex items-center space-x-3">
                    <FireIcon className="w-5 h-5 text-orange-400" />
                    <span className="text-white/80">Streak</span>
                  </div>
                  <span className="text-white font-bold">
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
              className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
            >
              <h3 className="text-xl font-anime font-bold text-white mb-4 flex items-center">
                <ChartBarIcon className="w-6 h-6 mr-2 text-anime-purple" />
                Weekly Activity
              </h3>
              
              <div className="mt-4">
                <div className="flex items-end justify-between h-20 space-x-1">
                  {weeklyProgress.map((day, index) => (
                    <motion.div
                      key={day.day}
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max((day.lessons / 4) * 100, 8)}%` }}
                      transition={{ duration: 0.8, delay: 0.1 * index }}
                      className="flex-1 bg-gradient-to-t from-anime-purple to-anime-pink rounded-t-lg min-h-2 opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                      title={`${day.lessons} lessons, ${day.time}min`}
                    />
                  ))}
                </div>
                <div className="flex justify-between mt-2 text-xs text-white/60">
                  {weeklyProgress.map((day) => (
                    <span key={day.day}>{day.day}</span>
                  ))}
                </div>
              </div>
              
              <div className="mt-4 text-center">
                <div className="text-white/60 text-sm">
                  Total this week: <span className="text-white font-semibold">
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
              className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
            >
              <h3 className="text-xl font-anime font-bold text-white mb-4 flex items-center">
                <SparklesIcon className="w-6 h-6 mr-2 text-yellow-300" />
                Your AI Tutor
              </h3>
              
              <div className="text-center">
                <motion.div
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="text-6xl mb-3"
                >
                  🤖
                </motion.div>
                <h4 className="text-lg font-semibold text-white mb-2">
                  Smart Tutor AI
                </h4>
                <p className="text-white/60 text-sm mb-4">
                  Ready to help you learn anything!
                </p>
                
                <div className="bg-white/10 rounded-xl p-3">
                  <div className="flex items-center justify-between text-sm text-white/80 mb-2">
                    <span>Learning Progress</span>
                    <span>📚 {Math.min(50 + (learningAnalytics?.lessonsCompleted || 0) * 10, 100)}%</span>
                  </div>
                  <div className="w-full bg-white/20 rounded-full h-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(50 + (learningAnalytics?.lessonsCompleted || 0) * 10, 100)}%` }}
                      transition={{ duration: 1, delay: 1.2 }}
                      className="bg-gradient-to-r from-blue-400 to-purple-400 h-full rounded-full"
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
          className="mt-8 bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
        >
          <h2 className="text-2xl font-anime font-bold text-white mb-6 flex items-center">
            <TrophyIcon className="w-7 h-7 mr-3 text-yellow-300" />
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
                  className="bg-white/5 rounded-2xl p-4 text-center border border-white/10 hover:border-white/20 transition-all duration-300"
                >
                  <div className="text-3xl mb-2">{badge.icon || '🏆'}</div>
                  <div className="text-white text-sm font-medium">{badge.name || 'Achievement'}</div>
                  <div className="text-white/60 text-xs mt-1">{badge.description || 'Unlocked!'}</div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full text-center py-8">
                <div className="text-4xl mb-4">🎯</div>
                <div className="text-white/60 mb-2">Start your learning journey!</div>
                <div className="text-white/40 text-sm">Generate lessons and complete quizzes to earn badges</div>
              </div>
            )}
          </div>

          {/* Quick achievement progress */}
          <div className="mt-6 pt-6 border-t border-white/10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <motion.div
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-2xl font-bold text-white">{learningAnalytics?.lessonsCompleted || 0}</div>
                <div className="text-white/60 text-sm">Lessons Completed</div>
              </motion.div>
              <motion.div
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-2xl font-bold text-white">{gameProgress?.currentStreak || 0}</div>
                <div className="text-white/60 text-sm">Day Streak</div>
              </motion.div>
              <motion.div
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-2xl font-bold text-white">{gameProgress?.level || 1}</div>
                <div className="text-white/60 text-sm">Current Level</div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
