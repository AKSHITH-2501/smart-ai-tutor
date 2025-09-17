import { questionsAPI } from '../services/api';
import { toast } from 'react-hot-toast';

/**
 * Learning Activity Tracker
 * Utility functions to track user learning activities and award XP
 */

export class LearningTracker {
  
  /**
   * Track topic reading activity
   * @param {string} topicId - The topic being read
   * @param {number} duration - Time spent reading in minutes
   * @param {boolean} completed - Whether the topic was completed
   */
  static async trackTopicReading(topicId, duration, completed = false) {
    try {
      const response = await questionsAPI.trackLearningActivity({
        sessionType: 'reading',
        duration,
        topicId,
        topicCompleted: completed
      });

      if (response.success && response.data.xpEarned > 0) {
        toast.success(`+${response.data.xpEarned} XP earned! 📚`, {
          duration: 2000,
          position: 'top-right'
        });
        
        return response.data;
      }
    } catch (error) {
      console.error('Failed to track topic reading:', error);
    }
    return null;
  }

  /**
   * Track quiz completion
   * @param {string} topicId - The topic of the quiz
   * @param {number} duration - Time spent on quiz in minutes
   * @param {number} score - Quiz score (0-100)
   * @param {number} questionsAnswered - Total questions answered
   * @param {number} correctAnswers - Number of correct answers
   */
  static async trackQuizCompletion(topicId, duration, score, questionsAnswered, correctAnswers) {
    try {
      const response = await questionsAPI.trackLearningActivity({
        sessionType: 'quiz',
        duration,
        topicId,
        score,
        questionsAnswered,
        correctAnswers
      });

      if (response.success && response.data.xpEarned > 0) {
        const message = score >= 80 
          ? `Excellent! +${response.data.xpEarned} XP earned! 🏆`
          : `Good job! +${response.data.xpEarned} XP earned! 🎯`;
          
        toast.success(message, {
          duration: 3000,
          position: 'top-right'
        });
        
        // Check for level up
        if (response.data.newLevel && response.data.newLevel > (localStorage.getItem('userLevel') || 1)) {
          localStorage.setItem('userLevel', response.data.newLevel);
          toast.success(`🎉 Level Up! You reached Level ${response.data.newLevel}!`, {
            duration: 5000,
            position: 'top-center'
          });
        }
        
        return response.data;
      }
    } catch (error) {
      console.error('Failed to track quiz completion:', error);
    }
    return null;
  }

  /**
   * Track practice session
   * @param {string} topicId - The topic being practiced
   * @param {number} duration - Time spent practicing in minutes
   * @param {number} questionsAnswered - Total questions answered
   * @param {number} correctAnswers - Number of correct answers
   */
  static async trackPracticeSession(topicId, duration, questionsAnswered, correctAnswers) {
    try {
      const response = await questionsAPI.trackLearningActivity({
        sessionType: 'practice',
        duration,
        topicId,
        questionsAnswered,
        correctAnswers
      });

      if (response.success && response.data.xpEarned > 0) {
        toast.success(`Practice complete! +${response.data.xpEarned} XP earned! ⚡`, {
          duration: 2000,
          position: 'top-right'
        });
        
        return response.data;
      }
    } catch (error) {
      console.error('Failed to track practice session:', error);
    }
    return null;
  }

  /**
   * Track assessment completion
   * @param {string} topicId - The topic being assessed
   * @param {number} duration - Time spent on assessment in minutes
   * @param {number} score - Assessment score (0-100)
   * @param {number} questionsAnswered - Total questions answered
   * @param {number} correctAnswers - Number of correct answers
   */
  static async trackAssessment(topicId, duration, score, questionsAnswered, correctAnswers) {
    try {
      const response = await questionsAPI.trackLearningActivity({
        sessionType: 'assessment',
        duration,
        topicId,
        score,
        questionsAnswered,
        correctAnswers
      });

      if (response.success && response.data.xpEarned > 0) {
        const message = score >= 90 
          ? `Outstanding! +${response.data.xpEarned} XP earned! 💎`
          : score >= 70
          ? `Well done! +${response.data.xpEarned} XP earned! 🌟`
          : `Keep practicing! +${response.data.xpEarned} XP earned! 📖`;
          
        toast.success(message, {
          duration: 4000,
          position: 'top-right'
        });
        
        return response.data;
      }
    } catch (error) {
      console.error('Failed to track assessment:', error);
    }
    return null;
  }

  /**
   * Start a reading session timer
   * Returns a function to stop the timer and track the session
   */
  static startReadingSession(topicId) {
    const startTime = Date.now();
    
    return {
      stop: async (completed = false) => {
        const duration = Math.round((Date.now() - startTime) / (1000 * 60)); // Convert to minutes
        if (duration > 0) {
          return await LearningTracker.trackTopicReading(topicId, duration, completed);
        }
        return null;
      }
    };
  }

  /**
   * Start a quiz/practice session timer
   * Returns a function to stop the timer and track the session
   */
  static startQuizSession(topicId, sessionType = 'quiz') {
    const startTime = Date.now();
    
    return {
      stop: async (score, questionsAnswered, correctAnswers) => {
        const duration = Math.round((Date.now() - startTime) / (1000 * 60)); // Convert to minutes
        
        if (sessionType === 'quiz' || sessionType === 'assessment') {
          return await LearningTracker.trackQuizCompletion(topicId, duration, score, questionsAnswered, correctAnswers);
        } else {
          return await LearningTracker.trackPracticeSession(topicId, duration, questionsAnswered, correctAnswers);
        }
      }
    };
  }

  /**
   * Get current learning stats for display
   */
  static async getCurrentStats() {
    try {
      const response = await questionsAPI.getLearningStats();
      if (response.success) {
        return response.data;
      }
    } catch (error) {
      console.error('Failed to get learning stats:', error);
    }
    return null;
  }
}

export default LearningTracker;
