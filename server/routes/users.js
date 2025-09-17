const express = require('express');
const User = require('../models/User');
const UserProgress = require('../models/UserProgress');
const GameData = require('../models/GameData');

const router = express.Router();

// Get user profile
router.get('/profile', async (req, res) => {
  try {
    const userId = req.user._id;
    
    const user = await User.findById(userId)
      .populate('selectedCharacter')
      .select('-password');
    
    const gameData = await GameData.findOne({ user: userId })
      .populate('characterCollection.character');

    res.json({
      success: true,
      data: {
        user,
        gameData: {
          level: gameData.currentLevel,
          experience: gameData.currentExperience,
          coins: gameData.coins,
          gems: gameData.gems,
          streaks: {
            daily: gameData.dailyStreak,
            weekly: gameData.weeklyStreak,
            monthly: gameData.monthlyStreak
          },
          characterCollection: gameData.characterCollection
        }
      }
    });

  } catch (error) {
    console.error('❌ Get User Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile',
      error: error.message
    });
  }
});

// Update user profile
router.put('/profile', async (req, res) => {
  try {
    const userId = req.user._id;
    const updates = req.body;

    // Remove sensitive fields that shouldn't be updated via this route
    delete updates.password;
    delete updates.email;
    delete updates.totalPoints;
    delete updates.level;

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });

  } catch (error) {
    console.error('❌ Update Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message
    });
  }
});

// Get user's learning progress overview
router.get('/progress/overview', async (req, res) => {
  try {
    const userId = req.user._id;
    
    const userProgress = await UserProgress.find({ user: userId })
      .populate('lesson', 'title subject difficulty estimatedDuration')
      .sort({ lastAccessedAt: -1 });

    const overview = {
      totalLessons: userProgress.length,
      completedLessons: userProgress.filter(p => 
        p.status === 'completed' || p.status === 'mastered'
      ).length,
      inProgressLessons: userProgress.filter(p => p.status === 'in-progress').length,
      totalStudyTime: userProgress.reduce((sum, p) => sum + (p.timeSpent || 0), 0),
      averageAccuracy: this.calculateAverageAccuracy(userProgress),
      recentLessons: userProgress.slice(0, 5),
      subjectProgress: this.calculateSubjectProgress(userProgress),
      weeklyGoalProgress: this.calculateWeeklyGoalProgress(userProgress, req.user.dailyTimeGoal)
    };

    res.json({
      success: true,
      data: overview
    });

  } catch (error) {
    console.error('❌ Get Progress Overview Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get progress overview',
      error: error.message
    });
  }
});

// Get user's achievements and badges
router.get('/achievements', async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);
    const gameData = await GameData.findOne({ user: userId });

    const achievements = {
      badges: user.badges,
      recentBadges: user.badges.slice(-5),
      totalBadges: user.badges.length,
      badgesByRarity: {
        common: user.badges.filter(b => b.rarity === 'common').length,
        rare: user.badges.filter(b => b.rarity === 'rare').length,
        epic: user.badges.filter(b => b.rarity === 'epic').length,
        legendary: user.badges.filter(b => b.rarity === 'legendary').length
      },
      nextMilestones: this.getNextMilestones(user, gameData)
    };

    res.json({
      success: true,
      data: achievements
    });

  } catch (error) {
    console.error('❌ Get Achievements Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get achievements',
      error: error.message
    });
  }
});

// Update user settings
router.put('/settings', async (req, res) => {
  try {
    const userId = req.user._id;
    const { settings } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { settings } },
      { new: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: {
        settings: user.settings
      }
    });

  } catch (error) {
    console.error('❌ Update Settings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings',
      error: error.message
    });
  }
});

// Helper methods
function calculateAverageAccuracy(userProgress) {
  const progressWithScores = userProgress.filter(p => p.bestScore > 0);
  if (progressWithScores.length === 0) return 0;
  
  const totalAccuracy = progressWithScores.reduce((sum, p) => sum + p.bestScore, 0);
  return Math.round(totalAccuracy / progressWithScores.length);
}

function calculateSubjectProgress(userProgress) {
  const subjects = {};
  
  userProgress.forEach(progress => {
    if (progress.lesson && progress.lesson.subject) {
      const subject = progress.lesson.subject;
      if (!subjects[subject]) {
        subjects[subject] = {
          total: 0,
          completed: 0,
          timeSpent: 0,
          averageScore: 0
        };
      }
      
      subjects[subject].total += 1;
      subjects[subject].timeSpent += progress.timeSpent || 0;
      subjects[subject].averageScore += progress.bestScore || 0;
      
      if (progress.status === 'completed' || progress.status === 'mastered') {
        subjects[subject].completed += 1;
      }
    }
  });

  // Calculate completion rates and averages
  Object.keys(subjects).forEach(subject => {
    const data = subjects[subject];
    data.completionRate = Math.round((data.completed / data.total) * 100);
    data.averageScore = Math.round(data.averageScore / data.total);
  });

  return subjects;
}

function calculateWeeklyGoalProgress(userProgress, dailyGoal) {
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const thisWeekProgress = userProgress.filter(p => 
    p.lastAccessedAt >= oneWeekAgo
  );

  const totalTimeThisWeek = thisWeekProgress.reduce((sum, p) => sum + (p.timeSpent || 0), 0);
  const weeklyGoal = (dailyGoal || 30) * 7; // minutes per week

  return {
    current: totalTimeThisWeek,
    goal: weeklyGoal,
    percentage: Math.round((totalTimeThisWeek / weeklyGoal) * 100),
    onTrack: totalTimeThisWeek >= weeklyGoal
  };
}

function getNextMilestones(user, gameData) {
  const milestones = [];
  
  // Level milestone
  const xpForNextLevel = user.level * 1000;
  const currentXP = user.experience;
  milestones.push({
    type: 'level',
    title: `Reach Level ${user.level + 1}`,
    current: currentXP % 1000,
    target: 1000,
    reward: `${(user.level + 1) * 10} coins + ${Math.floor((user.level + 1) / 5)} gems`
  });

  // Streak milestone
  const nextStreakMilestone = gameData.dailyStreak < 7 ? 7 : 
                             gameData.dailyStreak < 30 ? 30 : 100;
  milestones.push({
    type: 'streak',
    title: `${nextStreakMilestone}-Day Streak`,
    current: gameData.dailyStreak,
    target: nextStreakMilestone,
    reward: 'Special streak badge'
  });

  // Lesson milestone
  const nextLessonMilestone = user.lessonsCompleted < 10 ? 10 : 
                             user.lessonsCompleted < 50 ? 50 : 100;
  milestones.push({
    type: 'lessons',
    title: `Complete ${nextLessonMilestone} Lessons`,
    current: user.lessonsCompleted,
    target: nextLessonMilestone,
    reward: 'New character unlock'
  });

  return milestones;
}

module.exports = router;
