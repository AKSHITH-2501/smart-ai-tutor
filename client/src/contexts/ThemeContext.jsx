import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('anime-light');
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Load theme from localStorage or system preference
    const savedTheme = localStorage.getItem('smart-tutor-theme');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme) {
      setTheme(savedTheme);
      setIsDarkMode(savedTheme.includes('dark'));
    } else if (systemDark) {
      setTheme('anime-dark');
      setIsDarkMode(true);
    }
  }, []);

  useEffect(() => {
    // Apply theme to document
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('smart-tutor-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const newTheme = isDarkMode ? 'anime-light' : 'anime-dark';
    setTheme(newTheme);
    setIsDarkMode(!isDarkMode);
  };

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    setIsDarkMode(newTheme.includes('dark') || newTheme === 'dark');
  };

  const value = {
    theme,
    isDarkMode,
    toggleTheme,
    changeTheme,
    availableThemes: [
      'anime-light',
      'anime-dark', 
      'light',
      'dark',
      'cupcake',
      'synthwave',
      'cyberpunk'
    ]
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};
