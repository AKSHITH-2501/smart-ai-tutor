import api from './api';

class PersonalDataService {
  constructor() {
    this.cache = new Map();
    this.cacheExpiry = 5 * 60 * 1000; // 5 minutes
  }

  // Cache management
  setCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  getCache(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheExpiry) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  clearCache() {
    this.cache.clear();
  }

  // Profile management
  async getProfile() {
    const cached = this.getCache('profile');
    if (cached) return cached;

    try {
      const response = await api.get('/personal-data/profile');
      this.setCache('profile', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching profile:', error);
      throw error;
    }
  }

  async updatePersonalInfo(personalInfo) {
    try {
      const response = await api.put('/personal-data/profile/personal', personalInfo);
      this.setCache('profile', response.data);
      return response.data;
    } catch (error) {
      console.error('Error updating personal info:', error);
      throw error;
    }
  }

  async updateEducation(education) {
    try {
      const response = await api.put('/personal-data/profile/education', education);
      this.setCache('profile', response.data);
      return response.data;
    } catch (error) {
      console.error('Error updating education:', error);
      throw error;
    }
  }

  async updateLearningProfile(learningProfile) {
    try {
      const response = await api.put('/personal-data/profile/learning', learningProfile);
      this.setCache('profile', response.data);
      return response.data;
    } catch (error) {
      console.error('Error updating learning profile:', error);
      throw error;
    }
  }

  async updateAIPersonalization(aiSettings) {
    try {
      const response = await api.put('/personal-data/profile/ai', aiSettings);
      this.setCache('profile', response.data);
      return response.data;
    } catch (error) {
      console.error('Error updating AI settings:', error);
      throw error;
    }
  }

  async updatePreferences(preferences) {
    try {
      const response = await api.put('/personal-data/profile/preferences', preferences);
      this.setCache('profile', response.data);
      return response.data;
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  }

  async updatePrivacy(privacy) {
    try {
      const response = await api.put('/personal-data/profile/privacy', privacy);
      this.setCache('profile', response.data);
      return response.data;
    } catch (error) {
      console.error('Error updating privacy:', error);
      throw error;
    }
  }

  // Game progress
  async getGameProgress() {
    const cached = this.getCache('gameProgress');
    if (cached) return cached;

    try {
      const response = await api.get('/personal-data/game-progress');
      this.setCache('gameProgress', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching game progress:', error);
      throw error;
    }
  }

  async addXP(points, source = 'unknown') {
    try {
      const response = await api.post('/personal-data/game-progress/xp', {
        points,
        source
      });
      
      // Clear cache to get fresh data
      this.cache.delete('gameProgress');
      this.cache.delete('profile');
      
      return response.data;
    } catch (error) {
      console.error('Error adding XP:', error);
      throw error;
    }
  }

  async addBadge(badge) {
    try {
      const response = await api.post('/personal-data/badges/add', badge);
      
      // Clear cache to get fresh data
      this.cache.delete('gameProgress');
      this.cache.delete('profile');
      
      return response.data;
    } catch (error) {
      console.error('Error adding badge:', error);
      throw error;
    }
  }

  // Learning analytics
  async getDetailedAnalytics() {
    const cached = this.getCache('analytics');
    if (cached) return cached;

    try {
      const response = await api.get('/personal-data/analytics/detailed');
      this.setCache('analytics', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching analytics:', error);
      throw error;
    }
  }

  async updateLearningStats(statsUpdate) {
    try {
      const response = await api.post('/personal-data/analytics/update', statsUpdate);
      
      // Clear cache to get fresh data
      this.cache.delete('analytics');
      this.cache.delete('profile');
      
      return response.data;
    } catch (error) {
      console.error('Error updating learning stats:', error);
      throw error;
    }
  }

  // Leaderboard
  async getLeaderboard() {
    const cached = this.getCache('leaderboard');
    if (cached) return cached;

    try {
      const response = await api.get('/personal-data/leaderboard');
      this.setCache('leaderboard', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      throw error;
    }
  }

  // Data management
  async deleteProfile() {
    try {
      const response = await api.delete('/personal-data/profile');
      this.clearCache();
      return response.data;
    } catch (error) {
      console.error('Error deleting profile:', error);
      throw error;
    }
  }

  // Utility methods
  calculateLevelProgress(experience, level) {
    const currentLevelXP = (level - 1) * 1000;
    const nextLevelXP = level * 1000;
    const progressXP = experience - currentLevelXP;
    return Math.min(100, Math.max(0, Math.round((progressXP / 1000) * 100)));
  }

  getXPForNextLevel(level) {
    return level * 1000;
  }

  getBadgesByCategory(badges) {
    return badges.reduce((acc, badge) => {
      if (!acc[badge.category]) acc[badge.category] = [];
      acc[badge.category].push(badge);
      return acc;
    }, {});
  }

  // Theme and preferences
  applyTheme(theme) {
    const root = document.documentElement;
    
    switch (theme) {
      case 'dark':
        root.classList.add('dark');
        break;
      case 'light':
        root.classList.remove('dark');
        break;
      case 'anime':
        root.classList.add('anime-theme');
        break;
      case 'neon':
        root.classList.add('neon-theme');
        break;
      default:
        // Auto theme based on system preference
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
    }
  }

  // Study time formatting
  formatStudyTime(minutes) {
    if (minutes < 60) {
      return `${minutes}m`;
    } else if (minutes < 1440) {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    } else {
      const days = Math.floor(minutes / 1440);
      const remainingHours = Math.floor((minutes % 1440) / 60);
      return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
    }
  }

  // Achievement checking
  checkAchievements(personalData) {
    const achievements = [];
    const { gameProgress, learningAnalytics } = personalData;
    
    // Streak achievements
    if (gameProgress.currentStreak >= 7 && !gameProgress.badges.some(b => b.id === 'week-warrior')) {
      achievements.push({
        id: 'week-warrior',
        name: 'Week Warrior',
        description: 'Studied for 7 consecutive days',
        icon: '🔥',
        category: 'streak'
      });
    }
    
    if (gameProgress.currentStreak >= 30 && !gameProgress.badges.some(b => b.id === 'month-master')) {
      achievements.push({
        id: 'month-master',
        name: 'Month Master',
        description: 'Studied for 30 consecutive days',
        icon: '👑',
        category: 'streak'
      });
    }
    
    // Learning achievements
    if (learningAnalytics.totalStudyTime >= 600 && !gameProgress.badges.some(b => b.id === 'study-marathon')) {
      achievements.push({
        id: 'study-marathon',
        name: 'Study Marathon',
        description: 'Studied for 10+ hours total',
        icon: '🏃',
        category: 'learning'
      });
    }
    
    if (learningAnalytics.quizzesCompleted >= 50 && !gameProgress.badges.some(b => b.id === 'quiz-master')) {
      achievements.push({
        id: 'quiz-master',
        name: 'Quiz Master',
        description: 'Completed 50 quizzes',
        icon: '🧠',
        category: 'achievement'
      });
    }
    
    // Level achievements
    if (gameProgress.level >= 10 && !gameProgress.badges.some(b => b.id === 'level-10')) {
      achievements.push({
        id: 'level-10',
        name: 'Rising Star',
        description: 'Reached level 10',
        icon: '⭐',
        category: 'achievement'
      });
    }
    
    return achievements;
  }
}

export default new PersonalDataService();
