/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        'anime': ['Noto Sans JP', 'Inter', 'system-ui', 'sans-serif'],
        'heading': ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
        'body': ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Dark theme colors
        'dark': {
          'primary': '#000000',
          'secondary': '#0a0a0a', 
          'tertiary': '#111111',
          'quaternary': '#1a1a1a',
          'accent': '#00ffff',
          'muted': '#9ca3af'
        },
        // Custom anime-inspired color palette
        'anime': {
          'purple': '#8B5CF6',
          'pink': '#EC4899',
          'blue': '#3B82F6',
          'cyan': '#06B6D4',
          'green': '#10B981',
          'yellow': '#F59E0B',
          'red': '#EF4444',
          'orange': '#F97316'
        },
        // Glassmorphism colors
        'glass': {
          'white': 'rgba(255, 255, 255, 0.05)',
          'black': 'rgba(0, 0, 0, 0.05)',
          'purple': 'rgba(139, 92, 246, 0.1)',
          'blue': 'rgba(59, 130, 246, 0.1)',
          'pink': 'rgba(236, 72, 153, 0.1)'
        },
        // Neon colors for dark theme
        'neon': {
          'cyan': '#00ffff',
          'purple': '#8b5cf6',
          'pink': '#ec4899',
          'green': '#10b981',
          'yellow': '#f59e0b',
          'blue': '#3b82f6'
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'anime-gradient': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'glass-gradient': 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
        'dark-gradient': 'linear-gradient(135deg, #000000 0%, #0a0a0a 50%, #111111 100%)'
      },
      backdropBlur: {
        'xs': '2px',
        'sm': '4px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '24px',
        '3xl': '40px'
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
        'glass-lg': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        'neon-purple': '0 0 20px rgba(139, 92, 246, 0.6)',
        'neon-pink': '0 0 20px rgba(236, 72, 153, 0.6)',
        'neon-blue': '0 0 20px rgba(59, 130, 246, 0.6)',
        'anime-card': '0 10px 30px rgba(0, 0, 0, 0.1), 0 0 20px rgba(139, 92, 246, 0.1)'
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'bounce-subtle': 'bounce-subtle 2s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'shimmer': 'shimmer 2.5s ease-in-out infinite',
        'typing': 'typing 1.5s ease-in-out infinite',
        'slide-in-right': 'slide-in-right 0.5s ease-out',
        'slide-in-left': 'slide-in-left 0.5s ease-out',
        'fade-in-up': 'fade-in-up 0.6s ease-out'
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' }
        },
        'bounce-subtle': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' }
        },
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(139, 92, 246, 0.5)' },
          '100%': { boxShadow: '0 0 20px rgba(139, 92, 246, 0.8)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' }
        },
        typing: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.3 }
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)', opacity: 0 },
          '100%': { transform: 'translateX(0)', opacity: 1 }
        },
        'slide-in-left': {
          '0%': { transform: 'translateX(-100%)', opacity: 0 },
          '100%': { transform: 'translateX(0)', opacity: 1 }
        },
        'fade-in-up': {
          '0%': { transform: 'translateY(20px)', opacity: 0 },
          '100%': { transform: 'translateY(0)', opacity: 1 }
        }
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem'
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem'
      }
    },
  },
  plugins: [
    require('daisyui')
  ],
  daisyui: {
    themes: [
      {
        'anime-light': {
          'primary': '#8B5CF6',          // Anime purple
          'primary-focus': '#7C3AED',    // Darker purple
          'primary-content': '#FFFFFF',   // White text on purple
          'secondary': '#EC4899',         // Anime pink
          'secondary-focus': '#DB2777',   // Darker pink
          'secondary-content': '#FFFFFF', // White text on pink
          'accent': '#06B6D4',           // Cyan accent
          'accent-focus': '#0891B2',     // Darker cyan
          'accent-content': '#FFFFFF',   // White text on cyan
          'neutral': '#374151',          // Gray-700
          'neutral-focus': '#1F2937',    // Gray-800
          'neutral-content': '#F9FAFB',  // Gray-50
          'base-100': '#FFFFFF',         // Pure white
          'base-200': '#F8FAFC',         // Slightly off-white
          'base-300': '#E2E8F0',         // Light gray
          'base-content': '#1E293B',     // Dark gray text
          'info': '#3B82F6',            // Blue
          'success': '#10B981',         // Green
          'warning': '#F59E0B',         // Amber
          'error': '#EF4444',           // Red
        },
        'anime-dark': {
          'primary': '#A855F7',          // Lighter purple for dark mode
          'primary-focus': '#9333EA',    // Purple focus
          'primary-content': '#FFFFFF',   // White text
          'secondary': '#F472B6',        // Light pink
          'secondary-focus': '#EC4899',  // Pink focus
          'secondary-content': '#FFFFFF', // White text
          'accent': '#22D3EE',          // Light cyan
          'accent-focus': '#06B6D4',    // Cyan focus
          'accent-content': '#0F172A',  // Dark text on light accent
          'neutral': '#64748B',         // Slate-500
          'neutral-focus': '#475569',   // Slate-600
          'neutral-content': '#F1F5F9', // Slate-100
          'base-100': '#0F172A',        // Slate-900 (very dark)
          'base-200': '#1E293B',        // Slate-800
          'base-300': '#334155',        // Slate-700
          'base-content': '#F8FAFC',    // Slate-50 (light text)
          'info': '#60A5FA',           // Light blue
          'success': '#34D399',        // Light green
          'warning': '#FBBF24',        // Light amber
          'error': '#F87171',          // Light red
        }
      },
      'light',
      'dark',
      'cupcake',
      'synthwave',
      'cyberpunk'
    ],
    darkTheme: 'anime-dark',
    base: true,
    styled: true,
    utils: true,
    rtl: false,
    prefix: '',
    logs: true,
  },
}
