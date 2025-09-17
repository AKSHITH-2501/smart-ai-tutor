# 🤖 Smart Tutor AI

> An intelligent, AI-powered educational platform that generates personalized lessons and provides interactive learning experiences.

![Smart Tutor AI](https://img.shields.io/badge/AI-Powered-blue)
![React](https://img.shields.io/badge/React-18-61dafb)
![Node.js](https://img.shields.io/badge/Node.js-Express-green)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248)
![Gemini AI](https://img.shields.io/badge/AI-Gemini--1.5--Flash-purple)

## 🌟 Features

### 🎓 **AI-Powered Learning**
- **Dynamic Lesson Generation**: Create customized lessons on any topic using Google's Gemini AI
- **Multi-Type Assessments**: Practice questions, assessments, and true/false quizzes
- **Adaptive Difficulty**: Content adjusts to your learning level
- **Real-time Feedback**: Instant scoring and detailed explanations

### 🎮 **Gamified Experience**
- **XP System**: Earn experience points for completing lessons and quizzes
- **Level Progression**: Advance through levels as you learn
- **Achievement Badges**: Unlock badges for milestones and streaks
- **Progress Tracking**: Detailed analytics of your learning journey

### 🚀 **Modern Tech Stack**
- **Frontend**: React 18 with Vite, TailwindCSS, Framer Motion
- **Backend**: Node.js, Express.js, MongoDB
- **AI Integration**: Google Gemini AI for content generation
- **Authentication**: JWT-based secure authentication
- **Real-time Features**: WebSocket support for live interactions

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- Google Gemini API key

### 1. Clone the Repository
```bash
git clone <repository-url>
cd Smart-Tutor
```

### 2. Server Setup
```bash
cd server
npm install
```

Create a `.env` file in the server directory:
```env
# Database
MONGODB_URI=mongodb://localhost:27017/smart-tutor-ai
# or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/smart-tutor-ai

# JWT
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d

# Google Gemini AI
GEMINI_API_KEY=your-gemini-api-key-here

# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX_REQUESTS=500
```

### 3. Client Setup
```bash
cd ../client
npm install
```

Create a `.env` file in the client directory:
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=Smart Tutor AI
```

### 4. Start the Application

**Start the server:**
```bash
cd server
npm start
```

**Start the client (in a new terminal):**
```bash
cd client
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Lesson Generation
- `POST /api/questions/generate-topic-lessons` - Generate AI-powered lessons
- `GET /api/lessons` - Get user's lessons
- `PUT /api/lessons/:id` - Update lesson progress

### Gamification
- `POST /api/gamification/award-points` - Award experience points
- `GET /api/gamification/leaderboard` - Get leaderboard
- `POST /api/gamification/complete-challenge` - Complete daily challenges

### AI Features
- `POST /api/ai/chat` - Chat with AI tutor
- `POST /api/ai/generate-lesson` - Generate custom lessons
- `POST /api/ai/gemini/tutor-response` - Get AI tutor responses

## 🏗️ Project Structure

```
Smart-Tutor/
├── client/                          # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/               # Authentication components
│   │   │   ├── dashboard/          # Dashboard & analytics
│   │   │   ├── lessons/            # Lesson generation & display
│   │   │   ├── quizzes/            # Interactive quiz components
│   │   │   ├── game/               # Gamification features
│   │   │   ├── layout/             # Navigation & layout
│   │   │   ├── home/               # Landing page
│   │   │   ├── features/           # Upcoming features showcase
│   │   │   └── ui/                 # Reusable UI components
│   │   ├── contexts/               # React Context providers
│   │   ├── services/               # API calls & external services
│   │   └── assets/                 # Static assets
│   └── public/                     # Public assets
│
├── server/                         # Node.js Backend
│   ├── routes/
│   │   ├── auth.js                # Authentication routes
│   │   ├── lessons.js             # Lesson management
│   │   ├── questions.js           # AI question generation
│   │   ├── gamification.js        # Points, badges, leaderboard
│   │   ├── ai.js                  # AI tutor interactions
│   │   └── users.js               # User management
│   ├── services/
│   │   ├── aiService.js           # Google Gemini AI integration
│   │   ├── gamificationService.js # Game mechanics
│   │   └── notebookQuestionGeneration.js # Advanced lesson generation
│   ├── models/
│   │   ├── User.js                # User schema
│   │   ├── Lesson.js              # Lesson schema
│   │   ├── TopicLessonPlan.js     # Generated lesson plans
│   │   ├── GameData.js            # User game progress
│   │   └── UserProgress.js        # Learning analytics
│   ├── middleware/
│   │   ├── auth.js                # JWT authentication
│   │   └── errorHandler.js        # Global error handling
│   └── scripts/                   # Database utilities
└── README.md                      # This file
```

## 🔧 Key Technologies

### Frontend
- **React 18**: Modern React with hooks and functional components
- **Vite**: Lightning-fast build tool and dev server
- **TailwindCSS**: Utility-first CSS framework with custom animations
- **Framer Motion**: Smooth animations and transitions
- **Heroicons**: Beautiful SVG icons
- **React Router**: Client-side routing
- **Axios**: HTTP client for API calls

### Backend
- **Node.js & Express**: Server runtime and web framework
- **MongoDB & Mongoose**: Database and ODM
- **JWT**: Secure authentication tokens
- **Google Generative AI**: Gemini AI integration for content generation
- **Helmet**: Security middleware
- **CORS**: Cross-origin resource sharing
- **Express Rate Limit**: API rate limiting
- **Socket.io**: Real-time communication

### AI & Content Generation
- **Google Gemini AI (gemini-1.5-flash)**: Advanced language model for:
  - Lesson content generation
  - Quiz question creation
  - Personalized tutoring responses
  - Educational explanations and examples

## 🎯 Core Features Deep Dive

### 1. AI Lesson Generation
The system uses Google's Gemini AI to create comprehensive lessons:
- **Topic-based Generation**: Enter any subject and topic
- **Difficulty Levels**: Beginner, Intermediate, Advanced
- **Multi-format Content**: Explanations, examples, practice questions
- **Assessment Types**: Multiple choice, true/false, assessment questions
- **Progress Tracking**: Monitor completion and performance

### 2. Interactive Quiz System
- **Real-time Scoring**: Instant feedback on answers
- **Detailed Explanations**: Learn from mistakes with AI-generated explanations
- **Multiple Quiz Types**: Practice, Assessment, True/False
- **Performance Analytics**: Track scores and improvement over time

### 3. Gamification Engine
- **Experience Points (XP)**: Earn points for learning activities
- **Level System**: Progress through levels with increasing challenges
- **Daily Challenges**: Complete tasks for bonus XP
- **Leaderboards**: Compete with other learners
- **Achievement Badges**: Unlock rewards for milestones

### 4. Smart Dashboard
- **Learning Analytics**: Visual progress tracking
- **Recent Activity**: Quick access to recent lessons
- **Performance Metrics**: Completion rates, scores, streaks
- **Quick Actions**: Fast navigation to key features

## 🚀 Upcoming Features

### 🎤 Voice Recognition AI (Coming Soon - 75% Complete)
- Natural voice interaction with AI tutor
- Speech-to-text for hands-free learning
- Voice-guided lesson navigation

### 🥽 AR Learning Experience (Q1 2026)
- Immersive 3D educational content
- Virtual laboratory environments
- Interactive 3D models and simulations

### ⚡ Real-time Code Execution (Beta Testing - 90% Complete)
- In-browser code editor with syntax highlighting
- Live code execution and debugging
- Interactive programming tutorials

### 🌍 Multi-language Support (Q2 2026)
- Interface translation for 50+ languages
- AI tutoring in multiple languages
- Cultural adaptation of content

### 📊 Advanced Analytics
- Detailed learning path recommendations
- Performance prediction algorithms
- Personalized study schedules

### 🎓 Certification System
- Industry-recognized certificates
- Skill assessments and validation
- Digital badge integration

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines
- Follow existing code style and conventions
- Add tests for new features
- Update documentation as needed
- Ensure all tests pass before submitting

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support & Issues

- **Bug Reports**: [GitHub Issues](issues-url)
- **Feature Requests**: [GitHub Discussions](discussions-url)
- **Documentation**: [Wiki](wiki-url)

## 🙏 Acknowledgments

- **Google Gemini AI** for powering our content generation
- **React Team** for the amazing frontend framework
- **MongoDB** for reliable data storage
- **Tailwind CSS** for beautiful, responsive design
- **Framer Motion** for smooth animations

## 📊 Project Status

- ✅ **Core Features**: Lesson generation, quizzes, gamification
- ✅ **Authentication**: Secure user management
- ✅ **AI Integration**: Google Gemini AI powered content
- ✅ **Responsive Design**: Mobile-first UI/UX
- 🚧 **Voice Features**: In development
- 🚧 **Real-time Code**: Beta testing
- 📋 **AR Learning**: Planning phase

---

<div align="center">

**Smart Tutor AI** - Making learning intelligent, interactive, and fun! 🚀

[Live Demo](demo-url) • [Documentation](docs-url) • [API Reference](api-url)

</div>
