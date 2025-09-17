import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  UserCircleIcon,
  CogIcon,
  BellIcon,
  PaintBrushIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  EyeIcon,
  ClockIcon,
  BookOpenIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

const Settings = () => {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  
  // Settings state
  const [settings, setSettings] = useState({
    // Profile Settings
    displayName: user?.displayName || '',
    email: user?.email || '',
    avatar: user?.avatar || '',
    
    // Appearance Settings
    theme: theme || 'dark',
    primaryColor: 'purple',
    fontSize: 'medium',
    animations: true,
    
    // Learning Preferences
    difficultyLevel: 'adaptive',
    learningStyle: 'visual',
    sessionDuration: 30,
    dailyGoal: 2,
    
    // Notification Settings
    pushNotifications: true,
    emailNotifications: true,
    reminderTime: '19:00',
    weekendReminders: false,
    
    // Privacy Settings
    dataCollection: true,
    analytics: true,
    publicProfile: false,
    
    // Accessibility Settings
    soundEffects: true,
    voiceNarration: false,
    highContrast: false,
    reducedMotion: false,
    
    // AI Tutor Settings
    tutorPersonality: 'encouraging',
    explanationDepth: 'detailed',
    hintLevel: 'moderate',
    errorCorrection: 'immediate'
  });

  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const tabs = [
    { id: 'profile', label: 'Profile', icon: UserCircleIcon },
    { id: 'appearance', label: 'Appearance', icon: PaintBrushIcon },
    { id: 'learning', label: 'Learning', icon: BookOpenIcon },
    { id: 'notifications', label: 'Notifications', icon: BellIcon },
    { id: 'privacy', label: 'Privacy', icon: ShieldCheckIcon },
    { id: 'accessibility', label: 'Accessibility', icon: EyeIcon },
    { id: 'ai-tutor', label: 'AI Tutor', icon: SparklesIcon }
  ];

  const colorOptions = [
    { name: 'purple', class: 'bg-gradient-to-r from-purple-500 to-pink-500' },
    { name: 'blue', class: 'bg-gradient-to-r from-blue-500 to-cyan-500' },
    { name: 'green', class: 'bg-gradient-to-r from-green-500 to-emerald-500' },
    { name: 'orange', class: 'bg-gradient-to-r from-orange-500 to-red-500' },
    { name: 'indigo', class: 'bg-gradient-to-r from-indigo-500 to-purple-500' }
  ];

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Update theme if changed
      if (settings.theme !== theme) {
        setTheme(settings.theme);
      }
      
      // Update profile if needed
      if (settings.displayName !== user?.displayName) {
        await updateProfile({ displayName: settings.displayName });
      }
      
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-white font-medium mb-2">Display Name</label>
              <input
                type="text"
                value={settings.displayName}
                onChange={(e) => handleSettingChange('displayName', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your display name"
              />
            </div>
            
            <div>
              <label className="block text-white font-medium mb-2">Email</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => handleSettingChange('email', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Learning Goal</label>
              <textarea
                value={settings.learningGoal || ''}
                onChange={(e) => handleSettingChange('learningGoal', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-purple-500 h-24 resize-none"
                placeholder="Describe your learning objectives..."
              />
            </div>
          </div>
        );

      case 'appearance':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-white font-medium mb-4">Theme</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { key: 'light', label: 'Light', icon: SunIcon },
                  { key: 'dark', label: 'Dark', icon: MoonIcon },
                  { key: 'auto', label: 'Auto', icon: ComputerDesktopIcon }
                ].map(({ key, label, icon: Icon }) => (
                  <motion.button
                    key={key}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSettingChange('theme', key)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      settings.theme === key
                        ? 'border-purple-500 bg-purple-500/20'
                        : 'border-white/20 bg-white/5'
                    }`}
                  >
                    <Icon className="w-6 h-6 text-white mx-auto mb-2" />
                    <span className="text-white text-sm">{label}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white font-medium mb-4">Primary Color</label>
              <div className="flex space-x-3">
                {colorOptions.map((color) => (
                  <motion.button
                    key={color.name}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleSettingChange('primaryColor', color.name)}
                    className={`w-12 h-12 rounded-lg ${color.class} border-2 ${
                      settings.primaryColor === color.name ? 'border-white' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Font Size</label>
              <select
                value={settings.fontSize}
                onChange={(e) => handleSettingChange('fontSize', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-white font-medium">Enable Animations</span>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => handleSettingChange('animations', !settings.animations)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.animations ? 'bg-purple-500' : 'bg-white/20'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.animations ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </motion.button>
            </div>
          </div>
        );

      case 'learning':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-white font-medium mb-2">Difficulty Level</label>
              <select
                value={settings.difficultyLevel}
                onChange={(e) => handleSettingChange('difficultyLevel', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="adaptive">Adaptive (AI Recommended)</option>
              </select>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Learning Style</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'visual', label: 'Visual Learner' },
                  { key: 'auditory', label: 'Auditory Learner' },
                  { key: 'kinesthetic', label: 'Hands-on Learner' },
                  { key: 'mixed', label: 'Mixed Style' }
                ].map(({ key, label }) => (
                  <motion.button
                    key={key}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSettingChange('learningStyle', key)}
                    className={`p-3 rounded-lg border transition-all ${
                      settings.learningStyle === key
                        ? 'border-purple-500 bg-purple-500/20 text-white'
                        : 'border-white/20 bg-white/5 text-white/80'
                    }`}
                  >
                    {label}
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">
                Session Duration: {settings.sessionDuration} minutes
              </label>
              <input
                type="range"
                min="15"
                max="120"
                step="15"
                value={settings.sessionDuration}
                onChange={(e) => handleSettingChange('sessionDuration', parseInt(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-white/60 text-sm mt-1">
                <span>15 min</span>
                <span>2 hours</span>
              </div>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">
                Daily Goal: {settings.dailyGoal} lessons
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={settings.dailyGoal}
                onChange={(e) => handleSettingChange('dailyGoal', parseInt(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-white/60 text-sm mt-1">
                <span>1 lesson</span>
                <span>10 lessons</span>
              </div>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-6">
            {[
              { key: 'pushNotifications', label: 'Push Notifications', description: 'Receive notifications on your device' },
              { key: 'emailNotifications', label: 'Email Notifications', description: 'Get updates via email' },
              { key: 'weekendReminders', label: 'Weekend Reminders', description: 'Study reminders on weekends' }
            ].map(({ key, label, description }) => (
              <div key={key} className="flex items-center justify-between py-3">
                <div>
                  <span className="text-white font-medium">{label}</span>
                  <p className="text-white/60 text-sm">{description}</p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSettingChange(key, !settings[key])}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings[key] ? 'bg-purple-500' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings[key] ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </motion.button>
              </div>
            ))}

            <div>
              <label className="block text-white font-medium mb-2">Daily Reminder Time</label>
              <input
                type="time"
                value={settings.reminderTime}
                onChange={(e) => handleSettingChange('reminderTime', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>
        );

      case 'privacy':
        return (
          <div className="space-y-6">
            {[
              { key: 'dataCollection', label: 'Anonymous Data Collection', description: 'Help improve the app with anonymous usage data' },
              { key: 'analytics', label: 'Learning Analytics', description: 'Enable detailed learning progress tracking' },
              { key: 'publicProfile', label: 'Public Profile', description: 'Make your achievements visible to others' }
            ].map(({ key, label, description }) => (
              <div key={key} className="flex items-center justify-between py-3">
                <div>
                  <span className="text-white font-medium">{label}</span>
                  <p className="text-white/60 text-sm">{description}</p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSettingChange(key, !settings[key])}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings[key] ? 'bg-purple-500' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings[key] ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </motion.button>
              </div>
            ))}
          </div>
        );

      case 'accessibility':
        return (
          <div className="space-y-6">
            {[
              { key: 'soundEffects', label: 'Sound Effects', description: 'Play audio feedback for interactions' },
              { key: 'voiceNarration', label: 'Voice Narration', description: 'Read content aloud' },
              { key: 'highContrast', label: 'High Contrast Mode', description: 'Increase color contrast for better visibility' },
              { key: 'reducedMotion', label: 'Reduce Motion', description: 'Minimize animations and transitions' }
            ].map(({ key, label, description }) => (
              <div key={key} className="flex items-center justify-between py-3">
                <div>
                  <span className="text-white font-medium">{label}</span>
                  <p className="text-white/60 text-sm">{description}</p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSettingChange(key, !settings[key])}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings[key] ? 'bg-purple-500' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings[key] ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </motion.button>
              </div>
            ))}
          </div>
        );

      case 'ai-tutor':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-white font-medium mb-2">Tutor Personality</label>
              <select
                value={settings.tutorPersonality}
                onChange={(e) => handleSettingChange('tutorPersonality', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="encouraging">Encouraging & Supportive</option>
                <option value="professional">Professional & Direct</option>
                <option value="friendly">Friendly & Casual</option>
                <option value="challenging">Challenging & Rigorous</option>
              </select>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Explanation Depth</label>
              <select
                value={settings.explanationDepth}
                onChange={(e) => handleSettingChange('explanationDepth', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="brief">Brief & Concise</option>
                <option value="detailed">Detailed & Thorough</option>
                <option value="comprehensive">Comprehensive & In-depth</option>
                <option value="adaptive">Adaptive to Context</option>
              </select>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Hint Level</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { key: 'minimal', label: 'Minimal' },
                  { key: 'moderate', label: 'Moderate' },
                  { key: 'generous', label: 'Generous' }
                ].map(({ key, label }) => (
                  <motion.button
                    key={key}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSettingChange('hintLevel', key)}
                    className={`p-3 rounded-lg border transition-all ${
                      settings.hintLevel === key
                        ? 'border-purple-500 bg-purple-500/20 text-white'
                        : 'border-white/20 bg-white/5 text-white/80'
                    }`}
                  >
                    {label}
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Error Correction</label>
              <select
                value={settings.errorCorrection}
                onChange={(e) => handleSettingChange('errorCorrection', e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="immediate">Immediate Correction</option>
                <option value="delayed">Let Me Try First</option>
                <option value="end-of-session">End of Session Review</option>
                <option value="adaptive">Adaptive Timing</option>
              </select>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-anime font-bold text-white mb-2 flex items-center">
            <CogIcon className="w-10 h-10 mr-4 text-anime-cyan" />
            Settings
          </h1>
          <p className="text-white/60">Customize your learning experience</p>
        </motion.div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            <div className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass">
              <nav className="space-y-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <motion.button
                      key={tab.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                        activeTab === tab.id
                          ? 'bg-purple-500/20 text-white border border-purple-500/30'
                          : 'text-white/70 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{tab.label}</span>
                    </motion.button>
                  );
                })}
              </nav>
            </div>
          </motion.div>

          {/* Settings Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-3"
          >
            <div className="bg-glass-white backdrop-blur-lg rounded-3xl p-8 border border-white/20 shadow-glass">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">
                  {tabs.find(tab => tab.id === activeTab)?.label}
                </h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSave}
                  disabled={saving}
                  className={`px-6 py-2 rounded-lg font-medium transition-all ${
                    saved
                      ? 'bg-green-500 text-white'
                      : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:shadow-neon-purple'
                  } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
                </motion.button>
              </div>

              <div className="min-h-[400px]">
                {renderTabContent()}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
