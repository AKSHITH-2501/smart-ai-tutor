import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  ClockIcon,
  BookOpenIcon,
  ChartBarIcon,
  TrophyIcon,
  FireIcon,
  CheckCircleIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import { studySessionAPI } from '../../services/api';
import { useTheme } from '../../contexts/ThemeContext_new';

const StudySessionTracker = ({ userId, onSessionComplete, compact = false }) => {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [time, setTime] = useState(0);
  const [sessionData, setSessionData] = useState({
    subject: '',
    goal: '',
    notes: '',
    startTime: null,
    breaks: []
  });
  const [todayStats, setTodayStats] = useState({
    totalTime: 0,
    sessionsCompleted: 0,
    streak: 0,
    topSubjects: []
  });
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState({
    focusTime: 25, // Pomodoro default
    breakTime: 5,
    longBreakTime: 15,
    autoBreakEnabled: true,
    soundEnabled: true
  });

  const intervalRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    fetchTodayStats();
    loadSettings();
  }, [userId]);

  useEffect(() => {
    fetchTodayStats();
    checkActiveSession();
  }, [userId]);

  useEffect(() => {
    if (isActive && !isPaused) {
      intervalRef.current = setInterval(() => {
        setTime(prevTime => {
          const newTime = prevTime + 1;
          
          // Auto-break logic (Pomodoro technique)
          if (settings.autoBreakEnabled && newTime % (settings.focusTime * 60) === 0) {
            handlePauseSession();
            if (settings.soundEnabled) {
              playSound('break');
            }
            showBreakNotification();
          }
          
          return newTime;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }

    return () => clearInterval(intervalRef.current);
  }, [isActive, isPaused, settings]);

  const checkActiveSession = async () => {
    try {
      const response = await studySessionAPI.getActive();
      if (response.success && response.session) {
        const session = response.session;
        const startTime = new Date(session.startTime);
        const currentTime = new Date();
        const elapsedSeconds = Math.floor((currentTime - startTime) / 1000);
        
        setIsActive(true);
        setTime(elapsedSeconds);
        setSessionData({
          subject: session.subject?._id || session.subject,
          goal: session.topic || '',
          notes: session.notes || '',
          startTime: startTime,
          breaks: session.breaks || [],
          sessionId: session._id
        });
      }
    } catch (error) {
      console.error('Error checking active session:', error);
    }
  };

  const fetchTodayStats = async () => {
    try {
      const response = await studySessionAPI.getAnalytics('1d');
      if (response.success) {
        setTodayStats({
          totalTime: response.analytics.totalDuration * 60 || 0,
          sessionsCompleted: response.analytics.totalSessions || 0,
          streak: response.analytics.currentStreak || 0,
          topSubjects: response.analytics.subjectBreakdown || []
        });
      } else {
        // Mock data for fallback
        setTodayStats({
          totalTime: 7320, // 2 hours 2 minutes
          sessionsCompleted: 3,
          streak: 7,
          topSubjects: [
            { subject: 'Mathematics', time: 3600 },
            { subject: 'Science', time: 2520 },
            { subject: 'History', time: 1200 }
          ]
        });
      }
    } catch (error) {
      console.error('Error fetching study stats:', error);
      // Fallback stats
      setTodayStats({
        totalTime: 0,
        sessionsCompleted: 0,
        streak: 0,
        topSubjects: []
      });
    }
  };

  const loadSettings = () => {
    const savedSettings = localStorage.getItem('studySessionSettings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  };

  const saveSettings = (newSettings) => {
    setSettings(newSettings);
    localStorage.setItem('studySessionSettings', JSON.stringify(newSettings));
  };

  const playSound = (type) => {
    if (!settings.soundEnabled) return;
    
    // Create audio context for sound effects
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    if (type === 'start') {
      oscillator.frequency.value = 800;
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    } else if (type === 'pause') {
      oscillator.frequency.value = 400;
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    } else if (type === 'break') {
      oscillator.frequency.value = 600;
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    }
    
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2);
  };

  const showBreakNotification = () => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Time for a break!', {
        body: `You've been studying for ${settings.focusTime} minutes. Take a ${settings.breakTime}-minute break.`,
        icon: '/vite.svg'
      });
    }
  };

  const handleStartSession = async () => {
    if (!sessionData.subject) {
      alert('Please select a subject before starting');
      return;
    }

    try {
      const response = await studySessionAPI.start({
        subject: sessionData.subject,
        topic: sessionData.goal,
        type: 'focus',
        estimatedDuration: settings.focusTime,
        goals: sessionData.goal ? [sessionData.goal] : [],
        workDuration: settings.focusTime,
        shortBreakDuration: settings.breakTime,
        longBreakDuration: settings.longBreakTime
      });

      if (response.success) {
        setIsActive(true);
        setIsPaused(false);
        setSessionData(prev => ({
          ...prev,
          startTime: new Date(),
          sessionId: response.session._id
        }));
        
        if (settings.soundEnabled) {
          playSound('start');
        }

        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission();
        }
      }
    } catch (error) {
      console.error('Error starting session:', error);
      alert('Failed to start study session. Please try again.');
    }
  };

  const handlePauseSession = () => {
    setIsPaused(!isPaused);
    if (settings.soundEnabled) {
      playSound('pause');
    }
  };

  const handleStopSession = async () => {
    if (time < 60) {
      // Don't save sessions less than 1 minute
      setIsActive(false);
      setIsPaused(false);
      setTime(0);
      return;
    }

    try {
      const response = await studySessionAPI.end({
        notes: sessionData.notes,
        difficulty: 3, // Default to medium difficulty
        satisfaction: 4, // Default to good satisfaction
        achievements: time >= settings.focusTime * 60 ? ['Completed focus session'] : [],
        challenges: sessionData.breaks.length > 2 ? ['Multiple interruptions'] : []
      });

      if (response.success) {
        await fetchTodayStats(); // Refresh stats
        if (onSessionComplete) {
          onSessionComplete({
            ...sessionData,
            duration: time,
            endTime: new Date()
          });
        }

        // Reset session
        setIsActive(false);
        setIsPaused(false);
        setTime(0);
        setSessionData({
          subject: '',
          goal: '',
          notes: '',
          startTime: null,
          breaks: [],
          sessionId: null
        });

        if (settings.soundEnabled) {
          playSound('complete');
        }
      }
    } catch (error) {
      console.error('Error ending session:', error);
      alert('Failed to save study session. Please try again.');
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-dark rounded-xl border border-dark-secondary p-4"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-dark-primary text-glow">Study Timer</h3>
          <ClockIcon className="h-4 w-4 text-neon-cyan" />
        </div>
        
        <div className="text-center mb-3">
          <div className="text-2xl font-mono font-bold text-neon-cyan text-glow">
            {formatTime(time)}
          </div>
          {isActive && sessionData.subject && (
            <div className="text-xs text-dark-secondary mt-1">
              {sessionData.subject}
            </div>
          )}
        </div>

        <div className="flex justify-center space-x-2">
          {!isActive ? (
            <select
              value={sessionData.subject}
              onChange={(e) => setSessionData(prev => ({ ...prev, subject: e.target.value }))}
              className="text-xs glass-dark border border-dark-secondary rounded-xl px-2 py-1 mr-2 flex-1 text-dark-primary focus:border-neon-cyan transition-all duration-200"
            >
              <option value="">Select Subject</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Science">Science</option>
              <option value="History">History</option>
              <option value="Literature">Literature</option>
              <option value="Programming">Programming</option>
            </select>
          ) : null}
          
          {!isActive ? (
            <button
              onClick={handleStartSession}
              disabled={!sessionData.subject}
              className="bg-gradient-to-r from-neon-green to-emerald-500 text-white p-1 rounded-xl hover:from-emerald-500 hover:to-green-600 disabled:opacity-50 neon-glow-green transition-all duration-200"
            >
              <PlayIcon className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                onClick={handlePauseSession}
                className="bg-gradient-to-r from-neon-yellow to-amber-500 text-white p-1 rounded-xl hover:from-amber-500 hover:to-yellow-600 neon-glow-yellow transition-all duration-200"
              >
                {isPaused ? <PlayIcon className="h-4 w-4" /> : <PauseIcon className="h-4 w-4" />}
              </button>
              <button
                onClick={handleStopSession}
                className="bg-gradient-to-r from-neon-pink to-red-500 text-white p-1 rounded-xl hover:from-red-500 hover:to-pink-600 neon-glow-pink transition-all duration-200"
              >
                <StopIcon className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-dark-strong rounded-2xl border border-dark neon-glow-purple"
    >
      {/* Header */}
      <div className="p-6 border-b border-dark-secondary">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-neon-cyan to-neon-blue p-2 rounded-xl">
              <ClockIcon className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-dark-primary text-glow-cyan">Study Session Tracker</h2>
          </div>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="text-dark-secondary hover:text-neon-cyan transition-colors duration-200"
          >
            <Cog6ToothIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-b border-dark-secondary glass-dark"
          >
            <div className="p-4 space-y-4">
              <h3 className="text-sm font-medium text-dark-primary text-glow">Session Settings</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-dark-secondary mb-1">Focus Time (minutes)</label>
                  <input
                    type="number"
                    value={settings.focusTime}
                    onChange={(e) => saveSettings({ ...settings, focusTime: parseInt(e.target.value) })}
                    className="w-full text-sm glass-dark border border-dark-secondary rounded-xl px-3 py-2 text-dark-primary focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan transition-all duration-200"
                    min="5"
                    max="120"
                  />
                </div>
                
                <div>
                  <label className="block text-xs text-dark-secondary mb-1">Break Time (minutes)</label>
                  <input
                    type="number"
                    value={settings.breakTime}
                    onChange={(e) => saveSettings({ ...settings, breakTime: parseInt(e.target.value) })}
                    className="w-full text-sm glass-dark border border-dark-secondary rounded-xl px-3 py-2 text-dark-primary focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan transition-all duration-200"
                    min="1"
                    max="30"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={settings.autoBreakEnabled}
                    onChange={(e) => saveSettings({ ...settings, autoBreakEnabled: e.target.checked })}
                    className="rounded bg-dark-surface border-dark-secondary text-neon-cyan focus:ring-neon-cyan"
                  />
                  <span className="text-sm text-dark-secondary">Auto-break reminders</span>
                </label>
                
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) => saveSettings({ ...settings, soundEnabled: e.target.checked })}
                    className="rounded bg-dark-surface border-dark-secondary text-neon-cyan focus:ring-neon-cyan"
                  />
                  <span className="text-sm text-dark-secondary">Sound effects</span>
                </label>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-6">
        {/* Timer Display */}
        <div className="text-center mb-8">
          <div className="relative inline-block">
            <div className="text-6xl font-mono font-bold text-neon-cyan mb-2 text-glow-cyan">
              {formatTime(time)}
            </div>
            {isActive && (
              <div className="absolute -top-2 -right-2">
                <div className={`w-4 h-4 rounded-full ${isPaused ? 'bg-neon-yellow' : 'bg-neon-green'} animate-pulse neon-glow`}></div>
              </div>
            )}
          </div>
          
          {isActive && sessionData.subject && (
            <div className="text-lg text-dark-secondary mt-2">
              Studying <span className="text-neon-cyan font-medium">{sessionData.subject}</span>
            </div>
          )}
          
          {isPaused && (
            <div className="text-neon-yellow text-sm mt-1 text-glow">
              Session Paused
            </div>
          )}
        </div>

        {/* Session Setup */}
        {!isActive && (
          <div className="space-y-4 mb-8">
            <div>
              <label className="block text-sm font-medium text-dark-primary mb-2 text-glow">
                Subject
              </label>
              <select
                value={sessionData.subject}
                onChange={(e) => setSessionData(prev => ({ ...prev, subject: e.target.value }))}
                className="w-full glass-dark border border-dark-secondary rounded-xl px-3 py-2 text-dark-primary focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan transition-all duration-200"
              >
                <option value="">Select a subject to study</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="History">History</option>
                <option value="Literature">Literature</option>
                <option value="Programming">Programming</option>
                <option value="Languages">Languages</option>
                <option value="Art">Art</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-primary mb-2 text-glow">
                Session Goal (optional)
              </label>
              <input
                type="text"
                value={sessionData.goal}
                onChange={(e) => setSessionData(prev => ({ ...prev, goal: e.target.value }))}
                placeholder="e.g., Complete Chapter 5 exercises"
                className="w-full glass-dark border border-dark-secondary rounded-xl px-3 py-2 text-dark-primary placeholder-dark-secondary focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan transition-all duration-200"
              />
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex justify-center space-x-4 mb-8">
          {!isActive ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleStartSession}
              disabled={!sessionData.subject}
              className="bg-gradient-to-r from-neon-green to-emerald-500 text-white px-6 py-3 rounded-xl font-medium hover:from-emerald-500 hover:to-green-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 neon-glow-green transition-all duration-200"
            >
              <PlayIcon className="h-5 w-5" />
              <span>Start Session</span>
            </motion.button>
          ) : (
            <>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handlePauseSession}
                className="bg-gradient-to-r from-neon-yellow to-amber-500 text-white px-6 py-3 rounded-xl font-medium hover:from-amber-500 hover:to-yellow-600 flex items-center space-x-2 neon-glow-yellow transition-all duration-200"
              >
                {isPaused ? <PlayIcon className="h-5 w-5" /> : <PauseIcon className="h-5 w-5" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleStopSession}
                className="bg-gradient-to-r from-neon-pink to-red-500 text-white px-6 py-3 rounded-xl font-medium hover:from-red-500 hover:to-pink-600 flex items-center space-x-2 neon-glow-pink transition-all duration-200"
              >
                <StopIcon className="h-5 w-5" />
                <span>End Session</span>
              </motion.button>
            </>
          )}
        </div>

        {/* Today's Stats */}
        <div className="border-t border-dark-secondary pt-6">
          <h3 className="text-sm font-medium text-dark-primary mb-4 text-glow-cyan">Today's Progress</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-blue-500/20 to-cyan-500/20 neon-glow-subtle">
              <div className="flex items-center space-x-2 mb-2">
                <ClockIcon className="h-5 w-5 text-neon-cyan" />
                <span className="text-sm font-medium text-neon-cyan">Total Study Time</span>
              </div>
              <div className="text-2xl font-bold text-neon-cyan text-glow">
                {formatDuration(todayStats.totalTime)}
              </div>
            </div>

            <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-green-500/20 to-emerald-500/20 neon-glow-subtle">
              <div className="flex items-center space-x-2 mb-2">
                <CheckCircleIcon className="h-5 w-5 text-neon-green" />
                <span className="text-sm font-medium text-neon-green">Sessions Completed</span>
              </div>
              <div className="text-2xl font-bold text-neon-green text-glow">
                {todayStats.sessionsCompleted}
              </div>
            </div>

            <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-orange-500/20 to-yellow-500/20 neon-glow-subtle">
              <div className="flex items-center space-x-2 mb-2">
                <FireIcon className="h-5 w-5 text-neon-yellow" />
                <span className="text-sm font-medium text-neon-yellow">Study Streak</span>
              </div>
              <div className="text-2xl font-bold text-neon-yellow text-glow">
                {todayStats.streak} days
              </div>
            </div>
          </div>

          {todayStats.topSubjects && todayStats.topSubjects.length > 0 && (
            <div className="mt-6">
              <h4 className="text-sm font-medium text-dark-primary mb-3 text-glow">Top Subjects Today</h4>
              <div className="space-y-2">
                {todayStats.topSubjects.slice(0, 3).map((item, index) => (
                  <div key={index} className="flex items-center justify-between glass-dark rounded-xl p-3 border border-dark-secondary">
                    <span className="text-sm text-dark-secondary">{item.subject}</span>
                    <span className="text-sm font-medium text-neon-cyan">
                      {formatDuration(item.time)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default StudySessionTracker;
