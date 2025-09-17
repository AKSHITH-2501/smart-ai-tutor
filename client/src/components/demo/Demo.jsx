import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const Demo = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef(null);

  const demoSteps = [
    {
      title: "Meet Your AI Tutor",
      description: "Experience advanced AI-powered tutoring with personalized lesson generation and intelligent feedback.",
      icon: "🤖",
      image: "🧠"
    },
    {
      title: "Personalized Learning Path",
      description: "Our AI analyzes your learning style and creates a custom curriculum just for you.",
      icon: "🧠",
      image: "📚"
    },
    {
      title: "Gamified Progress",
      description: "Earn XP, unlock achievements, and compete with friends while you learn.",
      icon: "🎮",
      image: "🏆"
    },
    {
      title: "Interactive Lessons",
      description: "Engage with dynamic content, quizzes, and real-time feedback.",
      icon: "⚡",
      image: "💡"
    }
  ];

  const handlePlay = () => {
    setIsPlaying(true);
    // Auto-advance through demo steps
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= demoSteps.length - 1) {
          setIsPlaying(false);
          clearInterval(interval);
          return 0;
        }
        return prev + 1;
      });
    }, 3000);
  };

  return (
    <div className="min-h-screen px-4 py-16">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h1 className="text-5xl font-bold text-white mb-4">
            See Smart Tutor in Action
          </h1>
          <p className="text-xl text-white/80 mb-8">
            Watch how our AI-powered platform transforms learning into an adventure
          </p>
          
          {!isPlaying ? (
            <button
              onClick={handlePlay}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-8 py-4 rounded-2xl font-semibold hover:scale-105 transition-transform text-lg"
            >
              ▶️ Start Demo
            </button>
          ) : (
            <div className="text-white/60">
              Demo in progress... ({currentStep + 1}/{demoSteps.length})
            </div>
          )}
        </motion.div>

        {/* Demo Content */}
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Demo Steps */}
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 border border-white/20"
          >
            <div className="text-6xl mb-6 text-center">
              {demoSteps[currentStep].icon}
            </div>
            
            <h2 className="text-3xl font-bold text-white mb-4 text-center">
              {demoSteps[currentStep].title}
            </h2>
            
            <p className="text-white/80 text-lg text-center leading-relaxed">
              {demoSteps[currentStep].description}
            </p>

            {/* Progress Bar */}
            <div className="mt-8">
              <div className="flex justify-between text-white/60 text-sm mb-2">
                <span>Demo Progress</span>
                <span>{Math.round(((currentStep + 1) / demoSteps.length) * 100)}%</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${((currentStep + 1) / demoSteps.length) * 100}%` }}
                ></div>
              </div>
            </div>
          </motion.div>

          {/* Right Side - Visual Demo */}
          <motion.div
            key={currentStep + 'visual'}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            {/* Mock App Interface */}
            <div className="bg-white/5 backdrop-blur-sm rounded-3xl p-6 border border-white/20">
              <div className="text-center">
                <div className="text-8xl mb-6">
                  {demoSteps[currentStep].image}
                </div>
                
                {/* Mock Interface Elements */}
                <div className="space-y-4">
                  <div className="bg-white/10 rounded-xl p-4">
                    <div className="h-4 bg-gradient-to-r from-purple-500/50 to-pink-500/50 rounded mb-2"></div>
                    <div className="h-3 bg-white/20 rounded mb-1"></div>
                    <div className="h-3 bg-white/20 rounded w-3/4"></div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/10 rounded-xl p-3">
                      <div className="h-8 bg-gradient-to-r from-cyan-500/50 to-blue-500/50 rounded"></div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-3">
                      <div className="h-8 bg-gradient-to-r from-green-500/50 to-emerald-500/50 rounded"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Elements */}
            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -top-4 -right-4 text-4xl"
            >
              ✨
            </motion.div>
            <motion.div
              animate={{ y: [5, -5, 5] }}
              transition={{ duration: 3, repeat: Infinity, delay: 1 }}
              className="absolute -bottom-4 -left-4 text-4xl"
            >
              🎯
            </motion.div>
          </motion.div>
        </div>

        {/* Step Navigation */}
        <div className="flex justify-center mt-12 space-x-4">
          {demoSteps.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentStep(index)}
              className={`w-4 h-4 rounded-full transition-all duration-300 ${
                index === currentStep
                  ? 'bg-white scale-125'
                  : 'bg-white/30 hover:bg-white/50'
              }`}
            />
          ))}
        </div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="text-center mt-16"
        >
          <h3 className="text-2xl font-bold text-white mb-4">
            Ready to start your journey?
          </h3>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <button className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-8 py-3 rounded-xl font-semibold hover:scale-105 transition-transform">
                🚀 Get Started Free
              </button>
            </Link>
            <Link to="/">
              <button className="border border-white/30 text-white px-8 py-3 rounded-xl font-semibold hover:bg-white/10 transition-colors">
                ← Back to Home
              </button>
            </Link>
          </div>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1 }}
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16"
        >
          {[
            { icon: '🤖', title: 'AI-Powered', desc: 'Smart tutoring system' },
            { icon: '🎯', title: 'Personalized', desc: 'Adaptive learning paths' },
            { icon: '🏆', title: 'Gamified', desc: 'Earn rewards & badges' },
            { icon: '👥', title: 'Social', desc: 'Learn with friends' }
          ].map((feature, index) => (
            <motion.div
              key={index}
              whileHover={{ scale: 1.05 }}
              className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 text-center"
            >
              <div className="text-4xl mb-3">{feature.icon}</div>
              <h4 className="text-white font-semibold mb-2">{feature.title}</h4>
              <p className="text-white/60 text-sm">{feature.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default Demo;
