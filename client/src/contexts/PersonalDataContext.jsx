import React, { createContext, useContext, useState, useEffect } from 'react';
import personalDataService from '../services/personalDataService';
import { useAuth } from './AuthContext';

const PersonalDataContext = createContext();

export const usePersonalData = () => {
  const context = useContext(PersonalDataContext);
  if (!context) {
    throw new Error('usePersonalData must be used within a PersonalDataProvider');
  }
  return context;
};

export const PersonalDataProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [personalData, setPersonalData] = useState(null);
  const [gameProgress, setGameProgress] = useState(null);
  const [learningAnalytics, setLearningAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load personal data when user authenticates
  useEffect(() => {
    if (isAuthenticated && user) {
      loadPersonalData();
    } else {
      // Clear data when user logs out
      setPersonalData(null);
      setGameProgress(null);
      setLearningAnalytics(null);
    }
  }, [isAuthenticated, user]);

  const loadPersonalData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [profileData, gameData, analyticsData] = await Promise.all([
        personalDataService.getProfile(),
        personalDataService.getGameProgress(),
        personalDataService.getDetailedAnalytics()
      ]);
      
      setPersonalData(profileData);
      setGameProgress(gameData);
      setLearningAnalytics(analyticsData);
      
      // Apply user's theme preference
      if (profileData.systemPreferences?.theme) {
        personalDataService.applyTheme(profileData.systemPreferences.theme);
      }
      
    } catch (error) {
      console.error('Error loading personal data:', error);
      setError('Failed to load personal data');
    } finally {
      setLoading(false);
    }
  };

  const updatePersonalInfo = async (personalInfo) => {
    try {
      const updatedData = await personalDataService.updatePersonalInfo(personalInfo);
      setPersonalData(updatedData);
      return updatedData;
    } catch (error) {
      console.error('Error updating personal info:', error);
      throw error;
    }
  };

  const updateEducation = async (education) => {
    try {
      const updatedData = await personalDataService.updateEducation(education);
      setPersonalData(updatedData);
      return updatedData;
    } catch (error) {
      console.error('Error updating education:', error);
      throw error;
    }
  };

  const updateLearningProfile = async (learningProfile) => {
    try {
      const updatedData = await personalDataService.updateLearningProfile(learningProfile);
      setPersonalData(updatedData);
      return updatedData;
    } catch (error) {
      console.error('Error updating learning profile:', error);
      throw error;
    }
  };

  const updateAIPersonalization = async (aiSettings) => {
    try {
      const updatedData = await personalDataService.updateAIPersonalization(aiSettings);
      setPersonalData(updatedData);
      return updatedData;
    } catch (error) {
      console.error('Error updating AI settings:', error);
      throw error;
    }
  };

  const updatePreferences = async (preferences) => {
    try {
      const updatedData = await personalDataService.updatePreferences(preferences);
      setPersonalData(updatedData);
      
      // Apply theme immediately
      if (preferences.theme) {
        personalDataService.applyTheme(preferences.theme);
      }
      
      return updatedData;
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  };

  const updatePrivacy = async (privacy) => {
    try {
      const updatedData = await personalDataService.updatePrivacy(privacy);
      setPersonalData(updatedData);
      return updatedData;
    } catch (error) {
      console.error('Error updating privacy:', error);
      throw error;
    }
  };

  const awardXP = async (points, source = 'unknown') => {
    try {
      const result = await personalDataService.addXP(points, source);
      
      // Refresh game progress to get updated values
      const updatedGameProgress = await personalDataService.getGameProgress();
      setGameProgress(updatedGameProgress);
      
      return result;
    } catch (error) {
      console.error('Error awarding XP:', error);
      throw error;
    }
  };

  const addBadge = async (badge) => {
    try {
      const result = await personalDataService.addBadge(badge);
      
      // Refresh personal data to get updated badges
      if (result.success) {
        const updatedData = await personalDataService.getProfile();
        setPersonalData(updatedData);
      }
      
      return result;
    } catch (error) {
      console.error('Error adding badge:', error);
      throw error;
    }
  };

  const updateLearningStats = async (statsUpdate) => {
    try {
      const result = await personalDataService.updateLearningStats(statsUpdate);
      
      // Refresh analytics to get updated values
      const updatedAnalytics = await personalDataService.getDetailedAnalytics();
      setLearningAnalytics(updatedAnalytics);
      
      return result;
    } catch (error) {
      console.error('Error updating learning stats:', error);
      throw error;
    }
  };

  const checkAndAwardAchievements = async () => {
    if (!personalData) return [];
    
    try {
      const achievements = personalDataService.checkAchievements(personalData);
      const awardedAchievements = [];
      
      for (const achievement of achievements) {
        const result = await addBadge(achievement);
        if (result.success) {
          awardedAchievements.push(achievement);
        }
      }
      
      return awardedAchievements;
    } catch (error) {
      console.error('Error checking achievements:', error);
      return [];
    }
  };

  const refreshAllData = async () => {
    try {
      setLoading(true);
      personalDataService.clearCache();
      await loadPersonalData();
    } catch (error) {
      console.error('Error refreshing data:', error);
      setError('Failed to refresh data');
    } finally {
      setLoading(false);
    }
  };

  const formatStudyTime = (minutes) => {
    return personalDataService.formatStudyTime(minutes);
  };

  const value = {
    // Data
    personalData,
    gameProgress,
    learningAnalytics,
    loading,
    error,
    
    // Actions
    loadPersonalData,
    updatePersonalInfo,
    updateEducation,
    updateLearningProfile,
    updateAIPersonalization,
    updatePreferences,
    updatePrivacy,
    awardXP,
    addBadge,
    updateLearningStats,
    checkAndAwardAchievements,
    refreshAllData,
    
    // Utilities
    formatStudyTime,
    
    // Computed values
    isProfileComplete: personalData?.personalInfo?.fullName && personalData?.education?.currentLevel,
    accuracyPercentage: personalData?.accuracyPercentage || 0,
    levelProgress: gameProgress?.levelProgress || 0,
    xpForNextLevel: gameProgress?.xpForNextLevel || 1000,
    badges: personalData?.gameProgress?.badges || [],
    totalBadges: personalData?.gameProgress?.badges?.length || 0,
    currentStreak: gameProgress?.currentStreak || 0,
    longestStreak: gameProgress?.longestStreak || 0,
    totalStudyTime: learningAnalytics?.totalStudyTime || 0,
    totalLessons: learningAnalytics?.lessonsCompleted || 0,
    totalQuizzes: learningAnalytics?.quizzesCompleted || 0
  };

  return (
    <PersonalDataContext.Provider value={value}>
      {children}
    </PersonalDataContext.Provider>
  );
};

export default PersonalDataContext;
