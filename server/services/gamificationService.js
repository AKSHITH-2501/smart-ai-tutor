const GameData = require('../models/GameData');
const User = require('../models/User');

class GamificationService {
  constructor() {
    // Experience points for different actions
    this.pointSystem = {
      lessonComplete: 100,
      quizPerfect: 150,
      quizGood: 100,
      quizPass: 50,
      dailyLogin: 25,
      streakBonus: 50,
      firstTimeBonus: 200,
      helpingOther: 75,
      characterInteraction: 10
    };

    // Badge definitions
    this.badges = {
      // Streak Badges
      streak_3: { name: "3-Day Streak", icon: "🔥", description: "Study for 3 days in a row", rarity: "common" },
      streak_7: { name: "Week Warrior", icon: "⚡", description: "Study for 7 days in a row", rarity: "rare" },
      streak_30: { name: "Month Master", icon: "👑", description: "Study for 30 days in a row", rarity: "epic" },
      streak_100: { name: "Century Scholar", icon: "💎", description: "Study for 100 days in a row", rarity: "legendary" },
      
      // Subject Mastery
      math_master: { name: "Math Master", icon: "🧮", description: "Complete 10 math lessons", rarity: "rare" },
      science_whiz: { name: "Science Whiz", icon: "🔬", description: "Complete 10 science lessons", rarity: "rare" },
      english_expert: { name: "English Expert", icon: "📚", description: "Complete 10 English lessons", rarity: "rare" },
      
      // Achievement Badges
      first_lesson: { name: "First Steps", icon: "👶", description: "Complete your first lesson", rarity: "common" },
      speed_learner: { name: "Speed Learner", icon: "💨", description: "Complete a lesson in under 10 minutes", rarity: "rare" },
      perfectionist: { name: "Perfectionist", icon: "💯", description: "Get 100% on 5 quizzes", rarity: "epic" },
      night_owl: { name: "Night Owl", icon: "🦉", description: "Study after 10 PM", rarity: "common" },
      early_bird: { name: "Early Bird", icon: "🐦", description: "Study before 7 AM", rarity: "common" },
      
      // Social Badges
      friend_maker: { name: "Friend Maker", icon: "👫", description: "Add 5 friends", rarity: "common" },
      mentor: { name: "Mentor", icon: "🎓", description: "Help 10 other students", rarity: "epic" },
      
      // Character Bonds
      character_bond_1: { name: "New Friend", icon: "💝", description: "Reach bond level 25 with any character", rarity: "common" },
      character_bond_2: { name: "Best Friends", icon: "💖", description: "Reach bond level 50 with any character", rarity: "rare" },
      character_bond_3: { name: "Soulmates", icon: "💕", description: "Reach bond level 100 with any character", rarity: "legendary" },
      
      // Special Achievements
      comeback_kid: { name: "Comeback Kid", icon: "🔄", description: "Continue streak after breaking it", rarity: "rare" },
      explorer: { name: "Explorer", icon: "🗺️", description: "Try all subjects", rarity: "epic" },
      collector: { name: "Collector", icon: "🎭", description: "Unlock 5 different characters", rarity: "epic" }
    };

    // Daily challenges pool
    this.challengeTemplates = [
      {
        id: 'daily_lessons',
        title: 'Daily Learner',
        description: 'Complete 3 lessons today',
        type: 'lessons',
        target: 3,
        reward: { coins: 50, experience: 75 }
      },
      {
        id: 'accuracy_master',
        title: 'Accuracy Master',
        description: 'Get 90% accuracy on any quiz',
        type: 'accuracy',
        target: 90,
        reward: { coins: 100, experience: 100 }
      },
      {
        id: 'time_challenge',
        title: 'Speed Runner',
        description: 'Study for 30 minutes today',
        type: 'time',
        target: 30,
        reward: { coins: 75, gems: 1 }
      },
      {
        id: 'subject_explorer',
        title: 'Subject Explorer',
        description: 'Study 2 different subjects today',
        type: 'subjects',
        target: 2,
        reward: { coins: 60, experience: 50 }
      }
    ];
  }

  /**
   * Award points and handle level progression
   */
  async awardPoints(userId, action, metadata = {}) {
    try {
      const user = await User.findById(userId);
      const gameData = await GameData.findOne({ user: userId });
      
      if (!user || !gameData) {
        throw new Error('User or game data not found');
      }

      const points = this.calculatePoints(action, metadata);
      const levelResult = user.addExperience(points);
      
      // Update game data
      gameData.totalExperience += points;
      gameData.currentExperience += points;
      
      if (levelResult.leveledUp) {
        gameData.currentLevel = levelResult.newLevel;
        
        // Award level up bonus
        gameData.coins += levelResult.newLevel * 10;
        gameData.gems += Math.floor(levelResult.newLevel / 5);
      }

      await user.save();
      await gameData.save();

      return {
        pointsAwarded: points,
        leveledUp: levelResult.leveledUp,
        newLevel: levelResult.newLevel || user.level,
        totalPoints: user.totalPoints,
        newRewards: levelResult.leveledUp ? {
          coins: levelResult.newLevel * 10,
          gems: Math.floor(levelResult.newLevel / 5)
        } : null
      };

    } catch (error) {
      console.error('❌ Error awarding points:', error);
      throw error;
    }
  }

  /**
   * Check and award badges based on user activity
   */
  async checkAndAwardBadges(userId, action, metadata = {}) {
    try {
      const user = await User.findById(userId);
      const gameData = await GameData.findOne({ user: userId });
      
      const newBadges = [];

      // Check streak badges
      if (action === 'daily_login') {
        const streakBadges = this.checkStreakBadges(gameData.dailyStreak, user.badges);
        newBadges.push(...streakBadges);
      }

      // Check lesson completion badges
      if (action === 'lesson_complete') {
        const lessonBadges = this.checkLessonBadges(metadata.subject, user.lessonsCompleted, user.badges);
        newBadges.push(...lessonBadges);
      }

      // Check quiz performance badges
      if (action === 'quiz_complete') {
        const quizBadges = this.checkQuizBadges(metadata.score, metadata.timeSpent, user.badges);
        newBadges.push(...quizBadges);
      }

      // Award new badges
      for (const badge of newBadges) {
        const awarded = gameData.awardBadge(badge);
        if (awarded) {
          user.badges.push({
            badgeId: badge.id,
            name: badge.name,
            icon: badge.icon,
            description: badge.description,
            rarity: badge.rarity,
            earnedAt: new Date()
          });
        }
      }

      await user.save();
      await gameData.save();

      return newBadges;

    } catch (error) {
      console.error('❌ Error checking badges:', error);
      return [];
    }
  }

  /**
   * Generate daily challenges for user
   */
  async generateDailyChallenges(userId) {
    try {
      const gameData = await GameData.findOne({ user: userId });
      const today = new Date().toDateString();
      
      // Check if challenges already exist for today
      const existingChallenges = gameData.dailyChallenges.filter(c => 
        new Date(c.assignedAt).toDateString() === today
      );
      
      if (existingChallenges.length > 0) {
        return existingChallenges;
      }

      // Generate 3 random challenges for today
      const selectedChallenges = this.selectRandomChallenges(3);
      const newChallenges = selectedChallenges.map(template => ({
        id: template.id + '_' + Date.now(),
        title: template.title,
        description: template.description,
        type: template.type,
        target: template.target,
        current: 0,
        reward: template.reward,
        completed: false,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        assignedAt: new Date()
      }));

      gameData.dailyChallenges.push(...newChallenges);
      await gameData.save();

      return newChallenges;

    } catch (error) {
      console.error('❌ Error generating daily challenges:', error);
      return [];
    }
  }

  /**
   * Update leaderboard rankings
   */
  async updateLeaderboards(userId) {
    try {
      // Get all users sorted by total points
      const globalRankings = await User.find({})
        .sort({ totalPoints: -1 })
        .select('_id totalPoints')
        .lean();

      // Find user's rank
      const userRank = globalRankings.findIndex(u => u._id.toString() === userId.toString()) + 1;

      // Update user's game data
      await GameData.updateOne(
        { user: userId },
        { 
          'leaderboardStats.globalRank': userRank,
          'leaderboardStats.weeklyRank': await this.calculateWeeklyRank(userId),
          'leaderboardStats.monthlyRank': await this.calculateMonthlyRank(userId)
        }
      );

      return {
        globalRank: userRank,
        totalUsers: globalRankings.length
      };

    } catch (error) {
      console.error('❌ Error updating leaderboards:', error);
      return null;
    }
  }

  // Helper Methods
  calculatePoints(action, metadata) {
    let basePoints = this.pointSystem[action] || 0;
    
    // Apply multipliers based on performance
    if (action === 'quizComplete' && metadata.score) {
      if (metadata.score === 100) return this.pointSystem.quizPerfect;
      if (metadata.score >= 80) return this.pointSystem.quizGood;
      if (metadata.score >= 60) return this.pointSystem.quizPass;
    }
    
    // Streak bonus
    if (metadata.streakDay && metadata.streakDay > 1) {
      basePoints += Math.floor(metadata.streakDay / 7) * this.pointSystem.streakBonus;
    }
    
    return basePoints;
  }

  selectRandomChallenges(count) {
    const shuffled = [...this.challengeTemplates].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  checkStreakBadges(currentStreak, userBadges) {
    const newBadges = [];
    const existingBadgeIds = userBadges.map(b => b.badgeId);
    
    if (currentStreak >= 3 && !existingBadgeIds.includes('streak_3')) {
      newBadges.push({ id: 'streak_3', ...this.badges.streak_3 });
    }
    if (currentStreak >= 7 && !existingBadgeIds.includes('streak_7')) {
      newBadges.push({ id: 'streak_7', ...this.badges.streak_7 });
    }
    if (currentStreak >= 30 && !existingBadgeIds.includes('streak_30')) {
      newBadges.push({ id: 'streak_30', ...this.badges.streak_30 });
    }
    if (currentStreak >= 100 && !existingBadgeIds.includes('streak_100')) {
      newBadges.push({ id: 'streak_100', ...this.badges.streak_100 });
    }
    
    return newBadges;
  }

  checkLessonBadges(subject, totalLessons, userBadges) {
    const newBadges = [];
    const existingBadgeIds = userBadges.map(b => b.badgeId);
    
    // First lesson badge
    if (totalLessons === 1 && !existingBadgeIds.includes('first_lesson')) {
      newBadges.push({ id: 'first_lesson', ...this.badges.first_lesson });
    }
    
    // Subject-specific badges (need to track per subject)
    const subjectBadgeMap = {
      mathematics: 'math_master',
      science: 'science_whiz',
      english: 'english_expert'
    };
    
    if (subjectBadgeMap[subject] && !existingBadgeIds.includes(subjectBadgeMap[subject])) {
      // This would need more complex logic to track lessons per subject
      // For now, simplified to total lessons
      if (totalLessons >= 10) {
        newBadges.push({ id: subjectBadgeMap[subject], ...this.badges[subjectBadgeMap[subject]] });
      }
    }
    
    return newBadges;
  }

  checkQuizBadges(score, timeSpent, userBadges) {
    const newBadges = [];
    const existingBadgeIds = userBadges.map(b => b.badgeId);
    
    // Speed learner badge
    if (timeSpent && timeSpent < 10 && !existingBadgeIds.includes('speed_learner')) {
      newBadges.push({ id: 'speed_learner', ...this.badges.speed_learner });
    }
    
    // Perfectionist badge (would need to track perfect scores)
    if (score === 100 && !existingBadgeIds.includes('perfectionist')) {
      // Simplified - would need to track multiple perfect scores
      newBadges.push({ id: 'perfectionist', ...this.badges.perfectionist });
    }
    
    return newBadges;
  }

  checkBondBadges(bondLevel) {
    const badges = [];
    
    if (bondLevel >= 25) {
      badges.push({ id: 'character_bond_1', ...this.badges.character_bond_1 });
    }
    if (bondLevel >= 50) {
      badges.push({ id: 'character_bond_2', ...this.badges.character_bond_2 });
    }
    if (bondLevel >= 100) {
      badges.push({ id: 'character_bond_3', ...this.badges.character_bond_3 });
    }
    
    return badges;
  }

  calculateBondIncrease(interactionType) {
    const bondValues = {
      message: 2,
      correct_answer: 5,
      help_request: 3,
      lesson_complete: 10,
      daily_chat: 1
    };
    
    return bondValues[interactionType] || 1;
  }

  async calculateWeeklyRank(userId) {
    // Get users' points earned this week
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    // This would require tracking weekly points - simplified for now
    return Math.floor(Math.random() * 100) + 1;
  }

  async calculateMonthlyRank(userId) {
    // Get users' points earned this month
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    // This would require tracking monthly points - simplified for now
    return Math.floor(Math.random() * 100) + 1;
  }

  /**
   * Get user's current game status
   */
  async getUserGameStatus(userId) {
    try {
      const user = await User.findById(userId);
      const gameData = await GameData.findOne({ user: userId }).populate('characterCollection.character');
      
      if (!gameData) {
        // Create initial game data for new user
        const newGameData = new GameData({
          user: userId,
          currentLevel: 1,
          coins: 100,
          gems: 5
        });
        await newGameData.save();
        return this.formatGameStatus(user, newGameData);
      }

      return this.formatGameStatus(user, gameData);

    } catch (error) {
      console.error('❌ Error getting game status:', error);
      throw error;
    }
  }

  formatGameStatus(user, gameData) {
    return {
      level: gameData.currentLevel,
      experience: gameData.currentExperience,
      experienceForNextLevel: gameData.currentLevel * 1000,
      levelProgress: ((gameData.currentExperience % 1000) / 1000) * 100,
      totalPoints: user.totalPoints,
      currency: {
        coins: gameData.coins,
        gems: gameData.gems
      },
      streaks: {
        daily: gameData.dailyStreak,
        weekly: gameData.weeklyStreak,
        monthly: gameData.monthlyStreak
      },
      badges: user.badges.length,
      characters: gameData.characterCollection.length,
      leaderboard: gameData.leaderboardStats,
      dailyChallenges: gameData.dailyChallenges.filter(c => 
        new Date(c.assignedAt).toDateString() === new Date().toDateString()
      )
    };
  }

  /**
   * Process daily login and update streaks
   */
  async processDailyLogin(userId) {
    try {
      const user = await User.findById(userId);
      const gameData = await GameData.findOne({ user: userId });
      
      const today = new Date();
      const lastLogin = gameData.lastLoginDate;
      
      if (!lastLogin || lastLogin.toDateString() !== today.toDateString()) {
        // Update streak
        const newStreak = user.updateStreak();
        gameData.dailyStreak = newStreak;
        gameData.lastLoginDate = today;
        
        // Award daily login points
        const pointResult = await this.awardPoints(userId, 'dailyLogin', { streakDay: newStreak });
        
        // Check for streak badges
        const badges = await this.checkAndAwardBadges(userId, 'daily_login');
        
        // Generate daily challenges
        const challenges = await this.generateDailyChallenges(userId);
        
        await user.save();
        await gameData.save();

        return {
          newStreak,
          pointsAwarded: pointResult.pointsAwarded,
          newBadges: badges,
          dailyChallenges: challenges,
          leveledUp: pointResult.leveledUp
        };
      }

      return { alreadyLoggedToday: true };

    } catch (error) {
      console.error('❌ Error processing daily login:', error);
      throw error;
    }
  }
}

module.exports = new GamificationService();
