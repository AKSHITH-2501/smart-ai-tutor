import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Hero = () => {
  const [currentFeature, setCurrentFeature] = useState(0);

  const features = [
    {
      icon: '🤖',
      title: 'AI-Powered Learning',
      description: 'Personalized lessons adapted to your learning style'
    },
    {
      icon: '🎮',
      title: 'Gamified Experience', 
      description: 'Level up, earn badges, and compete with friends'
    },
    {
      icon: '🤖',
      title: 'AI-Powered Learning',
      description: 'Smart tutoring with personalized lesson generation'
    },
    {
      icon: '📚',
      title: 'Interactive Content',
      description: 'Engaging lessons with real-time feedback'
    }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeature((prev) => (prev + 1) % features.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 pt-16">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Left Content */}
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center lg:text-left space-y-8"
        >
          <div className="space-y-4">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-4xl lg:text-6xl xl:text-7xl font-bold text-white leading-tight"
            >
              Smart Tutor
              <span className="block bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                AI Platform
              </span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-xl lg:text-2xl text-white/80 max-w-2xl mx-auto lg:mx-0"
            >
              Experience the future of education with AI-powered tutoring, gamified learning, and intelligent lesson generation tailored to your learning style.
            </motion.p>
          </div>

          {/* CTA Buttons */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
          >
            <Link 
              to="/register" 
              className="inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl hover:from-purple-600 hover:to-pink-600 transform hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-purple-500/25"
            >
              <span className="mr-2">🚀</span>
              Get Started Free
            </Link>
            
            <Link 
              to="/demo" 
              className="inline-flex items-center justify-center px-8 py-4 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-xl border border-white/20 hover:bg-white/20 transition-all duration-200"
            >
              <span className="mr-2">👁️</span>
              Watch Demo
            </Link>
          </motion.div>

          {/* Feature Highlight */}
          <motion.div 
            key={currentFeature}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.5 }}
            className="glass-card p-6 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm"
          >
            <div className="flex items-center space-x-4">
              <div className="text-4xl">{features[currentFeature].icon}</div>
              <div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {features[currentFeature].title}
                </h3>
                <p className="text-white/70">
                  {features[currentFeature].description}
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Right Content - Upcoming Features Preview */}
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="relative"
        >
          {/* Features Card */}
          <div className="glass-card p-8 rounded-3xl border border-white/20 bg-white/10 backdrop-blur-sm transform hover:scale-105 transition-all duration-300">
            {/* AI Brain Icon */}
            <div className="text-center mb-6">
              <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-400 to-purple-400 flex items-center justify-center text-6xl shadow-lg">
                🧠
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Smart Tutor AI</h3>
              <p className="text-white/70">Advanced Learning Platform</p>
            </div>

            {/* Feature Preview */}
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4 relative mb-6">
              <div className="absolute -top-2 left-8 w-4 h-4 bg-white/20 transform rotate-45"></div>
              <p className="text-white font-medium">
                "Upcoming: Voice Recognition, AR Learning, Real-time Code Execution, and Multi-language Support! 🚀"
              </p>
            </div>

            {/* Upcoming Features Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-white/10 rounded-xl">
                <div className="text-2xl mb-1">🎤</div>
                <div className="text-white/90 text-sm font-medium">Voice AI</div>
                <div className="text-white/60 text-xs">Coming Soon</div>
              </div>
              <div className="text-center p-3 bg-white/10 rounded-xl">
                <div className="text-2xl mb-1">🥽</div>
                <div className="text-white/90 text-sm font-medium">AR Learning</div>
                <div className="text-white/60 text-xs">Q1 2026</div>
              </div>
              <div className="text-center p-3 bg-white/10 rounded-xl">
                <div className="text-2xl mb-1">⚡</div>
                <div className="text-white/90 text-sm font-medium">Live Code</div>
                <div className="text-white/60 text-xs">Beta</div>
              </div>
              <div className="text-center p-3 bg-white/10 rounded-xl">
                <div className="text-2xl mb-1">🌍</div>
                <div className="text-white/90 text-sm font-medium">Multi-Lang</div>
                <div className="text-white/60 text-xs">Q2 2026</div>
              </div>
            </div>
          </div>

          {/* Floating Elements */}
          <motion.div 
            animate={{ 
              y: [0, -10, 0],
              rotate: [0, 5, 0]
            }}
            transition={{ 
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="absolute -top-4 -right-4 w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-400 rounded-xl flex items-center justify-center text-2xl shadow-lg"
          >
            🏆
          </motion.div>

          <motion.div 
            animate={{ 
              y: [0, 10, 0],
              rotate: [0, -5, 0]
            }}
            transition={{ 
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1
            }}
            className="absolute -bottom-4 -left-4 w-12 h-12 bg-gradient-to-br from-green-400 to-blue-400 rounded-full flex items-center justify-center text-xl shadow-lg"
          >
            ⭐
          </motion.div>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.div 
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
      >
        <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
          <div className="w-1 h-3 bg-white/50 rounded-full mt-2"></div>
        </div>
      </motion.div>
    </div>
  );
};

export default Hero;
