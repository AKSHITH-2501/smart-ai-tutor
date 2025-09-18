const MicroInterventionService = require('./microInterventionService');
const RiskAssessmentService = require('./riskAssessmentService');

class RealtimeMonitoringService {
  constructor() {
    this.activeMonitoringSessions = new Map();
    this.monitoringIntervals = new Map();
  }

  /**
   * 🔄 Start Real-Time Monitoring for User
   */
  async startMonitoring(userId, options = {}) {
    try {
      const {
        frequency = 'medium', // low: 6h, medium: 3h, high: 1h, critical: 30min
        enableAlerts = true,
        autoExecuteInterventions = false
      } = options;

      // Stop existing monitoring if any
      this.stopMonitoring(userId);

      console.log(`🔄 Starting real-time monitoring for user ${userId} with frequency: ${frequency}`);

      // Initial monitoring check
      const initialCheck = await this.performMonitoringCheck(userId, { enableAlerts, autoExecuteInterventions });

      // Set up recurring monitoring
      const intervalMinutes = this.getMonitoringInterval(frequency);
      const intervalId = setInterval(async () => {
        try {
          await this.performMonitoringCheck(userId, { enableAlerts, autoExecuteInterventions });
        } catch (error) {
          console.error(`❌ Monitoring check failed for user ${userId}:`, error);
        }
      }, intervalMinutes * 60 * 1000);

      // Store monitoring session
      this.activeMonitoringSessions.set(userId, {
        startedAt: new Date(),
        frequency,
        options: { enableAlerts, autoExecuteInterventions },
        lastCheck: new Date(),
        checksPerformed: 1,
        interventionsTriggered: initialCheck.interventionsTriggered || 0
      });

      this.monitoringIntervals.set(userId, intervalId);

      return {
        userId,
        monitoringStarted: true,
        frequency,
        nextCheckIn: intervalMinutes,
        initialCheck
      };

    } catch (error) {
      console.error('❌ Start Monitoring Error:', error);
      throw new Error('Failed to start real-time monitoring');
    }
  }

  /**
   * ⏹️ Stop Real-Time Monitoring for User
   */
  stopMonitoring(userId) {
    try {
      // Clear interval
      const intervalId = this.monitoringIntervals.get(userId);
      if (intervalId) {
        clearInterval(intervalId);
        this.monitoringIntervals.delete(userId);
      }

      // Get session stats before removing
      const session = this.activeMonitoringSessions.get(userId);
      this.activeMonitoringSessions.delete(userId);

      console.log(`⏹️ Stopped monitoring for user ${userId}`);

      return {
        userId,
        monitoringStopped: true,
        session: session || null
      };

    } catch (error) {
      console.error('❌ Stop Monitoring Error:', error);
      throw new Error('Failed to stop monitoring');
    }
  }

  /**
   * 🔍 Perform Single Monitoring Check
   */
  async performMonitoringCheck(userId, options = {}) {
    try {
      const { enableAlerts = true, autoExecuteInterventions = false } = options;

      console.log(`🔍 Performing monitoring check for user ${userId}`);

      // Perform comprehensive monitoring
      const monitoringResult = await MicroInterventionService.performRealtimeMonitoring(userId);

      // Update session stats
      const session = this.activeMonitoringSessions.get(userId);
      if (session) {
        session.lastCheck = new Date();
        session.checksPerformed = (session.checksPerformed || 0) + 1;
        session.interventionsTriggered = (session.interventionsTriggered || 0) + monitoringResult.interventionsTriggered;
      }

      // Handle alerts if enabled
      if (enableAlerts && monitoringResult.interventions.length > 0) {
        await this.handleRealTimeAlerts(userId, monitoringResult.interventions);
      }

      // Auto-execute interventions if enabled
      if (autoExecuteInterventions) {
        await this.autoExecuteUrgentInterventions(userId, monitoringResult.interventions);
      }

      return monitoringResult;

    } catch (error) {
      console.error('❌ Monitoring Check Error:', error);
      throw new Error('Failed to perform monitoring check');
    }
  }

  /**
   * 📊 Get Monitoring Status
   */
  getMonitoringStatus(userId) {
    const session = this.activeMonitoringSessions.get(userId);
    const isActive = this.monitoringIntervals.has(userId);

    if (!session || !isActive) {
      return {
        userId,
        isActive: false,
        message: 'No active monitoring session'
      };
    }

    const now = new Date();
    const sessionDuration = Math.round((now - session.startedAt) / (1000 * 60)); // minutes
    const timeSinceLastCheck = Math.round((now - session.lastCheck) / (1000 * 60)); // minutes

    return {
      userId,
      isActive: true,
      session: {
        ...session,
        sessionDurationMinutes: sessionDuration,
        timeSinceLastCheckMinutes: timeSinceLastCheck
      }
    };
  }

  /**
   * 📋 Get All Active Monitoring Sessions
   */
  getAllActiveSessions() {
    const activeSessions = [];
    
    for (const [userId] of this.activeMonitoringSessions) {
      activeSessions.push(this.getMonitoringStatus(userId));
    }

    return {
      totalActiveSessions: activeSessions.length,
      sessions: activeSessions
    };
  }

  /**
   * 🚨 Handle Real-Time Alerts
   */
  async handleRealTimeAlerts(userId, interventions) {
    try {
      const urgentInterventions = interventions.filter(intervention => 
        intervention.priority === 'critical' || intervention.priority === 'urgent'
      );

      if (urgentInterventions.length > 0) {
        console.log(`🚨 Urgent alerts triggered for user ${userId}:`, urgentInterventions.length);

        // In a real application, you would:
        // - Send push notifications
        // - Send emails
        // - Update real-time dashboard
        // - Log to analytics system
        // - Trigger webhook notifications

        // For now, we'll just log the alerts
        for (const intervention of urgentInterventions) {
          console.log(`🚨 ALERT [${intervention.priority.toUpperCase()}]: ${intervention.title} - ${intervention.message}`);
        }

        return {
          alertsSent: urgentInterventions.length,
          interventions: urgentInterventions
        };
      }

      return { alertsSent: 0 };

    } catch (error) {
      console.error('❌ Real-Time Alerts Error:', error);
      throw new Error('Failed to handle real-time alerts');
    }
  }

  /**
   * ⚡ Auto-Execute Urgent Interventions
   */
  async autoExecuteUrgentInterventions(userId, interventions) {
    try {
      const criticalInterventions = interventions.filter(intervention => 
        intervention.priority === 'critical' && intervention.urgency === 'immediate'
      );

      if (criticalInterventions.length > 0) {
        console.log(`⚡ Auto-executing ${criticalInterventions.length} critical interventions for user ${userId}`);

        // In a real application, you might:
        // - Automatically reschedule assignments
        // - Block distracting websites
        // - Send emergency contacts notifications
        // - Schedule urgent tutoring sessions
        // - Adjust study schedules automatically

        for (const intervention of criticalInterventions) {
          console.log(`⚡ AUTO-EXECUTING: ${intervention.title}`);
          
          // Simulate execution delay
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        return {
          autoExecuted: criticalInterventions.length,
          interventions: criticalInterventions
        };
      }

      return { autoExecuted: 0 };

    } catch (error) {
      console.error('❌ Auto-Execute Error:', error);
      throw new Error('Failed to auto-execute interventions');
    }
  }

  /**
   * 🎯 Adaptive Monitoring
   * Adjusts monitoring frequency based on risk level
   */
  async adaptMonitoringFrequency(userId) {
    try {
      const riskAssessment = await RiskAssessmentService.assessAcademicRisk(userId);
      const currentSession = this.activeMonitoringSessions.get(userId);

      if (!currentSession) {
        return { message: 'No active monitoring session to adapt' };
      }

      const riskLevel = riskAssessment.overallRisk.level;
      let newFrequency = currentSession.frequency;

      // Adapt frequency based on risk level
      switch (riskLevel) {
        case 'critical':
          newFrequency = 'critical'; // 30 minutes
          break;
        case 'high':
          newFrequency = 'high'; // 1 hour
          break;
        case 'medium':
          newFrequency = 'medium'; // 3 hours
          break;
        case 'low':
          newFrequency = 'low'; // 6 hours
          break;
      }

      // If frequency needs to change, restart monitoring with new frequency
      if (newFrequency !== currentSession.frequency) {
        console.log(`🎯 Adapting monitoring frequency for user ${userId}: ${currentSession.frequency} → ${newFrequency}`);
        
        const options = currentSession.options;
        await this.stopMonitoring(userId);
        await this.startMonitoring(userId, { ...options, frequency: newFrequency });

        return {
          userId,
          adapted: true,
          oldFrequency: currentSession.frequency,
          newFrequency,
          reason: `Risk level: ${riskLevel}`
        };
      }

      return {
        userId,
        adapted: false,
        currentFrequency: newFrequency,
        riskLevel
      };

    } catch (error) {
      console.error('❌ Adaptive Monitoring Error:', error);
      throw new Error('Failed to adapt monitoring frequency');
    }
  }

  /**
   * 📊 Get Monitoring Analytics
   */
  getMonitoringAnalytics() {
    const sessions = Array.from(this.activeMonitoringSessions.entries());
    const now = new Date();

    const analytics = {
      totalActiveSessions: sessions.length,
      frequencyDistribution: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0
      },
      totalChecksPerformed: 0,
      totalInterventionsTriggered: 0,
      averageSessionDuration: 0,
      oldestSession: null,
      newestSession: null
    };

    if (sessions.length === 0) {
      return analytics;
    }

    let totalSessionDuration = 0;
    let oldestStartTime = now;
    let newestStartTime = new Date(0);

    sessions.forEach(([userId, session]) => {
      // Frequency distribution
      analytics.frequencyDistribution[session.frequency]++;

      // Totals
      analytics.totalChecksPerformed += session.checksPerformed || 0;
      analytics.totalInterventionsTriggered += session.interventionsTriggered || 0;

      // Session duration
      const sessionDuration = now - session.startedAt;
      totalSessionDuration += sessionDuration;

      // Oldest/newest sessions
      if (session.startedAt < oldestStartTime) {
        oldestStartTime = session.startedAt;
        analytics.oldestSession = { userId, startedAt: session.startedAt };
      }

      if (session.startedAt > newestStartTime) {
        newestStartTime = session.startedAt;
        analytics.newestSession = { userId, startedAt: session.startedAt };
      }
    });

    analytics.averageSessionDuration = Math.round(totalSessionDuration / sessions.length / (1000 * 60)); // minutes

    return analytics;
  }

  // Helper Methods

  getMonitoringInterval(frequency) {
    const intervals = {
      'critical': 30,   // 30 minutes
      'high': 60,       // 1 hour
      'medium': 180,    // 3 hours
      'low': 360        // 6 hours
    };
    return intervals[frequency] || 180;
  }

  /**
   * 🧹 Cleanup Monitoring Service
   * Clean up all monitoring sessions (call on server shutdown)
   */
  cleanup() {
    console.log('🧹 Cleaning up real-time monitoring service...');
    
    // Stop all monitoring sessions
    for (const userId of this.activeMonitoringSessions.keys()) {
      this.stopMonitoring(userId);
    }

    console.log('✅ Real-time monitoring service cleanup completed');
  }
}

// Create singleton instance
const realtimeMonitoringService = new RealtimeMonitoringService();

// Cleanup on process termination
process.on('SIGTERM', () => {
  realtimeMonitoringService.cleanup();
});

process.on('SIGINT', () => {
  realtimeMonitoringService.cleanup();
});

module.exports = realtimeMonitoringService;
