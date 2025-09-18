import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster } from 'react-hot-toast';

// Import components
import Navbar from './components/layout/Navbar';
import Hero from './components/home/Hero';
import Dashboard from './components/dashboard/Dashboard';
import LessonPage from './components/lessons/LessonPage';
import TopicLessonGenerator from './components/lessons/TopicLessonGenerator';
import GameDashboard from './components/game/GameDashboard';
import Features from './components/features/Features';
import Settings from './components/settings/Settings';
import LoadingScreen from './components/ui/LoadingScreen';
import ParticleBackground from './components/ui/ParticleBackground';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicRoute from './components/auth/PublicRoute';
import Demo from './components/demo/Demo';

// Import new enhanced components
import EnhancedDashboardWrapper from './components/dashboard/EnhancedDashboardWrapper';
import AnalyticsWrapper from './components/analytics/AnalyticsWrapper';
import StudyTrackerWrapper from './components/study/StudyTrackerWrapper';
import NotificationsWrapper from './components/notifications/NotificationsWrapper';

// Import contexts
import { ThemeProvider } from './contexts/ThemeContext_new';
import { AuthProvider } from './contexts/AuthContext';
import { GameProvider } from './contexts/GameContext';
import { PersonalDataProvider } from './contexts/PersonalDataContext';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Simulate app initialization
    const initializeApp = async () => {
      try {
        // Initialize socket connection, load user data, etc.
        await new Promise(resolve => setTimeout(resolve, 2000));
        setIsInitialized(true);
        setIsLoading(false);
      } catch (error) {
        console.error('App initialization failed:', error);
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <PersonalDataProvider>
          <GameProvider>
            <Router>
              <div className="min-h-screen bg-dark-primary particle-bg">
                {/* Particle Background */}
                <ParticleBackground />
                
                {/* Glass Overlay */}
                <div className="absolute inset-0 glass-dark pointer-events-none"></div>
                
                {/* Main Content */}
                <div className="relative z-10">
                  <Navbar />
                  
                  <AnimatePresence mode="wait">
                    <Routes>
                      <Route 
                        path="/" 
                        element={
                          <PublicRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.5 }}
                            >
                              <Hero />
                            </motion.div>
                          </PublicRoute>
                        } 
                      />
                      <Route 
                        path="/login" 
                        element={
                          <PublicRoute>
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.4 }}
                            >
                              <Login />
                            </motion.div>
                          </PublicRoute>
                        } 
                      />
                      <Route 
                        path="/register" 
                        element={
                          <PublicRoute>
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.4 }}
                            >
                              <Register />
                            </motion.div>
                          </PublicRoute>
                        } 
                      />
                      <Route 
                        path="/demo" 
                        element={
                          <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -30 }}
                            transition={{ duration: 0.5 }}
                          >
                            <Demo />
                          </motion.div>
                        } 
                      />
                      <Route 
                        path="/dashboard" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.4 }}
                            >
                              <Dashboard />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/dashboard/enhanced" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.4 }}
                            >
                              <EnhancedDashboardWrapper />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/dashboard/analytics" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.5 }}
                            >
                              <AnalyticsWrapper />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/dashboard/study" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.5 }}
                            >
                              <StudyTrackerWrapper />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/dashboard/notifications" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.5 }}
                            >
                              <NotificationsWrapper />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/generate-lessons" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.5 }}
                            >
                              <TopicLessonGenerator />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/lesson/:id" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, x: 100 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -100 }}
                              transition={{ duration: 0.6 }}
                            >
                              <LessonPage />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/game" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              transition={{ duration: 0.4 }}
                            >
                              <GameDashboard />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                      <Route 
                        path="/features" 
                        element={
                          <PublicRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.5 }}
                            >
                              <Features />
                            </motion.div>
                          </PublicRoute>
                        } 
                      />
                      <Route 
                        path="/settings" 
                        element={
                          <ProtectedRoute>
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{ duration: 0.5 }}
                            >
                              <Settings />
                            </motion.div>
                          </ProtectedRoute>
                        } 
                      />
                    </Routes>
                  </AnimatePresence>
                </div>

                {/* Toast Notifications */}
                <Toaster
                  position="top-right"
                  toastOptions={{
                    duration: 4000,
                    style: {
                      background: 'rgba(255, 255, 255, 0.1)',
                      backdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      color: 'white',
                      borderRadius: '12px',
                      boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
                    },
                  }}
                />
              </div>
            </Router>
          </GameProvider>
        </PersonalDataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
