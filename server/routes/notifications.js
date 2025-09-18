const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const microInterventionService = require('../services/microInterventionService');

// Get active notifications for user
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Get real-time notifications from micro-intervention service
    const notifications = await microInterventionService.getActiveNotifications(userId);
    
    res.json({
      success: true,
      notifications,
      count: notifications.length
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
      error: error.message
    });
  }
});

// Mark notification as read
router.put('/:notificationId/read', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { notificationId } = req.params;
    
    const result = await microInterventionService.markNotificationAsRead(userId, notificationId);
    
    res.json({
      success: true,
      message: 'Notification marked as read',
      data: result
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read',
      error: error.message
    });
  }
});

// Dismiss notification
router.delete('/:notificationId', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { notificationId } = req.params;
    
    const result = await microInterventionService.dismissNotification(userId, notificationId);
    
    res.json({
      success: true,
      message: 'Notification dismissed',
      data: result
    });
  } catch (error) {
    console.error('Error dismissing notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to dismiss notification',
      error: error.message
    });
  }
});

// Get notification preferences
router.get('/preferences', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const preferences = await microInterventionService.getNotificationPreferences(userId);
    
    res.json({
      success: true,
      preferences
    });
  } catch (error) {
    console.error('Error fetching notification preferences:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification preferences',
      error: error.message
    });
  }
});

// Update notification preferences
router.put('/preferences', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { preferences } = req.body;
    
    const updated = await microInterventionService.updateNotificationPreferences(userId, preferences);
    
    res.json({
      success: true,
      message: 'Notification preferences updated',
      preferences: updated
    });
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notification preferences',
      error: error.message
    });
  }
});

// Trigger immediate performance check (for testing)
router.post('/check-performance', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const notifications = await microInterventionService.checkPerformanceAndNotify(userId);
    
    res.json({
      success: true,
      message: 'Performance check completed',
      notifications
    });
  } catch (error) {
    console.error('Error during performance check:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform performance check',
      error: error.message
    });
  }
});

// Get notification history
router.get('/history', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    
    const history = await microInterventionService.getNotificationHistory(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      startDate,
      endDate
    });
    
    res.json({
      success: true,
      history,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: history.length
      }
    });
  } catch (error) {
    console.error('Error fetching notification history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification history',
      error: error.message
    });
  }
});

module.exports = router;
