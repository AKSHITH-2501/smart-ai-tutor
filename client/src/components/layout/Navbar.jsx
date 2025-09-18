import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { useGame } from '../../contexts/GameContext';
import { useTheme } from '../../contexts/ThemeContext_new';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();
  const { gameData } = useGame();
  const { isDark, toggleTheme } = useTheme();

  const navItems = [
    { path: '/', label: 'Home', icon: '🏠', hideWhenAuthenticated: true },
    { path: '/dashboard', label: 'Dashboard', icon: '📊', authRequired: true },
    { path: '/generate-lessons', label: 'Generate Lessons', icon: '🎓', authRequired: true, featured: true },
    { path: '/game', label: 'Progress', icon: '📈', authRequired: true },
    { path: '/settings', label: 'Settings', icon: '⚙️', authRequired: true },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <motion.nav
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="fixed top-0 left-0 right-0 z-50 nav-dark border-b border-dark"
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 text-dark-primary text-xl font-bold hover:text-dark-accent transition-colors">
            <span className="text-2xl">🎓</span>
            <span className="text-glow-cyan">Smart Tutor AI</span>
          </Link>

          {/* Navigation Links (Desktop) */}
          <div className="hidden md:flex items-center space-x-6">
            {navItems
              .filter(item => 
                (!item.authRequired || isAuthenticated) && 
                (!item.hideWhenAuthenticated || !isAuthenticated)
              )
              .map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    location.pathname === item.path
                      ? 'bg-white/20 text-white'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}

            {/* Auth Section */}
            <div className="flex items-center space-x-3">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="btn-dark-secondary p-2 rounded-lg hover:neon-glow-cyan transition-all duration-300"
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? (
                  <SunIcon className="w-5 h-5 text-dark-accent" />
                ) : (
                  <MoonIcon className="w-5 h-5 text-dark-accent" />
                )}
              </button>

              {isAuthenticated ? (
                <div className="flex items-center space-x-4">
                  {/* User Level & Coins */}
                  <div className="flex items-center space-x-4 text-dark-secondary text-sm">
                    <div className="flex items-center space-x-1">
                      <span>⭐</span>
                      <span className="text-glow-cyan">Lv.{gameData?.level || 1}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span>🪙</span>
                      <span className="text-glow-purple">{gameData?.coins || 0}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="btn-dark-secondary px-4 py-2 rounded-lg text-sm hover:neon-glow-purple transition-all duration-300"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Link 
                    to="/login" 
                    className="btn-dark-secondary px-3 py-2 rounded-lg text-sm font-medium hover:neon-glow-cyan transition-all duration-300"
                  >
                    Login
                  </Link>
                  <Link 
                    to="/register" 
                    className="btn-dark-primary px-4 py-2 rounded-lg text-sm font-semibold hover:neon-glow-purple transition-all duration-300"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button className="text-white p-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

        </div>
      </div>
    </motion.nav>
  );
};

export default Navbar;
