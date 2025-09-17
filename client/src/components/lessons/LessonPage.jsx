import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  LightBulbIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChatBubbleLeftRightIcon,
  HeartIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { useGame } from '../../contexts/GameContext';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-hot-toast';

const LessonPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { awardExperience, awardCoins, updateStreak } = useGame();
  const { user } = useAuth();

  const [lesson, setLesson] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [lessonComplete, setLessonComplete] = useState(false);
  const [isCharacterThinking, setIsCharacterThinking] = useState(false);

  // Demo lesson data
  const demoLesson = {
    id: id || '1',
    title: 'JavaScript Arrays Fundamentals',
    subject: 'Programming',
    difficulty: 'Beginner',
    estimatedTime: '15 minutes',
    steps: [
      {
        type: 'explanation',
        title: 'What are Arrays?',
        content: 'Arrays are ordered collections of items in JavaScript. Think of them like a shopping list where each item has a position!',
        example: 'const fruits = ["apple", "banana", "orange"];',
        characterComment: 'Arrays are like magical containers that hold multiple treasures! 🎁'
      },
      {
        type: 'interactive',
        title: 'Creating Your First Array',
        content: 'Let\'s create an array of your favorite colors. Try creating an array with at least 3 colors:',
        question: 'Create an array called "favoriteColors" with your three favorite colors',
        hint: 'Use square brackets and separate items with commas: ["color1", "color2", "color3"]',
        expectedAnswer: 'const favoriteColors = ["red", "blue", "green"];',
        characterComment: 'Wonderful! You\'re already thinking like a programmer! 🌈'
      },
      {
        type: 'quiz',
        title: 'Array Methods Quiz',
        content: 'Which method would you use to add an item to the end of an array?',
        options: ['push()', 'pop()', 'shift()', 'unshift()'],
        correctAnswer: 0,
        explanation: 'push() adds an element to the end of an array. Great job!',
        characterComment: 'Excellent! You\'re mastering array methods like a true coding ninja! 🥷'
      },
      {
        type: 'practice',
        title: 'Practice Challenge',
        content: 'Now let\'s practice! Create an array of numbers and use the push() method to add a new number.',
        hint: 'Start with an array like [1, 2, 3] and use arrayName.push(4)',
        characterComment: 'You\'re doing amazingly well! Keep up this energy! ⚡'
      }
    ]
  };

  useEffect(() => {
    // Load lesson data (would normally fetch from API)
    setLesson(demoLesson);
  }, [id, user]);

  const handleNextStep = async () => {
    if (currentStep < lesson.steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setUserAnswer('');
      setShowHint(false);
    } else {
      // Lesson complete
      setLessonComplete(true);
      await handleLessonComplete();
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setUserAnswer('');
      setShowHint(false);
    }
  };

  const handleLessonComplete = async () => {
    const baseXP = 100;
    const bonusXP = lesson.difficulty === 'Beginner' ? 50 : lesson.difficulty === 'Intermediate' ? 100 : 150;
    const totalXP = baseXP + bonusXP;
    
    await awardExperience(totalXP, `Completed: ${lesson.title}`);
    await awardCoins(25, 'Lesson completion bonus');
    await updateStreak();

    toast.success('Lesson completed! 🎊');
  };

  const handleAnswerSubmit = () => {
    const currentStepData = lesson.steps[currentStep];
    
    if (currentStepData.type === 'quiz') {
      // Handle quiz answer
      const isCorrect = parseInt(userAnswer) === currentStepData.correctAnswer;
      if (isCorrect) {
        toast.success('Correct! 🎉');
        setTimeout(handleNextStep, 2000);
      } else {
        toast.error('Not quite right. Try again! 💪');
      }
    } else {
      // Handle other answer types
      if (userAnswer.trim()) {
        toast.success('Great work! 👏');
        setTimeout(handleNextStep, 2000);
      }
    }
  };

  if (!lesson) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Loading lesson...</div>
      </div>
    );
  }

  const currentStepData = lesson.steps[currentStep];
  const progressPercentage = ((currentStep + 1) / lesson.steps.length) * 100;

  return (
    <div className="min-h-screen px-4 pt-20 pb-12">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass mb-8"
        >
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn btn-ghost text-white hover:bg-white/20"
            >
              <ArrowLeftIcon className="w-5 h-5 mr-2" />
              Back to Dashboard
            </button>
            
            <div className="text-center">
              <h1 className="text-2xl font-anime font-bold text-white">{lesson.title}</h1>
              <p className="text-white/60 text-sm">{lesson.subject} • {lesson.difficulty}</p>
            </div>

            <div className="text-white/80 text-sm">
              Step {currentStep + 1} of {lesson.steps.length}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-white/60 mb-2">
              <span>Progress</span>
              <span>{Math.round(progressPercentage)}%</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPercentage}%` }}
                transition={{ duration: 0.5 }}
                className="bg-gradient-to-r from-anime-purple to-anime-pink h-full rounded-full shadow-neon-purple"
              />
            </div>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.5 }}
              className="bg-glass-white backdrop-blur-lg rounded-3xl p-8 border border-white/20 shadow-glass"
            >
              <h2 className="text-3xl font-anime font-bold text-white mb-6">
                {currentStepData.title}
              </h2>

              <div className="prose prose-invert max-w-none mb-8">
                <p className="text-white/80 text-lg leading-relaxed">
                  {currentStepData.content}
                </p>
                
                {currentStepData.example && (
                  <div className="bg-black/30 rounded-2xl p-4 mt-4 border border-white/20">
                    <code className="text-anime-cyan font-mono">
                      {currentStepData.example}
                    </code>
                  </div>
                )}
              </div>

              {/* Interactive Elements */}
              {currentStepData.type === 'quiz' && (
                <div className="space-y-4">
                  {currentStepData.options.map((option, index) => (
                    <motion.button
                      key={index}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setUserAnswer(index.toString())}
                      className={`w-full p-4 text-left rounded-2xl border transition-all duration-300 ${
                        userAnswer === index.toString()
                          ? 'bg-anime-purple/30 border-anime-purple text-white'
                          : 'bg-white/10 border-white/20 text-white/80 hover:border-white/40'
                      }`}
                    >
                      <span className="font-semibold mr-3">{String.fromCharCode(65 + index)}.</span>
                      {option}
                    </motion.button>
                  ))}
                </div>
              )}

              {(currentStepData.type === 'interactive' || currentStepData.type === 'practice') && (
                <div className="space-y-4">
                  <textarea
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="Type your code here..."
                    className="w-full h-32 bg-black/30 border border-white/20 rounded-2xl p-4 text-white font-mono focus:border-anime-purple focus:outline-none resize-none"
                  />
                  
                  {showHint && currentStepData.hint && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-yellow-500/20 border border-yellow-500/40 rounded-2xl p-4"
                    >
                      <div className="flex items-start space-x-3">
                        <LightBulbIcon className="w-5 h-5 text-yellow-300 mt-0.5" />
                        <p className="text-yellow-100 text-sm">{currentStepData.hint}</p>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between mt-8">
                <div className="flex space-x-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handlePreviousStep}
                    disabled={currentStep === 0}
                    className="btn btn-ghost text-white hover:bg-white/20 disabled:opacity-50"
                  >
                    <ArrowLeftIcon className="w-5 h-5 mr-2" />
                    Previous
                  </motion.button>

                  {currentStepData.hint && !showHint && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowHint(true)}
                      className="btn btn-outline border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/20"
                    >
                      <LightBulbIcon className="w-5 h-5 mr-2" />
                      Show Hint
                    </motion.button>
                  )}
                </div>

                <div className="flex space-x-4">
                  {(currentStepData.type === 'quiz' || 
                    currentStepData.type === 'interactive' || 
                    currentStepData.type === 'practice') && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleAnswerSubmit}
                      disabled={!userAnswer.trim()}
                      className="btn btn-primary bg-gradient-to-r from-anime-cyan to-anime-green border-none disabled:opacity-50"
                    >
                      <CheckCircleIcon className="w-5 h-5 mr-2" />
                      Submit
                    </motion.button>
                  )}

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleNextStep}
                    className="btn btn-primary bg-gradient-to-r from-anime-purple to-anime-pink border-none"
                  >
                    {currentStep === lesson.steps.length - 1 ? 'Complete Lesson' : 'Next'}
                    <ArrowRightIcon className="w-5 h-5 ml-2" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Character Sidebar */}
          <div className="space-y-6">
            {/* AI Tutor Display */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
            >
              <div className="text-center">
                <motion.div
                  animate={{ 
                    y: [-5, 5, -5],
                    rotate: [0, 2, -2, 0]
                  }}
                  transition={{ duration: 4, repeat: Infinity }}
                  className="text-8xl mb-4"
                >
                  🤖
                </motion.div>
                
                <h3 className="text-xl font-bold text-white mb-2">
                  Smart Tutor AI
                </h3>
                
                {/* AI Status */}
                <div className="flex items-center justify-center space-x-2 mb-4">
                  <div className="w-3 h-3 rounded-full bg-green-400"></div>
                  <span className="text-white/60 text-sm">
                    Ready to help you learn!
                  </span>
                </div>

                {/* AI Message */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white/10 rounded-2xl p-4 border border-white/20"
                >
                  <div className="flex items-start space-x-3">
                    <ChatBubbleLeftRightIcon className="w-5 h-5 text-anime-cyan mt-1" />
                    <p className="text-white/80 text-sm leading-relaxed">
                      Hi {user?.username}! I'm excited to help you learn about {lesson?.title}! Let's make this fun! ✨
                    </p>
                  </div>
                </motion.div>
              </div>
            </motion.div>

            {/* Lesson Progress */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
            >
              <h3 className="text-lg font-bold text-white mb-4 flex items-center">
                <SparklesIcon className="w-5 h-5 mr-2 text-yellow-300" />
                Lesson Steps
              </h3>
              
              <div className="space-y-3">
                {lesson.steps.map((step, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ x: 5 }}
                    className={`flex items-center space-x-3 p-3 rounded-xl transition-all duration-300 ${
                      index === currentStep
                        ? 'bg-anime-purple/30 border border-anime-purple/50'
                        : index < currentStep
                        ? 'bg-green-500/20 border border-green-500/30'
                        : 'bg-white/5 border border-white/10'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      index < currentStep
                        ? 'bg-green-500 text-white'
                        : index === currentStep
                        ? 'bg-anime-purple text-white'
                        : 'bg-white/20 text-white/60'
                    }`}>
                      {index < currentStep ? (
                        <CheckCircleIcon className="w-5 h-5" />
                      ) : (
                        <span className="text-sm font-bold">{index + 1}</span>
                      )}
                    </div>
                    <div>
                      <div className="text-white font-medium text-sm">{step.title}</div>
                      <div className="text-white/60 text-xs capitalize">{step.type}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Lesson Info */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="bg-glass-white backdrop-blur-lg rounded-3xl p-6 border border-white/20 shadow-glass"
            >
              <h3 className="text-lg font-bold text-white mb-4">Lesson Info</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-white/60">Subject</span>
                  <span className="text-white">{lesson.subject}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Difficulty</span>
                  <span className="text-white">{lesson.difficulty}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Est. Time</span>
                  <span className="text-white">{lesson.estimatedTime}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Lesson Complete Modal */}
        <AnimatePresence>
          {lessonComplete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="bg-glass-white backdrop-blur-lg rounded-3xl p-8 border border-white/20 max-w-md w-full mx-4 text-center"
              >
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.6 }}
                  className="text-8xl mb-6"
                >
                  🎉
                </motion.div>
                
                <h2 className="text-3xl font-anime font-bold text-white mb-4">
                  Lesson Complete!
                </h2>
                
                <p className="text-white/80 mb-6">
                  Amazing work! You've successfully completed {lesson.title}
                </p>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-white/10 rounded-2xl p-4">
                    <div className="text-2xl mb-1">⭐</div>
                    <div className="text-white font-bold">+150 XP</div>
                  </div>
                  <div className="bg-white/10 rounded-2xl p-4">
                    <div className="text-2xl mb-1">🪙</div>
                    <div className="text-white font-bold">+25 Coins</div>
                  </div>
                </div>

                <div className="flex space-x-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate('/dashboard')}
                    className="flex-1 btn btn-primary bg-gradient-to-r from-anime-purple to-anime-pink border-none"
                  >
                    Dashboard
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate('/lessons')}
                    className="flex-1 btn btn-outline border-white/30 text-white hover:bg-white/20"
                  >
                    Next Lesson
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default LessonPage;
