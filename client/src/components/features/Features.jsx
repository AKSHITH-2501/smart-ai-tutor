import React from 'react';
import { motion } from 'framer-motion';
import {
  MicrophoneIcon,
  EyeIcon,
  BoltIcon,
  GlobeAltIcon,
  CodeBracketIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';

const Features = () => {
  const upcomingFeatures = [
    {
      icon: MicrophoneIcon,
      title: "Voice Recognition AI",
      description: "Talk to your AI tutor naturally with advanced speech recognition and voice responses.",
      status: "Coming Soon",
      progress: 75,
      color: "from-blue-500 to-purple-500"
    },
    {
      icon: EyeIcon,
      title: "AR Learning Experience",
      description: "Immersive augmented reality lessons that bring concepts to life in 3D space.",
      status: "Q1 2026",
      progress: 30,
      color: "from-green-500 to-teal-500"
    },
    {
      icon: BoltIcon,
      title: "Real-time Code Execution",
      description: "Write and run code directly in lessons with instant feedback and debugging.",
      status: "Beta Testing",
      progress: 90,
      color: "from-yellow-500 to-orange-500"
    },
    {
      icon: GlobeAltIcon,
      title: "Multi-language Support",
      description: "Learn in your native language with AI tutoring in 50+ languages.",
      status: "Q2 2026",
      progress: 20,
      color: "from-pink-500 to-red-500"
    },
    {
      icon: CodeBracketIcon,
      title: "Advanced Code Analysis",
      description: "AI-powered code review and optimization suggestions for programming courses.",
      status: "Development",
      progress: 60,
      color: "from-indigo-500 to-blue-500"
    },
    {
      icon: AcademicCapIcon,
      title: "Certification Pathways",
      description: "Earn industry-recognized certificates and badges for completed learning paths.",
      status: "Planning",
      progress: 10,
      color: "from-purple-500 to-pink-500"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-20">
      <div className="container mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl lg:text-7xl font-bold bg-gradient-to-r from-white via-purple-200 to-white bg-clip-text text-transparent mb-6">
            Upcoming Features
          </h1>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Exciting new capabilities coming to Smart Tutor AI. The future of education is being built today.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {upcomingFeatures.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: index * 0.1 }}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:border-white/40 transition-all duration-300 group"
            >
              {/* Icon */}
              <div className={`w-16 h-16 rounded-xl bg-gradient-to-r ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <feature.icon className="w-8 h-8 text-white" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
              <p className="text-white/70 mb-4">{feature.description}</p>

              {/* Status & Progress */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-white/90">Status</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    feature.status === 'Beta Testing' ? 'bg-green-500/20 text-green-300' :
                    feature.status === 'Coming Soon' ? 'bg-blue-500/20 text-blue-300' :
                    feature.status === 'Development' ? 'bg-yellow-500/20 text-yellow-300' :
                    'bg-purple-500/20 text-purple-300'
                  }`}>
                    {feature.status}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-white/20 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${feature.progress}%` }}
                    transition={{ duration: 1.5, delay: index * 0.1 + 0.5 }}
                    className={`h-full rounded-full bg-gradient-to-r ${feature.color}`}
                  />
                </div>
                <div className="text-right text-sm text-white/60">
                  {feature.progress}% Complete
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="text-center mt-16"
        >
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-white mb-4">Want to be notified?</h3>
            <p className="text-white/70 mb-6">
              Get early access to new features and be among the first to experience the future of AI-powered education.
            </p>
            <button className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-8 py-3 rounded-lg font-medium hover:shadow-lg hover:shadow-purple-500/25 transition-all duration-300">
              Join Early Access List
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Features;
