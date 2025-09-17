import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { toast } from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { gameAPI } from '../services/api';

const GameContext = createContext();

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};

export const GameProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [gameData, setGameData] = useState({
    level: 1,
    experience: 0,
    coins: 0,
    badges: [],
    streakDays: 0,
    totalLessonsCompleted: 0,
    challengesCompleted: 0,
    achievements: []
  });
  const [dailyChallenges, setDailyChallenges] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      loadGameData();
      loadDailyChallenges();
      loadLeaderboard();
    }
  }, [isAuthenticated, user]);

  const loadGameData = async () => {
    try {
      const response = await gameAPI.getGameData();
      setGameData(response.data || response);
    } catch (error) {
      console.error('Failed to load game data:', error);
    }
  };

  const loadDailyChallenges = async () => {
    try {
      const response = await gameAPI.getDailyChallenges();
      setDailyChallenges(response.data || response);
    } catch (error) {
      console.error('Failed to load daily challenges:', error);
    }
  };

  const loadLeaderboard = async () => {
    try {
      const response = await gameAPI.getLeaderboard();
      setLeaderboard(response.data || response);
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
    }
  };

  const awardExperience = async (amount, reason = 'Great job!') => {
    try {
      const response = await gameAPI.awardExperience(amount, reason);
      const { newLevel, totalExperience, leveledUp, newBadges } = response;
      
      setGameData(prev => ({
        ...prev,
        experience: totalExperience,
        level: newLevel
      }));

      // Show experience gained notification
      toast.success(`+${amount} XP - ${reason}`, {
        icon: '⭐',
        duration: 3000,
      });

      // Handle level up
      if (leveledUp) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#8B5CF6', '#EC4899', '#06B6D4', '#10B981']
        });
        
        toast.success(`🎉 Level Up! You're now level ${newLevel}!`, {
          icon: '🎆',
          duration: 5000,
        });
      }

      // Handle new badges
      if (newBadges && newBadges.length > 0) {
        newBadges.forEach(badge => {
          toast.success(`🏆 New Badge: ${badge.name}!`, {
            icon: badge.icon,
            duration: 4000,
          });
        });
        
        setGameData(prev => ({
          ...prev,
          badges: [...prev.badges, ...newBadges]
        }));
      }

      return { success: true, leveledUp, newBadges };
    } catch (error) {
      console.error('Failed to award experience:', error);
      return { success: false };
    }
  };

  const awardCoins = async (amount, reason = 'Well done!') => {
    try {
      const response = await gameAPI.awardCoins(amount, reason);
      
      setGameData(prev => ({
        ...prev,
        coins: prev.coins + amount
      }));

      toast.success(`+${amount} coins - ${reason}`, {
        icon: '🪙',
        duration: 2000,
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to award coins:', error);
      return { success: false };
    }
  };

  const completeChallenge = async (challengeId) => {
    try {
      const response = await gameAPI.completeChallenge(challengeId);
      const { experience, coins, badge } = response;

      // Update challenge status
      setDailyChallenges(prev =>
        prev.map(challenge =>
          challenge._id === challengeId
            ? { ...challenge, completed: true, completedAt: new Date() }
            : challenge
        )
      );

      // Award rewards
      if (experience) await awardExperience(experience, 'Challenge completed!');
      if (coins) await awardCoins(coins, 'Challenge reward!');
      if (badge) {
        toast.success(`🏅 Challenge Badge: ${badge.name}!`, {
          icon: badge.icon,
          duration: 4000,
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Failed to complete challenge:', error);
      toast.error('Failed to complete challenge');
      return { success: false };
    }
  };

  const updateStreak = async () => {
    try {
      const response = await gameAPI.updateStreak();
      const { streakDays, isNewRecord } = response;
      
      setGameData(prev => ({
        ...prev,
        streakDays
      }));

      if (isNewRecord) {
        toast.success(`🔥 New streak record: ${streakDays} days!`, {
          icon: '🎯',
          duration: 4000,
        });
      }

      return { success: true, streakDays };
    } catch (error) {
      console.error('Failed to update streak:', error);
      return { success: false };
    }
  };

  const getExperienceToNextLevel = () => {
    const currentLevel = gameData.level;
    const expForNextLevel = currentLevel * 1000; // 1000 XP per level
    const currentExp = gameData.experience % 1000;
    return expForNextLevel - currentExp;
  };

  const getLevelProgress = () => {
    const currentExp = gameData.experience % 1000;
    return (currentExp / 1000) * 100;
  };

  const value = {
    gameData,
    dailyChallenges,
    leaderboard,
    isLoading,
    awardExperience,
    awardCoins,
    completeChallenge,
    updateStreak,
    getExperienceToNextLevel,
    getLevelProgress,
    loadGameData,
    loadDailyChallenges,
    loadLeaderboard
  };

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
};
