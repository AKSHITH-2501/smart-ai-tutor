const express = require('express');
const gamificationService = require('../services/gamificationService');
const GameData = require('../models/GameData');
const User = require('../models/User');
const Reward = require('../models/Reward');
const UserReward = require('../models/UserReward');

const router = express.Router();

// Get user's game status and stats
router.get('/status', async (req, res) => {
  try {
    const userId = req.user._id;
    const gameStatus = await gamificationService.getUserGameStatus(userId);

    res.json({
      success: true,
      data: gameStatus
    });

  } catch (error) {
    console.error('❌ Get Game Status Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get game status',
      error: error.message
    });
  }
});

// Award points for completing actions
router.post('/award-points', async (req, res) => {
  try {
    const { action, metadata = {} } = req.body;
    const userId = req.user._id;

    if (!action) {
      return res.status(400).json({
        success: false,
        message: 'Action is required'
      });
    }

    const result = await gamificationService.awardPoints(userId, action, metadata);
    
    // Check for new badges
    const newBadges = await gamificationService.checkAndAwardBadges(userId, action, metadata);
    
    // Update leaderboards
    const leaderboardUpdate = await gamificationService.updateLeaderboards(userId);

    res.json({
      success: true,
      message: 'Points awarded successfully',
      data: {
        ...result,
        newBadges,
        leaderboardUpdate
      }
    });

  } catch (error) {
    console.error('❌ Award Points Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to award points',
      error: error.message
    });
  }
});

// Get daily challenges
router.get('/challenges/daily', async (req, res) => {
  try {
    const userId = req.user._id;
    const challenges = await gamificationService.generateDailyChallenges(userId);

    res.json({
      success: true,
      data: challenges
    });

  } catch (error) {
    console.error('❌ Get Daily Challenges Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get daily challenges',
      error: error.message
    });
  }
});

// Update challenge progress
router.post('/challenges/:challengeId/progress', async (req, res) => {
  try {
    const { challengeId } = req.params;
    const { amount = 1 } = req.body;
    const userId = req.user._id;

    const gameData = await GameData.findOne({ user: userId });
    const challenge = gameData.dailyChallenges.find(c => c.id === challengeId);

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: 'Challenge not found'
      });
    }

    if (challenge.completed) {
      return res.status(400).json({
        success: false,
        message: 'Challenge already completed'
      });
    }

    // Update progress
    challenge.current = Math.min(challenge.current + amount, challenge.target);
    
    let reward = null;
    if (challenge.current >= challenge.target) {
      challenge.completed = true;
      reward = challenge.reward;
      
      // Award rewards
      gameData.coins += reward.coins || 0;
      gameData.gems += reward.gems || 0;
      
      if (reward.experience) {
        await gamificationService.awardPoints(userId, 'challenge_complete', {
          points: reward.experience
        });
      }
    }

    await gameData.save();

    res.json({
      success: true,
      message: challenge.completed ? 'Challenge completed!' : 'Progress updated',
      data: {
        challenge,
        reward,
        completed: challenge.completed
      }
    });

  } catch (error) {
    console.error('❌ Update Challenge Progress Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update challenge progress',
      error: error.message
    });
  }
});

// Get leaderboards
router.get('/leaderboards/:type?', async (req, res) => {
  try {
    const { type = 'global' } = req.params;
    const { limit = 50 } = req.query;
    const userId = req.user._id;

    let leaderboard = [];

    switch (type) {
      case 'global':
        leaderboard = await User.find({})
          .sort({ totalPoints: -1 })
          .limit(parseInt(limit))
          .select('name avatar totalPoints level currentStreak');
        break;

      case 'weekly':
        // Would need weekly points tracking - simplified for now
        leaderboard = await User.find({})
          .sort({ currentStreak: -1 })
          .limit(parseInt(limit))
          .select('name avatar currentStreak totalPoints level');
        break;

      case 'friends':
        const user = await User.findById(userId);
        const gameData = await GameData.findOne({ user: userId });
        const friendIds = gameData.friends
          .filter(f => f.status === 'accepted')
          .map(f => f.user);
        
        leaderboard = await User.find({ _id: { $in: friendIds } })
          .sort({ totalPoints: -1 })
          .limit(parseInt(limit))
          .select('name avatar totalPoints level currentStreak');
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid leaderboard type'
        });
    }

    // Add rank numbers
    const leaderboardWithRank = leaderboard.map((user, index) => ({
      rank: index + 1,
      user,
      isCurrentUser: user._id.toString() === userId.toString()
    }));

    res.json({
      success: true,
      data: {
        type,
        leaderboard: leaderboardWithRank,
        userRank: leaderboardWithRank.find(entry => entry.isCurrentUser)?.rank || null
      }
    });

  } catch (error) {
    console.error('❌ Get Leaderboards Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get leaderboards',
      error: error.message
    });
  }
});

// Get user's badges and achievements
router.get('/badges/my-collection', async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);

    // Sort badges by rarity and date earned
    const sortedBadges = user.badges.sort((a, b) => {
      const rarityOrder = { common: 1, rare: 2, epic: 3, legendary: 4 };
      if (rarityOrder[a.rarity] !== rarityOrder[b.rarity]) {
        return rarityOrder[b.rarity] - rarityOrder[a.rarity];
      }
      return new Date(b.earnedAt) - new Date(a.earnedAt);
    });

    // Get badge statistics
    const badgeStats = {
      total: user.badges.length,
      common: user.badges.filter(b => b.rarity === 'common').length,
      rare: user.badges.filter(b => b.rarity === 'rare').length,
      epic: user.badges.filter(b => b.rarity === 'epic').length,
      legendary: user.badges.filter(b => b.rarity === 'legendary').length
    };

    res.json({
      success: true,
      data: {
        badges: sortedBadges,
        stats: badgeStats,
        recentBadges: sortedBadges.slice(0, 5)
      }
    });

  } catch (error) {
    console.error('❌ Get Badges Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get badges',
      error: error.message
    });
  }
});

// Spend currency (coins/gems)
router.post('/spend', async (req, res) => {
  try {
    const { currency, amount, item, itemId } = req.body;
    const userId = req.user._id;

    if (!currency || !amount || !item) {
      return res.status(400).json({
        success: false,
        message: 'Currency, amount, and item are required'
      });
    }

    const gameData = await GameData.findOne({ user: userId });

    // Check if user has enough currency
    if (gameData[currency] < amount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient ${currency}`,
        current: gameData[currency],
        required: amount
      });
    }

    // Deduct currency
    gameData[currency] -= amount;

    // Process purchase based on item type
    let purchaseResult = {};
    switch (item) {
      case 'character_outfit':
        purchaseResult = await this.purchaseCharacterOutfit(userId, itemId, gameData);
        break;
      case 'power_up':
        purchaseResult = await this.purchasePowerUp(userId, itemId, gameData);
        break;
      case 'character_unlock':
        purchaseResult = await this.purchaseCharacterUnlock(userId, itemId, gameData);
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid item type'
        });
    }

    await gameData.save();

    res.json({
      success: true,
      message: 'Purchase successful',
      data: {
        item,
        amountSpent: amount,
        currency,
        remainingCurrency: gameData[currency],
        purchaseResult
      }
    });

  } catch (error) {
    console.error('❌ Currency Spend Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process purchase',
      error: error.message
    });
  }
});

// Get available power-ups and items
router.get('/shop', async (req, res) => {
  try {
    const shop = {
      powerUps: [
        {
          id: 'double_xp_1h',
          name: 'Double XP (1 hour)',
          description: 'Earn double experience points for 1 hour',
          price: { coins: 100 },
          duration: 60, // minutes
          icon: '⚡'
        },
        {
          id: 'hint_boost_5',
          name: 'Hint Boost (5 uses)',
          description: 'Get 5 free hints for difficult questions',
          price: { coins: 75 },
          quantity: 5,
          icon: '💡'
        },
        {
          id: 'time_extend_3',
          name: 'Time Extend (3 uses)',
          description: 'Get 3 extra time extensions for timed quizzes',
          price: { gems: 1 },
          quantity: 3,
          icon: '⏱️'
        }
      ],
      characterOutfits: [
        {
          id: 'school_uniform',
          name: 'School Uniform',
          description: 'Classic anime school uniform',
          price: { coins: 200 },
          rarity: 'common',
          icon: '👔'
        },
        {
          id: 'magical_girl',
          name: 'Magical Girl Outfit',
          description: 'Transform into a magical learning warrior!',
          price: { gems: 3 },
          rarity: 'epic',
          icon: '🌟'
        }
      ]
    };

    res.json({
      success: true,
      data: shop
    });

  } catch (error) {
    console.error('❌ Get Shop Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get shop items',
      error: error.message
    });
  }
});

// Get available rewards/achievements
router.get('/rewards', async (req, res) => {
  try {
    const userId = req.user._id;
    const { category, type } = req.query;
    
    // Build query for rewards
    const rewardQuery = { isActive: true };
    if (category) rewardQuery.category = category;
    if (type) rewardQuery.type = type;
    
    // Get all rewards
    const rewards = await Reward.find(rewardQuery).sort({ 
      rarity: 1, 
      'requirements.minLevel': 1 
    });
    
    // Get user's progress on these rewards
    const userRewards = await UserReward.find({ 
      user: userId,
      reward: { $in: rewards.map(r => r._id) }
    });
    
    // Create a map for quick lookup
    const userRewardMap = new Map();
    userRewards.forEach(ur => {
      userRewardMap.set(ur.reward.toString(), ur);
    });
    
    // Get user's game data for level checking
    const gameData = await GameData.findOne({ user: userId });
    const userLevel = gameData?.currentLevel || 1;
    
    // Combine rewards with user progress
    const enrichedRewards = rewards.map(reward => {
      const userProgress = userRewardMap.get(reward._id.toString());
      const isUnlocked = userLevel >= (reward.requirements.minLevel || 0);
      
      return {
        ...reward.toObject(),
        userProgress: userProgress ? {
          currentProgress: userProgress.currentProgress,
          isCompleted: userProgress.isCompleted,
          earnedAt: userProgress.earnedAt,
          completedAt: userProgress.completedAt
        } : null,
        isUnlocked,
        progressPercentage: userProgress && reward.isProgressive ? 
          Math.round((userProgress.currentProgress / (userProgress.maxProgress || 1)) * 100) : 0
      };
    });
    
    res.json({
      success: true,
      data: enrichedRewards
    });
    
  } catch (error) {
    console.error('❌ Get Rewards Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get rewards',
      error: error.message
    });
  }
});

// Get user's earned rewards
router.get('/rewards/earned', async (req, res) => {
  try {
    const userId = req.user._id;
    const { completed, visible } = req.query;
    
    const options = {};
    if (completed !== undefined) options.completed = completed === 'true';
    if (visible !== undefined) options.visible = visible === 'true';
    
    const userRewards = await UserReward.getUserRewards(userId, options);
    
    res.json({
      success: true,
      data: userRewards
    });
    
  } catch (error) {
    console.error('❌ Get User Rewards Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user rewards',
      error: error.message
    });
  }
});

// Award a reward to user (internal use or manual awarding)
router.post('/rewards/award', async (req, res) => {
  try {
    const { rewardId, progress } = req.body;
    const userId = req.user._id;
    
    if (!rewardId) {
      return res.status(400).json({
        success: false,
        message: 'Reward ID is required'
      });
    }
    
    // Get the reward
    const reward = await Reward.findById(rewardId);
    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found'
      });
    }
    
    // Check if user already has this reward
    let userReward = await UserReward.findOne({ 
      user: userId, 
      reward: rewardId 
    });
    
    if (!userReward) {
      // Create new user reward
      userReward = new UserReward({
        user: userId,
        reward: rewardId,
        currentProgress: progress || 0,
        maxProgress: reward.isProgressive ? reward.progressSteps?.length || 100 : 1
      });
    } else if (progress !== undefined) {
      // Update progress
      await userReward.updateProgress(progress);
    }
    
    await userReward.save();
    
    // If completed, award the rewards
    if (userReward.isCompleted && !userReward.completedAt) {
      const gameData = await GameData.findOne({ user: userId });
      if (gameData) {
        gameData.coins += reward.rewards.coins || 0;
        gameData.gems += reward.rewards.gems || 0;
        gameData.currentExperience += reward.rewards.experience || 0;
        gameData.totalExperience += reward.rewards.experience || 0;
        
        await gameData.save();
      }
    }
    
    const populatedReward = await UserReward.findById(userReward._id)
      .populate('reward');
    
    res.json({
      success: true,
      data: populatedReward,
      message: userReward.isCompleted ? 'Reward earned!' : 'Progress updated'
    });
    
  } catch (error) {
    console.error('❌ Award Reward Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to award reward',
      error: error.message
    });
  }
});

// Analytics endpoints
router.get('/analytics/weekly-progress', async (req, res) => {
  try {
    const userId = req.user._id;
    const gameData = await GameData.findOne({ user: userId });
    
    if (!gameData) {
      return res.json({
        success: true,
        data: Array.from({ length: 7 }, (_, i) => ({
          day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
          lessons: 0,
          time: 0,
          xp: 0
        }))
      });
    }

    // Generate realistic weekly progress based on user's actual data
    const currentDay = new Date().getDay();
    const totalLessons = gameData.statistics?.totalLessonsCompleted || 0;
    const totalStudyTime = gameData.statistics?.totalStudyTime || 0;
    
    const weeklyData = Array.from({ length: 7 }, (_, i) => {
      const dayName = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i];
      const dayIndex = i + 1; // Monday = 1
      
      // More activity on recent days, less on weekends
      let activityMultiplier = 1;
      if (i === 5 || i === 6) activityMultiplier = 0.6; // Weekend
      if (i <= currentDay) activityMultiplier *= 0.8; // Past days
      if (i === currentDay - 1) activityMultiplier = 1.2; // Yesterday higher
      
      const lessons = Math.floor((totalLessons / 30) * activityMultiplier * (0.5 + Math.random() * 0.5));
      const time = Math.floor((totalStudyTime / 30) * activityMultiplier * (0.5 + Math.random() * 0.5));
      
      return {
        day: dayName,
        lessons: Math.max(0, lessons),
        time: Math.max(0, time),
        xp: lessons * 25 + Math.floor(time / 2)
      };
    });

    res.json({
      success: true,
      data: weeklyData
    });

  } catch (error) {
    console.error('❌ Get Weekly Progress Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get weekly progress',
      error: error.message
    });
  }
});

router.get('/analytics/subject-performance', async (req, res) => {
  try {
    const userId = req.user._id;
    const gameData = await GameData.findOne({ user: userId });
    
    // Generate subject performance data
    const subjects = [
      { name: 'Mathematics', performance: 85, lessons: 12, timeSpent: 360 },
      { name: 'Science', performance: 78, lessons: 8, timeSpent: 240 },
      { name: 'English', performance: 92, lessons: 15, timeSpent: 450 },
      { name: 'History', performance: 71, lessons: 6, timeSpent: 180 },
      { name: 'Geography', performance: 83, lessons: 9, timeSpent: 270 }
    ];

    // Adjust based on user's actual progress if available
    if (gameData?.subjectProgress) {
      subjects.forEach(subject => {
        const userProgress = gameData.subjectProgress[subject.name.toLowerCase()];
        if (userProgress) {
          subject.performance = userProgress.accuracy || subject.performance;
          subject.lessons = userProgress.completedLessons || subject.lessons;
          subject.timeSpent = userProgress.totalTime || subject.timeSpent;
        }
      });
    }

    res.json({
      success: true,
      data: subjects
    });

  } catch (error) {
    console.error('❌ Get Subject Performance Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get subject performance',
      error: error.message
    });
  }
});

router.get('/analytics/learning-stats', async (req, res) => {
  try {
    const userId = req.user._id;
    const gameData = await GameData.findOne({ user: userId });
    
    const stats = {
      totalLessons: gameData?.statistics?.totalLessonsCompleted || 0,
      totalTime: gameData?.statistics?.totalStudyTime || 0,
      averageScore: gameData?.statistics?.averageScore || 0,
      streakDays: gameData?.dailyStreak || 0,
      completionRate: gameData?.statistics?.completionRate || 0,
      subjectsStudied: gameData?.statistics?.subjectsStudied || 0,
      badgesEarned: gameData?.badges?.length || 0,
      currentLevel: gameData?.currentLevel || 1,
      totalExperience: gameData?.totalExperience || 0,
      weeklyGoalProgress: Math.min(100, ((gameData?.weeklyLessonsCompleted || 0) / 10) * 100)
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('❌ Get Learning Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get learning stats',
      error: error.message
    });
  }
});

module.exports = router;
