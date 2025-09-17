import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrophyIcon,
  StarIcon,
  FireIcon,
  GiftIcon,
  ChartBarIcon,
  SparklesIcon,
  HeartIcon,
  UserIcon,
  BoltIcon
} from '@heroicons/react/24/outline';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement
} from 'chart.js';
import { useGame } from '../../contexts/GameContext';
import { useAuth } from '../../contexts/AuthContext';
import { gameAPI } from '../../services/api';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement
);

const GameDashboard = () => {
  const { gameData, dailyChallenges, leaderboard, awardExperience, completeChallenge } = useGame();
  const { user } = useAuth();
  const [selectedTab, setSelectedTab] = useState('overview');
  const [weeklyData, setWeeklyData] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [userRewards, setUserRewards] = useState([]);
  const [loading, setLoading] = useState(true);

  // Calculate level progress
  const calculateLevelProgress = (level, experience) => {
    const baseXP = 100;
    
    // Calculate what level the user should actually be at based on experience
    let actualLevel = 1;
    let totalXPRequired = 0;
    
    while (totalXPRequired <= experience) {
      const xpForThisLevel = baseXP * Math.pow(1.5, actualLevel - 1);
      if (totalXPRequired + xpForThisLevel > experience) break;
      totalXPRequired += xpForThisLevel;
      actualLevel++;
    }
    
    // Calculate progress within current level
    const xpForCurrentLevel = baseXP * Math.pow(1.5, actualLevel - 1);
    const xpInCurrentLevel = experience - totalXPRequired;
    const xpNeededForNext = xpForCurrentLevel;
    
    return {
      current: Math.max(0, Math.floor(xpInCurrentLevel)),
      needed: Math.floor(xpNeededForNext),
      percentage: Math.min(100, Math.max(0, (xpInCurrentLevel / xpNeededForNext) * 100)),
      actualLevel: actualLevel
    };
  };

  const levelProgress = calculateLevelProgress(gameData?.level || 1, gameData?.experience || 0);

  // Safe access to game data with defaults - use actual calculated level
  const currentLevel = levelProgress.actualLevel || 1;
  const currentExperience = gameData?.experience || 0;
  const totalLessons = gameData?.totalLessonsCompleted || 0;
  const streakDays = gameData?.streakDays || 0;
  const coins = gameData?.coins || 0;

  useEffect(() => {
    loadProgressData();
    loadRewards();
  }, []);

  const loadProgressData = async () => {
    try {
      setLoading(true);
      
      // Load real-time weekly progress data from backend
      const weeklyResponse = await gameAPI.getWeeklyProgress();
      if (weeklyResponse.data && weeklyResponse.data.length > 0) {
        setWeeklyData(weeklyResponse.data);
      } else {
        // Fallback data if API fails
        setWeeklyData([
          { day: 'Mon', xp: 150, lessons: 3 },
          { day: 'Tue', xp: 200, lessons: 4 },
          { day: 'Wed', xp: 100, lessons: 2 },
          { day: 'Thu', xp: 300, lessons: 5 },
          { day: 'Fri', xp: 250, lessons: 4 },
          { day: 'Sat', xp: 180, lessons: 3 },
          { day: 'Sun', xp: 120, lessons: 2 }
        ]);
      }
    } catch (error) {
      console.error('Failed to load progress data:', error);
      // Set fallback data
      setWeeklyData([
        { day: 'Mon', xp: 75, lessons: 1, time: 30 },
        { day: 'Tue', xp: 50, lessons: 1, time: 25 },
        { day: 'Wed', xp: 125, lessons: 2, time: 45 },
        { day: 'Thu', xp: 100, lessons: 2, time: 40 },
        { day: 'Fri', xp: 175, lessons: 3, time: 55 },
        { day: 'Sat', xp: 0, lessons: 0, time: 0 },
        { day: 'Sun', xp: 25, lessons: 0, time: 15 }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const loadRewards = async () => {
    try {
      // Load available rewards
      const rewardsResponse = await gameAPI.getRewards();
      setRewards(rewardsResponse.data || []);
      
      // Load user's earned rewards
      const userRewardsResponse = await gameAPI.getUserRewards();
      setUserRewards(userRewardsResponse.data || []);
    } catch (error) {
      console.error('Failed to load rewards:', error);
      // Set fallback data
      setRewards([]);
      setUserRewards([]);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: ChartBarIcon },
    { id: 'achievements', label: 'Achievements', icon: TrophyIcon },
    { id: 'leaderboard', label: 'Leaderboard', icon: UserIcon },
    { id: 'challenges', label: 'Challenges', icon: SparklesIcon }
  ];

  // Chart configurations
  const progressChartData = {
    labels: weeklyData.map(d => d.day),
    datasets: [
      {
        label: 'Experience Points',
        data: weeklyData.map(d => d.xp),
        borderColor: 'rgb(139, 92, 246)',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: 'rgb(236, 72, 153)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6
      }
    ]
  };

  const subjectChartData = {
    labels: ['Programming', 'Mathematics', 'Science', 'Literature', 'Art'],
    datasets: [
      {
        data: [30, 25, 20, 15, 10],
        backgroundColor: [
          'rgba(139, 92, 246, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(6, 182, 212, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(245, 158, 11, 0.8)'
        ],
        borderWidth: 0
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: 'rgba(255, 255, 255, 0.8)',
          font: { family: 'Poppins' }
        }
      }
    },
    scales: {
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
        ticks: { color: 'rgba(255, 255, 255, 0.6)' }
      },
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.1)' },
        ticks: { color: 'rgba(255, 255, 255, 0.6)' }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: 'rgba(255, 255, 255, 0.8)',
          font: { family: 'Poppins' }
        }
      }
    }
  };

  // Demo badges and achievements
  const badges = [
    { id: 1, name: 'First Steps', icon: '👶', description: 'Complete your first lesson', earned: true },
    { id: 2, name: 'Quick Learner', icon: '⚡', description: 'Complete 5 lessons in one day', earned: true },
    { id: 3, name: 'Streak Master', icon: '🔥', description: 'Maintain a 7-day learning streak', earned: streakDays >= 7 },
    { id: 4, name: 'Knowledge Seeker', icon: '📚', description: 'Complete 50 lessons', earned: totalLessons >= 50 },
    { id: 5, name: 'AI Whisperer', icon: '🤖', description: 'Bond with 3 different characters', earned: false },
    { id: 6, name: 'Champion', icon: '👑', description: 'Reach level 10', earned: currentLevel >= 10 }
  ];

  const renderOverview = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Stats Cards */}
      <div className="space-y-6">
        {/* Level Progress */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
        >
          <h3 className="text-xl font-bold text-white mb-4 flex items-center">
            <StarIcon className="w-6 h-6 mr-2 text-yellow-300" />
            Level Progress
          </h3>
          
          {/* Level Display with Emoji */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center space-x-3 mb-3">
              <motion.div
                animate={{ 
                  rotate: [0, 360],
                  scale: [1, 1.1, 1]
                }}
                transition={{ 
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="text-5xl"
              >
                {currentLevel >= 50 ? '👑' : 
                 currentLevel >= 25 ? '🏆' :
                 currentLevel >= 15 ? '🌟' :
                 currentLevel >= 10 ? '⭐' :
                 currentLevel >= 5 ? '🔥' : '🌱'}
              </motion.div>
              <div>
                <div className="text-4xl font-bold text-white">Level {currentLevel}</div>
                <div className="text-white/60 text-sm">
                  {currentLevel >= 50 ? 'Legend' :
                   currentLevel >= 25 ? 'Master' :
                   currentLevel >= 15 ? 'Expert' :
                   currentLevel >= 10 ? 'Advanced' :
                   currentLevel >= 5 ? 'Rising Star' : 'Beginner'}
                </div>
              </div>
            </div>
            
            <div className="text-white/80 text-sm">
              {levelProgress.current} / {levelProgress.needed} XP to next level
            </div>
          </div>

          {/* Real-time Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-white/60 text-sm">Progress</span>
              <span className="text-white/60 text-sm">{Math.round(levelProgress.percentage)}%</span>
            </div>
            <div className="relative w-full bg-white/20 rounded-full h-4 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelProgress.percentage}%` }}
                transition={{ 
                  duration: 1.5, 
                  ease: "easeOut",
                  type: "spring",
                  stiffness: 100
                }}
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-purple-500 via-pink-500 to-yellow-400 rounded-full shadow-lg"
              >
                {/* Animated sparkle effect */}
                <motion.div
                  animate={{
                    x: ['-100%', '100%'],
                    opacity: [0, 1, 0]
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent"
                />
              </motion.div>
              
              {/* Progress indicator */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 1, type: "spring" }}
                className="absolute top-1/2 right-2 transform -translate-y-1/2 w-2 h-2 bg-white rounded-full shadow-lg"
                style={{ left: `${Math.min(levelProgress.percentage, 95)}%` }}
              />
            </div>
          </div>

          {/* Mini Stats */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-white/10 rounded-xl p-3">
              <div className="text-lg">📚</div>
              <div className="text-white font-semibold text-sm">{totalLessons}</div>
              <div className="text-white/60 text-xs">Lessons</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <div className="text-lg">🔥</div>
              <div className="text-white font-semibold text-sm">{streakDays}</div>
              <div className="text-white/60 text-xs">Day Streak</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <div className="text-lg">🎯</div>
              <div className="text-white font-semibold text-sm">{gameData?.challengesCompleted || 0}</div>
              <div className="text-white/60 text-xs">Challenges</div>
            </div>
          </div>
        </motion.div>

        {/* Currency & Stats */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
        >
          <h3 className="text-xl font-bold text-white mb-4 flex items-center">
            <GiftIcon className="w-6 h-6 mr-2 text-yellow-300" />
            Your Rewards
          </h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center bg-white/10 rounded-2xl p-4">
              <div className="text-3xl mb-2">🪙</div>
              <div className="text-2xl font-bold text-white">{coins}</div>
              <div className="text-white/60 text-sm">Coins</div>
            </div>
            <div className="text-center bg-white/10 rounded-2xl p-4">
              <div className="text-3xl mb-2">🏆</div>
              <div className="text-2xl font-bold text-white">{gameData?.badges?.length || 0}</div>
              <div className="text-white/60 text-sm">Badges</div>
            </div>
            <div className="text-center bg-white/10 rounded-2xl p-4">
              <div className="text-3xl mb-2">🔥</div>
              <div className="text-2xl font-bold text-white">{streakDays}</div>
              <div className="text-white/60 text-sm">Day Streak</div>
            </div>
            <div className="text-center bg-white/10 rounded-2xl p-4">
              <div className="text-3xl mb-2">📚</div>
              <div className="text-2xl font-bold text-white">{totalLessons}</div>
              <div className="text-white/60 text-sm">Lessons</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts */}
      <div className="space-y-6">
        {/* Weekly Progress Chart */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
        >
          <h3 className="text-xl font-bold text-white mb-4">Weekly Progress</h3>
          <div className="h-64">
            <Line data={progressChartData} options={chartOptions} />
          </div>
        </motion.div>

        {/* Subject Distribution */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
        >
          <h3 className="text-xl font-bold text-white mb-4">Subject Focus</h3>
          <div className="h-64">
            <Doughnut data={subjectChartData} options={doughnutOptions} />
          </div>
        </motion.div>
      </div>
    </div>
  );

  const renderAchievements = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {loading ? (
        // Loading skeleton
        Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 animate-pulse">
            <div className="text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full mx-auto mb-4"></div>
              <div className="h-4 bg-white/20 rounded mb-2"></div>
              <div className="h-3 bg-white/20 rounded mb-4"></div>
              <div className="h-8 bg-white/20 rounded"></div>
            </div>
          </div>
        ))
      ) : (
        rewards.map((reward, index) => {
          const isEarned = reward.userProgress?.isCompleted;
          const isUnlocked = reward.isUnlocked;
          const progressPercentage = reward.progressPercentage || 0;
          
          return (
            <motion.div
              key={reward._id || reward.id}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 * index }}
              whileHover={{ scale: 1.05, y: -5 }}
              className={`bg-glass-white backdrop-blur-lg rounded-3xl p-6 border transition-all duration-300 ${
                isEarned
                  ? 'border-yellow-400/50 shadow-neon-purple'
                  : isUnlocked
                  ? 'border-purple-400/30 shadow-neon-purple/50'
                  : 'border-white/20 opacity-60'
              }`}
            >
              <div className="text-center">
                {/* Reward Icon */}
                <motion.div
                  animate={isEarned ? { rotate: [0, 10, -10, 0] } : {}}
                  transition={{ duration: 2, repeat: Infinity }}
                  className={`text-6xl mb-4 ${isEarned ? 'grayscale-0' : isUnlocked ? 'grayscale-0 opacity-70' : 'grayscale opacity-40'}`}
                >
                  {reward.icon || '🏆'}
                </motion.div>
                
                {/* Reward Info */}
                <h3 className="text-lg font-bold text-white mb-2">{reward.name}</h3>
                <p className="text-white/60 text-sm mb-4">{reward.description}</p>
                
                {/* Rarity Badge */}
                <div className={`inline-block px-2 py-1 rounded-full text-xs font-medium mb-4 ${
                  reward.rarity === 'legendary' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                  reward.rarity === 'epic' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                  reward.rarity === 'rare' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  reward.rarity === 'uncommon' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                  'bg-gray-500/20 text-gray-300 border border-gray-500/30'
                }`}>
                  {reward.rarity?.toUpperCase() || 'COMMON'}
                </div>
                
                {/* Progress for Progressive Rewards */}
                {reward.isProgressive && reward.userProgress && !isEarned && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-white/60 mb-1">
                      <span>Progress</span>
                      <span>{Math.round(progressPercentage)}%</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercentage}%` }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full"
                      />
                    </div>
                  </div>
                )}
                
                {/* Rewards Display */}
                <div className="flex justify-center space-x-4 mb-4 text-xs">
                  {reward.rewards.experience > 0 && (
                    <div className="flex items-center space-x-1 text-blue-300">
                      <span>⚡</span>
                      <span>+{reward.rewards.experience} XP</span>
                    </div>
                  )}
                  {reward.rewards.coins > 0 && (
                    <div className="flex items-center space-x-1 text-yellow-300">
                      <span>🪙</span>
                      <span>+{reward.rewards.coins}</span>
                    </div>
                  )}
                  {reward.rewards.gems > 0 && (
                    <div className="flex items-center space-x-1 text-purple-300">
                      <span>💎</span>
                      <span>+{reward.rewards.gems}</span>
                    </div>
                  )}
                </div>
                
                {/* Status */}
                {isEarned ? (
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="bg-green-500/20 text-green-300 px-4 py-2 rounded-xl border border-green-500/30 flex items-center justify-center space-x-2"
                  >
                    <span>✅</span>
                    <span>Earned</span>
                    {reward.userProgress?.earnedAt && (
                      <span className="text-xs text-green-300/60">
                        {new Date(reward.userProgress.earnedAt).toLocaleDateString()}
                      </span>
                    )}
                  </motion.div>
                ) : isUnlocked ? (
                  <div className="bg-purple-500/20 text-purple-300 px-4 py-2 rounded-xl border border-purple-500/30">
                    🎯 In Progress
                  </div>
                ) : (
                  <div className="bg-white/10 text-white/60 px-4 py-2 rounded-xl border border-white/20 flex items-center justify-center space-x-2">
                    <span>🔒</span>
                    <span>Level {reward.requirements?.minLevel || 1} Required</span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })
      )}
    </div>
  );

  return (
    <div className="min-h-screen px-4 pt-20 pb-12">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="text-5xl font-anime font-bold text-white mb-4">
            Game Dashboard 🎮
          </h1>
          <p className="text-xl text-white/80">
            Track your progress, earn rewards, and compete with other learners!
          </p>
        </motion.div>

        {/* Navigation Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex justify-center mb-8"
        >
          <div className="bg-glass-white backdrop-blur-lg rounded-2xl p-2 border border-white/20">
            <div className="flex space-x-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <motion.button
                    key={tab.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedTab(tab.id)}
                    className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 flex items-center space-x-2 ${
                      selectedTab === tab.id
                        ? 'bg-white/20 text-white shadow-neon-purple'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{tab.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Content based on selected tab */}
        <motion.div
          key={selectedTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {selectedTab === 'overview' && renderOverview()}
          {selectedTab === 'achievements' && renderAchievements()}
          {selectedTab === 'leaderboard' && (
            <div className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass">
              <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
                <TrophyIcon className="w-7 h-7 mr-3 text-yellow-300" />
                Leaderboard
              </h3>
              
              <div className="space-y-4">
                {Array.from({ length: 10 }, (_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.05 * i }}
                    className={`flex items-center justify-between p-4 rounded-2xl border ${
                      i === 0 ? 'bg-yellow-500/20 border-yellow-500/40' :
                      i === 1 ? 'bg-gray-400/20 border-gray-400/40' :
                      i === 2 ? 'bg-orange-500/20 border-orange-500/40' :
                      'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        i < 3 ? 'text-white' : 'text-white/60'
                      }`}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </div>
                      <div>
                        <div className="text-white font-semibold">
                          {i === 0 ? user?.username : `Student ${i + 1}`}
                        </div>
                        <div className="text-white/60 text-sm">Level {20 - i}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-white font-bold">{(10000 - i * 500).toLocaleString()} XP</div>
                      <div className="text-white/60 text-sm">{100 - i * 5} lessons</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
          {selectedTab === 'challenges' && (
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
                <SparklesIcon className="w-7 h-7 mr-3 text-yellow-300" />
                Daily Challenges
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  { title: 'Speed Learner', description: 'Complete 3 lessons in 1 hour', reward: '150 XP + 50 coins', difficulty: 'Easy', completed: false },
                  { title: 'Perfect Score', description: 'Get 100% on any quiz', reward: '200 XP + Badge', difficulty: 'Medium', completed: true },
                  { title: 'Streak Champion', description: 'Maintain 5-day streak', reward: '500 XP + Special Badge', difficulty: 'Hard', completed: false },
                  { title: 'AI Bonding', description: 'Have 10 conversations with your character', reward: '100 XP + Character XP', difficulty: 'Easy', completed: false }
                ].map((challenge, index) => (
                  <motion.div
                    key={challenge.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 * index }}
                    className={`bg-glass-white backdrop-blur-lg rounded-3xl p-6 border shadow-glass ${
                      challenge.completed 
                        ? 'border-green-500/40 bg-green-500/10'
                        : 'border-white/20 hover:border-white/40'
                    } transition-all duration-300`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h4 className="text-lg font-bold text-white mb-2">{challenge.title}</h4>
                        <p className="text-white/70 text-sm mb-3">{challenge.description}</p>
                        <div className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          challenge.difficulty === 'Easy' ? 'bg-green-500/20 text-green-300' :
                          challenge.difficulty === 'Medium' ? 'bg-yellow-500/20 text-yellow-300' :
                          'bg-red-500/20 text-red-300'
                        }`}>
                          {challenge.difficulty}
                        </div>
                      </div>
                      {challenge.completed && (
                        <div className="text-green-300 text-2xl">✅</div>
                      )}
                    </div>
                    
                    <div className="bg-white/10 rounded-xl p-3 mb-4">
                      <div className="text-white/80 text-sm">Reward: {challenge.reward}</div>
                    </div>

                    {!challenge.completed && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full btn btn-primary bg-gradient-to-r from-anime-purple to-anime-pink border-none"
                      >
                        Start Challenge
                      </motion.button>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default GameDashboard;
