import axios from 'axios';

// Base API configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Increased timeout for AI operations
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API endpoints
export const authAPI = {
  register: async (userData) => {
    const response = await apiClient.post('/auth/register', userData);
    return response.data;
  },
  
  login: async (credentials) => {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  },
  
  logout: async () => {
    const response = await apiClient.post('/auth/logout');
    return response.data;
  },
  
  getProfile: async () => {
    const response = await apiClient.get('/auth/profile');
    return response.data;
  },
  
  refreshToken: async () => {
    const response = await apiClient.post('/auth/refresh');
    return response.data;
  }
};

// User API endpoints
export const userAPI = {
  updateProfile: async (userData) => {
    const response = await apiClient.put('/users/profile', userData);
    return response.data;
  },
  
  updatePreferences: async (preferences) => {
    const response = await apiClient.put('/users/preferences', preferences);
    return response.data;
  },
  
  getUserProgress: async () => {
    const response = await apiClient.get('/users/progress');
    return response.data;
  }
};

// Gamification API endpoints
export const gameAPI = {
  getGameData: async () => {
    const response = await apiClient.get('/gamification/status');
    return response.data;
  },
  
  updateCoins: async (coins) => {
    const response = await apiClient.post('/gamification/coins', { coins });
    return response.data;
  },
  
  updateLevel: async (level) => {
    const response = await apiClient.post('/gamification/level', { level });
    return response.data;
  },
  
  getBadges: async () => {
    const response = await apiClient.get('/gamification/badges/my-collection');
    return response.data;
  },
  
  unlockBadge: async (badgeId) => {
    const response = await apiClient.post('/gamification/badges/unlock', { badgeId });
    return response.data;
  },
  
  getDailyChallenges: async () => {
    const response = await apiClient.get('/gamification/challenges/daily');
    return response.data;
  },
  
  getLeaderboard: async (type = 'global') => {
    const response = await apiClient.get(`/gamification/leaderboards/${type}`);
    return response.data;
  },
  
  awardExperience: async (amount, reason) => {
    const response = await apiClient.post('/gamification/award-points', { 
      action: 'custom_experience',
      metadata: { amount, reason }
    });
    return response.data;
  },
  
  completeLesson: async (lessonId, score) => {
    const response = await apiClient.post('/gamification/award-points', { 
      action: 'lesson_complete',
      metadata: { lessonId, score }
    });
    return response.data;
  },

  awardCoins: async (amount, reason) => {
    const response = await apiClient.post('/gamification/award-points', { 
      action: 'coin_reward',
      metadata: { amount, reason }
    });
    return response.data;
  },

  completeChallenge: async (challengeId) => {
    const response = await apiClient.post(`/gamification/challenges/${challengeId}/progress`);
    return response.data;
  },

  updateStreak: async () => {
    const response = await apiClient.post('/gamification/award-points', { 
      action: 'daily_streak',
      metadata: {}
    });
    return response.data;
  },

  // Rewards API
  getRewards: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await apiClient.get(`/gamification/rewards${queryString ? '?' + queryString : ''}`);
    return response.data;
  },

  getUserRewards: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await apiClient.get(`/gamification/rewards/earned${queryString ? '?' + queryString : ''}`);
    return response.data;
  },

  awardReward: async (rewardId, progress) => {
    const response = await apiClient.post('/gamification/rewards/award', { 
      rewardId, 
      progress 
    });
    return response.data;
  },

  // Analytics API
  getWeeklyProgress: async () => {
    const response = await apiClient.get('/gamification/analytics/weekly-progress');
    return response.data;
  },

  getSubjectPerformance: async () => {
    const response = await apiClient.get('/gamification/analytics/subject-performance');
    return response.data;
  },

  getLearningStats: async () => {
    const response = await apiClient.get('/gamification/analytics/learning-stats');
    return response.data;
  }
};

// AI Tutoring API endpoints
export const aiAPI = {
  generateLesson: async (topic, difficulty = 'beginner') => {
    const response = await apiClient.post('/ai/generate-lesson', { topic, difficulty });
    return response.data;
  },
  
  askQuestion: async (question, context = {}) => {
    const response = await apiClient.post('/ai/ask', { question, context });
    return response.data;
  },
  
  getExplanation: async (concept, level = 'beginner') => {
    const response = await apiClient.post('/ai/explain', { concept, level });
    return response.data;
  },
  
  generateQuiz: async (topic, questionCount = 5) => {
    const response = await apiClient.post('/ai/generate-quiz', { topic, questionCount });
    return response.data;
  }
};

// Lessons API endpoints
export const lessonsAPI = {
  getAllLessons: async () => {
    const response = await apiClient.get('/lessons');
    return response.data;
  },
  
  getLessonById: async (lessonId) => {
    const response = await apiClient.get(`/lessons/${lessonId}`);
    return response.data;
  },
  
  startLesson: async (lessonId) => {
    const response = await apiClient.post(`/lessons/${lessonId}/start`);
    return response.data;
  },
  
  completeLesson: async (lessonId, progress) => {
    const response = await apiClient.post(`/lessons/${lessonId}/complete`, progress);
    return response.data;
  }
};

// Questions/Topic Lessons API endpoints
export const questionsAPI = {
  generateTopicLessons: async (topicName, difficulty = 'intermediate') => {
    const response = await apiClient.post('/questions/generate-topic-lessons', { 
      topicName, 
      difficulty 
    }, {
      timeout: 300000 // 5 minutes timeout for lesson generation
    });
    return response.data;
  },
  
  generateSingleLesson: async (lessonData) => {
    const response = await apiClient.post('/questions/generate-single-lesson', lessonData);
    return response.data;
  },
  
  getTopicTemplates: async () => {
    const response = await apiClient.get('/questions/topic-templates');
    return response.data;
  },

  // Lesson Plan Management
  getLessonPlans: async (page = 1, limit = 10, topic = null) => {
    try {
      const params = new URLSearchParams({ 
        page: page.toString(), 
        limit: limit.toString(),
        _t: Date.now() // Cache buster
      });
      if (topic) params.append('topic', topic);
      
      const response = await apiClient.get(`/questions/lessons?${params}`);
      return response.data;
    } catch (error) {
      console.warn('getLessonPlans API error:', error.message);
      throw new Error(`Failed to get lesson plans: ${error.response?.data?.message || error.message}`);
    }
  },

  getLessonPlan: async (lessonId) => {
    try {
      const response = await apiClient.get(`/questions/lesson/${lessonId}`);
      return response.data;
    } catch (error) {
      console.warn('getLessonPlan API error:', error.message);
      throw new Error(`Failed to get lesson plan: ${error.response?.data?.message || error.message}`);
    }
  },

  saveLessonPlan: async (planData) => {
    try {
      const response = await apiClient.post('/lessons/plans', planData);
      return response.data;
    } catch (error) {
      console.warn('saveLessonPlan API not available, using fallback');
      return { success: false, error: 'API not available' };
    }
  },

  deleteLessonPlan: async (planId) => {
    try {
      const response = await apiClient.delete(`/questions/lesson/${planId}`);
      return response.data;
    } catch (error) {
      console.warn('deleteLessonPlan API error:', error.message);
      throw new Error(`Failed to delete lesson plan: ${error.response?.data?.message || error.message}`);
    }
  },

  recordLessonActivity: async (lessonId, action) => {
    try {
      const response = await apiClient.post(`/questions/lesson/${lessonId}/activity`, { action });
      return response.data;
    } catch (error) {
      console.warn('recordLessonActivity API error:', error.message);
      // Don't throw error for activity recording, just log it
      return { success: false, error: error.message };
    }
  },

  updateLessonPlan: async (planId, updateData) => {
    try {
      const response = await apiClient.put(`/lessons/plans/${planId}`, updateData);
      return response.data;
    } catch (error) {
      console.warn('updateLessonPlan API not available, using fallback');
      return { success: false, error: 'API not available' };
    }
  },

  getRecentLessons: async () => {
    try {
      const response = await apiClient.get('/lessons/recent');
      return response.data;
    } catch (error) {
      console.warn('getRecentLessons API not available, using fallback');
      return { success: false, error: 'API not available' };
    }
  },

  addRecentLesson: async (lessonData) => {
    try {
      const response = await apiClient.post('/lessons/recent', lessonData);
      return response.data;
    } catch (error) {
      console.warn('addRecentLesson API not available, using fallback');
      return { success: false, error: 'API not available' };
    }
  },

  trackLearningActivity: async (activityData) => {
    try {
      const response = await apiClient.post('/lessons/track-activity', activityData);
      return response.data;
    } catch (error) {
      console.warn('trackLearningActivity API not available');
      return { success: false, error: 'API not available' };
    }
  },

  getLearningStats: async () => {
    try {
      const response = await apiClient.get('/lessons/stats');
      return response.data;
    } catch (error) {
      console.warn('getLearningStats API not available');
      return { success: false, error: 'API not available' };
    }
  },

  recordLessonActivity: async (lessonId, activityType) => {
    try {
      const response = await apiClient.post(`/lessons/${lessonId}/activity`, { activityType });
      return response.data;
    } catch (error) {
      console.warn('recordLessonActivity API not available');
      return { success: false, error: 'API not available' };
    }
  },

  // === GEMINI AI INTEGRATION ===

  // Generate lesson using Gemini 2.5 Flash
  generateGeminiLesson: async (subject, topic, gradeLevel, duration, includeCoding) => {
    try {
      const response = await apiClient.post('/ai/gemini/generate-lesson', {
        subject,
        topic,
        gradeLevel,
        duration,
        includeCoding
      });
      return response.data;
    } catch (error) {
      console.warn('Gemini lesson generation not available');
      if (error.response?.data?.fallback) {
        // Try regular lesson generation as fallback
        return await apiClient.post('/ai/generate-lesson', {
          subject,
          topic,
          difficulty: 'medium'
        }).then(res => res.data);
      }
      return { success: false, error: 'Gemini service unavailable' };
    }
  },

  // Generate adaptive tutor response using Gemini
  getGeminiTutorResponse: async (message, topic, studentLevel, context) => {
    try {
      const response = await apiClient.post('/ai/gemini/tutor-response', {
        message,
        topic,
        studentLevel,
        context
      });
      return response.data;
    } catch (error) {
      console.warn('Gemini tutor response not available');
      if (error.response?.data?.fallback) {
        // Try regular AI response as fallback
        return await apiClient.post('/ai/tutor-response', {
          message,
          characterId: 'default'
        }).then(res => res.data);
      }
      return { success: false, error: 'Gemini service unavailable' };
    }
  },

  // Generate practice questions using Gemini
  generateGeminiQuestions: async (topic, gradeLevel) => {
    try {
      const response = await apiClient.post('/ai/gemini/practice-questions', {
        topic,
        gradeLevel
      });
      return response.data;
    } catch (error) {
      console.warn('Gemini questions generation not available');
      return { success: false, error: 'Gemini service unavailable' };
    }
  },

  // Check Gemini service status
  getGeminiStatus: async () => {
    try {
      const response = await apiClient.get('/ai/gemini/status');
      return response.data;
    } catch (error) {
      console.warn('Cannot check Gemini status');
      return { success: false, geminiAvailable: false };
    }
  },

  // Smart lesson generation (tries Gemini first, falls back to regular AI)
  generateSmartLesson: async (subject, topic, userProfile) => {
    try {
      // First check if Gemini is available
      const geminiStatus = await apiClient.get('/ai/gemini/status').then(res => res.data);
      
      if (geminiStatus.geminiAvailable) {
        console.log('🔥 Using Gemini 2.5 Flash for lesson generation');
        
        // Use Gemini
        const gradeLevel = userProfile.age ? 
          (userProfile.age >= 18 ? '12th grade' : 
           userProfile.age >= 16 ? '10th grade' :
           userProfile.age >= 14 ? '8th grade' :
           userProfile.age >= 12 ? '6th grade' : '4th grade') : '7th grade';
           
        return await apiClient.post('/ai/gemini/generate-lesson', {
          subject,
          topic,
          gradeLevel,
          duration: 30,
          includeCoding: subject.toLowerCase().includes('programming')
        }).then(res => res.data);
      } else {
        console.log('📡 Using fallback AI models');
        // Fallback to regular AI
        return await apiClient.post('/ai/generate-lesson', {
          subject,
          topic,
          difficulty: userProfile.preferredDifficulty || 'medium'
        }).then(res => res.data);
      }
    } catch (error) {
      console.error('Smart lesson generation failed:', error);
      return { success: false, error: 'Lesson generation failed' };
    }
  }
};

// Gemini AI API endpoints
export const geminiAPI = {
  // Initialize Gemini service
  initialize: async () => {
    try {
      const response = await apiClient.post('/gemini/initialize');
      return response.data;
    } catch (error) {
      console.error('Gemini initialization failed:', error);
      return { success: false, error: error.message };
    }
  },

  // Generate complete lesson with all components
  generateCompleteLesson: async (topic, gradeLevel = 'middle school', duration = 30, includeCoding = false) => {
    try {
      const response = await apiClient.post('/gemini/generate-lesson', {
        topic,
        gradeLevel,
        duration,
        includeCoding
      });
      return response.data;
    } catch (error) {
      console.error('Gemini lesson generation failed:', error);
      return { success: false, error: error.message };
    }
  },

  // Generate just lesson content
  generateContent: async (topic, gradeLevel = 'middle school', duration = 30, includeCoding = false) => {
    try {
      const response = await apiClient.post('/gemini/generate-content', {
        topic,
        gradeLevel,
        duration,
        includeCoding
      });
      return response.data;
    } catch (error) {
      console.error('Gemini content generation failed:', error);
      return { success: false, error: error.message };
    }
  },

  // Generate practice questions
  generateQuestions: async (topic, gradeLevel = 'middle school') => {
    try {
      const response = await apiClient.post('/gemini/generate-questions', {
        topic,
        gradeLevel
      });
      return response.data;
    } catch (error) {
      console.error('Gemini question generation failed:', error);
      return { success: false, error: error.message };
    }
  },

  // Generate tutor response
  generateTutorResponse: async (studentQuestion, topicContext, studentLevel = 'beginner') => {
    try {
      const response = await apiClient.post('/gemini/tutor-response', {
        studentQuestion,
        topicContext,
        studentLevel
      });
      return response.data;
    } catch (error) {
      console.error('Gemini tutor response failed:', error);
      return { success: false, error: error.message };
    }
  },

  // Check Gemini service health
  checkHealth: async () => {
    try {
      const response = await apiClient.get('/gemini/health');
      return response.data;
    } catch (error) {
      console.error('Gemini health check failed:', error);
      return { success: false, status: 'unhealthy' };
    }
  }
};

// Notification API endpoints
export const notificationAPI = {
  // Get active notifications
  getActiveNotifications: async () => {
    try {
      const response = await apiClient.get('/notifications');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      throw error;
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId) => {
    try {
      const response = await apiClient.put(`/notifications/${notificationId}/read`);
      return response.data;
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      throw error;
    }
  },

  // Dismiss notification
  dismiss: async (notificationId) => {
    try {
      const response = await apiClient.delete(`/notifications/${notificationId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to dismiss notification:', error);
      throw error;
    }
  },

  // Get notification preferences
  getPreferences: async () => {
    try {
      const response = await apiClient.get('/notifications/preferences');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch notification preferences:', error);
      throw error;
    }
  },

  // Update notification preferences
  updatePreferences: async (preferences) => {
    try {
      const response = await apiClient.put('/notifications/preferences', { preferences });
      return response.data;
    } catch (error) {
      console.error('Failed to update notification preferences:', error);
      throw error;
    }
  },

  // Trigger performance check
  checkPerformance: async () => {
    try {
      const response = await apiClient.post('/notifications/check-performance');
      return response.data;
    } catch (error) {
      console.error('Failed to trigger performance check:', error);
      throw error;
    }
  },

  // Get notification history
  getHistory: async (options = {}) => {
    try {
      const params = new URLSearchParams();
      if (options.page) params.append('page', options.page);
      if (options.limit) params.append('limit', options.limit);
      if (options.startDate) params.append('startDate', options.startDate);
      if (options.endDate) params.append('endDate', options.endDate);
      
      const response = await apiClient.get(`/notifications/history?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch notification history:', error);
      throw error;
    }
  }
};

// Study Session API endpoints
export const studySessionAPI = {
  // Start a new study session
  start: async (sessionData) => {
    try {
      const response = await apiClient.post('/study-sessions-api/start', sessionData);
      return response.data;
    } catch (error) {
      console.error('Failed to start study session:', error);
      throw error;
    }
  },

  // End active study session
  end: async (sessionData) => {
    try {
      const response = await apiClient.post('/study-sessions-api/end', sessionData);
      return response.data;
    } catch (error) {
      console.error('Failed to end study session:', error);
      throw error;
    }
  },

  // Update active session
  update: async (updates) => {
    try {
      const response = await apiClient.put('/study-sessions-api/update', updates);
      return response.data;
    } catch (error) {
      console.error('Failed to update study session:', error);
      throw error;
    }
  },

  // Get active study session
  getActive: async () => {
    try {
      const response = await apiClient.get('/study-sessions-api/active');
      return response.data;
    } catch (error) {
      console.error('Failed to get active study session:', error);
      throw error;
    }
  },

  // Get study session history
  getHistory: async (options = {}) => {
    try {
      const params = new URLSearchParams();
      if (options.page) params.append('page', options.page);
      if (options.limit) params.append('limit', options.limit);
      if (options.subject) params.append('subject', options.subject);
      if (options.startDate) params.append('startDate', options.startDate);
      if (options.endDate) params.append('endDate', options.endDate);
      if (options.type) params.append('type', options.type);
      
      const response = await apiClient.get(`/study-sessions-api/history?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch study session history:', error);
      throw error;
    }
  },

  // Record a break
  addBreak: async (breakData) => {
    try {
      const response = await apiClient.post('/study-sessions-api/break', breakData);
      return response.data;
    } catch (error) {
      console.error('Failed to record break:', error);
      throw error;
    }
  },

  // Record an interruption
  addInterruption: async (interruptionData) => {
    try {
      const response = await apiClient.post('/study-sessions-api/interruption', interruptionData);
      return response.data;
    } catch (error) {
      console.error('Failed to record interruption:', error);
      throw error;
    }
  },

  // Get study session analytics
  getAnalytics: async (period = '7d') => {
    try {
      const response = await apiClient.get(`/study-sessions-api/analytics?period=${period}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch study session analytics:', error);
      throw error;
    }
  }
};

export default apiClient;
