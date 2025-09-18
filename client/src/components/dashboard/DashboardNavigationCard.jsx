import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  AcademicCapIcon,
  ChartBarIcon,
  ClockIcon,
  BellIcon,
  SparklesIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';

const DashboardNavigationCard = () => {
  const enhancedFeatures = [
    {
      title: 'Enhanced Academic Dashboard',
      description: 'Comprehensive view with AI-powered insights and performance analytics',
      href: '/dashboard/enhanced',
      icon: AcademicCapIcon,
      color: 'blue',
      gradient: 'from-blue-500 to-blue-600',
      isNew: true
    },
    {
      title: 'Progress Analytics',
      description: 'Detailed visualizations of your learning progress and trends',
      href: '/dashboard/analytics',
      icon: ChartBarIcon,
      color: 'green',
      gradient: 'from-green-500 to-green-600'
    },
    {
      title: 'Study Session Tracker',
      description: 'Pomodoro timer with intelligent break recommendations',
      href: '/dashboard/study',
      icon: ClockIcon,
      color: 'purple',
      gradient: 'from-purple-500 to-purple-600'
    },
    {
      title: 'Smart Notifications',
      description: 'AI-powered alerts for optimal study times and performance insights',
      href: '/dashboard/notifications',
      icon: BellIcon,
      color: 'orange',
      gradient: 'from-orange-500 to-orange-600'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-dark-strong backdrop-blur-lg rounded-lg shadow-glass p-6 mb-6 border border-dark-secondary neon-glow-subtle"
    >
      <div className="flex items-center space-x-3 mb-6">
        <div className="bg-gradient-to-r from-neon-cyan to-neon-purple p-2 rounded-lg neon-glow-cyan">
          <SparklesIcon className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-dark-primary text-glow-cyan">Academic Success Coaching</h2>
          <p className="text-sm text-dark-secondary">AI-powered tools to optimize your learning journey</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {enhancedFeatures.map((feature, index) => {
          const Icon = feature.icon;
          
          return (
            <motion.div
              key={feature.href}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link
                to={feature.href}
                className="group block p-4 border border-dark-secondary rounded-lg hover:border-neon-purple/50 transition-all hover:shadow-neon-purple/20 hover:shadow-lg bg-dark-surface/30 backdrop-blur-sm"
              >
                <div className="flex items-start space-x-4">
                  <div className={`p-3 rounded-lg bg-gradient-to-r ${feature.gradient} group-hover:scale-110 transition-transform neon-glow-subtle`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="text-lg font-semibold text-dark-primary group-hover:text-neon-cyan text-glow">
                        {feature.title}
                      </h3>
                      {feature.isNew && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-neon-green/20 text-neon-green border border-neon-green/30">
                          New
                        </span>
                      )}
                    </div>
                    
                    <p className="text-sm text-dark-secondary mb-3">
                      {feature.description}
                    </p>
                    
                    <div className="flex items-center text-sm font-medium text-neon-cyan group-hover:text-neon-purple transition-colors">
                      <span>Explore</span>
                      <ArrowRightIcon className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-gradient-to-r from-neon-cyan/10 to-neon-purple/10 rounded-lg border border-neon-cyan/30 neon-glow-subtle">
        <div className="flex items-center space-x-3">
          <div className="bg-neon-cyan/20 p-2 rounded-full border border-neon-cyan/40">
            <AcademicCapIcon className="h-5 w-5 text-neon-cyan" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-dark-primary text-glow-cyan">AI Academic Coaching</h4>
            <p className="text-xs text-dark-secondary mt-1">
              These tools use advanced AI to analyze your learning patterns and provide personalized recommendations for academic success.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default DashboardNavigationCard;
