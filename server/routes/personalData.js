const express = require('express');
const router = express.Router();
const PersonalData = require('../models/PersonalData');
const auth = require('../middleware/auth');

// Get user's personal data
router.get('/profile', auth, async (req, res) => {
  try {
    let personalData = await PersonalData.findOne({ userId: req.user.id });
    
    // If no personal data exists, create default profile
    if (!personalData) {
      personalData = new PersonalData({
        userId: req.user.id,
        personalInfo: {},
        education: {},
        learningProfile: {
          goals: [],
          preferredSubjects: []
        },
        gameProgress: {
          level: 1,
          experience: 0,
          coins: 0,
          currentStreak: 0,
          longestStreak: 0,
          badges: [],
          milestones: []
        },
        learningAnalytics: {
          totalStudyTime: 0,
          subjectStats: [],
          studyPatterns: {}
        },
        aiPersonalization: {
          characterPreferences: [],
          teachingStyle: {
            encouragementType: 'supportive',
            explanationDetail: 'detailed',
            feedbackFrequency: 'moderate'
          },
          adaptiveSettings: {
            difficultyAdjustment: 'automatic',
            paceAdjustment: 'normal',
            hintsEnabled: true
          }
        },
        privacy: {
          profileVisibility: 'private',
          shareProgress: false,
          allowAnalytics: true,
          marketingConsent: false
        },
        systemPreferences: {
          theme: 'auto',
          language: 'en',
          notifications: {
            email: true,
            push: true,
            studyReminders: true,
            achievementAlerts: true
          },
          accessibility: {
            screenReader: false,
            highContrast: false,
            largeText: false,
            reducedMotion: false
          }
        }
      });
      
      await personalData.save();
    }
    
    res.json(personalData);
  } catch (error) {
    console.error('Error fetching personal data:', error);
    res.status(500).json({ error: 'Failed to fetch personal data' });
  }
});

// Update personal information
router.put('/profile/personal', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOneAndUpdate(
      { userId: req.user.id },
      { 
        $set: { 
          personalInfo: req.body,
          updatedAt: new Date()
        }
      },
      { new: true, upsert: true }
    );
    
    res.json(personalData);
  } catch (error) {
    console.error('Error updating personal info:', error);
    res.status(500).json({ error: 'Failed to update personal information' });
  }
});

// Update education background
router.put('/profile/education', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOneAndUpdate(
      { userId: req.user.id },
      { 
        $set: { 
          education: req.body,
          updatedAt: new Date()
        }
      },
      { new: true, upsert: true }
    );
    
    res.json(personalData);
  } catch (error) {
    console.error('Error updating education:', error);
    res.status(500).json({ error: 'Failed to update education information' });
  }
});

// Update learning profile & goals
router.put('/profile/learning', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOneAndUpdate(
      { userId: req.user.id },
      { 
        $set: { 
          learningProfile: req.body,
          updatedAt: new Date()
        }
      },
      { new: true, upsert: true }
    );
    
    res.json(personalData);
  } catch (error) {
    console.error('Error updating learning profile:', error);
    res.status(500).json({ error: 'Failed to update learning profile' });
  }
});

// Update AI personalization settings
router.put('/profile/ai', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOneAndUpdate(
      { userId: req.user.id },
      { 
        $set: { 
          aiPersonalization: req.body,
          updatedAt: new Date()
        }
      },
      { new: true, upsert: true }
    );
    
    res.json(personalData);
  } catch (error) {
    console.error('Error updating AI settings:', error);
    res.status(500).json({ error: 'Failed to update AI personalization' });
  }
});

// Update system preferences
router.put('/profile/preferences', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOneAndUpdate(
      { userId: req.user.id },
      { 
        $set: { 
          systemPreferences: req.body,
          updatedAt: new Date()
        }
      },
      { new: true, upsert: true }
    );
    
    res.json(personalData);
  } catch (error) {
    console.error('Error updating preferences:', error);
    res.status(500).json({ error: 'Failed to update system preferences' });
  }
});

// Update privacy settings
router.put('/profile/privacy', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOneAndUpdate(
      { userId: req.user.id },
      { 
        $set: { 
          privacy: req.body,
          updatedAt: new Date()
        }
      },
      { new: true, upsert: true }
    );
    
    res.json(personalData);
  } catch (error) {
    console.error('Error updating privacy settings:', error);
    res.status(500).json({ error: 'Failed to update privacy settings' });
  }
});

// Get game progress & stats
router.get('/game-progress', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOne({ userId: req.user.id });
    
    if (!personalData) {
      return res.status(404).json({ error: 'Personal data not found' });
    }
    
    const gameData = {
      ...personalData.gameProgress,
      accuracyPercentage: personalData.accuracyPercentage,
      xpForNextLevel: personalData.xpForNextLevel,
      levelProgress: personalData.levelProgress
    };
    
    res.json(gameData);
  } catch (error) {
    console.error('Error fetching game progress:', error);
    res.status(500).json({ error: 'Failed to fetch game progress' });
  }
});

// Add XP and update game progress
router.post('/game-progress/xp', auth, async (req, res) => {
  try {
    const { points, source } = req.body;
    
    if (!points || points < 0) {
      return res.status(400).json({ error: 'Valid points amount required' });
    }
    
    const personalData = await PersonalData.findOne({ userId: req.user.id });
    
    if (!personalData) {
      return res.status(404).json({ error: 'Personal data not found' });
    }
    
    const result = personalData.addExperience(points);
    personalData.gameProgress.coins += Math.floor(points / 10); // Award coins
    
    // Update streak if it's a new day
    personalData.updateDailyStreak();
    
    await personalData.save();
    
    res.json({
      success: true,
      pointsAdded: points,
      coinsAwarded: Math.floor(points / 10),
      ...result,
      currentXP: personalData.gameProgress.experience,
      currentCoins: personalData.gameProgress.coins,
      currentStreak: personalData.gameProgress.currentStreak
    });
  } catch (error) {
    console.error('Error adding XP:', error);
    res.status(500).json({ error: 'Failed to add XP' });
  }
});

// Update learning analytics
router.post('/analytics/update', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOne({ userId: req.user.id });
    
    if (!personalData) {
      return res.status(404).json({ error: 'Personal data not found' });
    }
    
    personalData.updateLearningStats(req.body);
    await personalData.save();
    
    res.json({
      success: true,
      analytics: personalData.learningAnalytics
    });
  } catch (error) {
    console.error('Error updating analytics:', error);
    res.status(500).json({ error: 'Failed to update analytics' });
  }
});

// Add badge achievement
router.post('/badges/add', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOne({ userId: req.user.id });
    
    if (!personalData) {
      return res.status(404).json({ error: 'Personal data not found' });
    }
    
    const added = personalData.addBadge(req.body);
    
    if (added) {
      await personalData.save();
      res.json({
        success: true,
        message: 'Badge added successfully',
        badges: personalData.gameProgress.badges
      });
    } else {
      res.json({
        success: false,
        message: 'Badge already exists',
        badges: personalData.gameProgress.badges
      });
    }
  } catch (error) {
    console.error('Error adding badge:', error);
    res.status(500).json({ error: 'Failed to add badge' });
  }
});

// Get detailed learning analytics
router.get('/analytics/detailed', auth, async (req, res) => {
  try {
    const personalData = await PersonalData.findOne({ userId: req.user.id });
    
    if (!personalData) {
      return res.status(404).json({ error: 'Personal data not found' });
    }
    
    const analytics = {
      ...personalData.learningAnalytics,
      accuracyPercentage: personalData.accuracyPercentage,
      gameProgress: personalData.gameProgress,
      studyGoals: personalData.learningProfile.studySchedule
    };
    
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching detailed analytics:', error);
    res.status(500).json({ error: 'Failed to fetch detailed analytics' });
  }
});

// Get leaderboard data (if sharing is enabled)
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const leaderboard = await PersonalData.find({
      'privacy.shareProgress': true
    })
    .select('personalInfo.displayName gameProgress.level gameProgress.experience gameProgress.currentStreak learningAnalytics.totalStudyTime')
    .sort({ 'gameProgress.experience': -1 })
    .limit(20);
    
    res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// Delete personal data (GDPR compliance)
router.delete('/profile', auth, async (req, res) => {
  try {
    const result = await PersonalData.findOneAndDelete({ userId: req.user.id });
    
    if (!result) {
      return res.status(404).json({ error: 'Personal data not found' });
    }
    
    res.json({ success: true, message: 'Personal data deleted successfully' });
  } catch (error) {
    console.error('Error deleting personal data:', error);
    res.status(500).json({ error: 'Failed to delete personal data' });
  }
});

module.exports = router;
