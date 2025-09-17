import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { LearningTracker } from '../../utils/learningTracker';

const InteractiveQuiz = ({ quiz, quizType, onComplete, topicId }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const quizSession = useRef(null);

  const questions = quiz?.questions || [];

  useEffect(() => {
    // Reset state when quiz changes
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowResults(false);
    setScore(0);
    
    // Start tracking quiz session
    if (topicId && questions.length > 0) {
      const sessionType = quizType === 'assessment' ? 'assessment' : 'quiz';
      quizSession.current = LearningTracker.startQuizSession(topicId, sessionType);
    }
  }, [quiz, quizType, topicId]);

  const handleAnswerSelect = (questionId, answerIndex) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      calculateAndShowResults();
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const calculateAndShowResults = async () => {
    let correctAnswers = 0;
    
    questions.forEach((question, index) => {
      const selectedAnswer = selectedAnswers[question.id || index];
      if (selectedAnswer === question.correctAnswer) {
        correctAnswers++;
      }
    });

    const percentage = Math.round((correctAnswers / questions.length) * 100);
    const finalScore = {
      correct: correctAnswers,
      total: questions.length,
      percentage
    };

    setScore(finalScore);
    setShowResults(true);

    // Track quiz completion with learning tracker
    if (quizSession.current && topicId) {
      try {
        await quizSession.current.stop(percentage, questions.length, correctAnswers);
      } catch (error) {
        console.error('Failed to track quiz completion:', error);
      }
    }

    // Call onComplete callback
    if (onComplete) {
      onComplete(finalScore);
    }
  };

  const resetQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowResults(false);
    setScore(0);
  };

  if (!quiz || !questions.length) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">No quiz questions available.</p>
      </div>
    );
  }

  if (showResults) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-8"
      >
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-6 mb-6">
          <h3 className="text-2xl font-bold mb-4">Quiz Complete!</h3>
          <div className="text-6xl font-bold mb-4">
            <span className={score.percentage >= 70 ? 'text-green-500' : score.percentage >= 50 ? 'text-yellow-500' : 'text-red-500'}>
              {score.percentage}%
            </span>
          </div>
          <p className="text-lg text-gray-600 mb-4">
            You got {score.correct} out of {score.total} questions correct!
          </p>
          {score.percentage >= 70 && (
            <p className="text-green-600 font-medium">Excellent work! 🎉</p>
          )}
          {score.percentage >= 50 && score.percentage < 70 && (
            <p className="text-yellow-600 font-medium">Good job! Keep practicing! 👍</p>
          )}
          {score.percentage < 50 && (
            <p className="text-red-600 font-medium">Keep studying and try again! 📚</p>
          )}
        </div>
        <button
          onClick={resetQuiz}
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition-colors"
        >
          Take Quiz Again
        </button>
      </motion.div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const isAnswered = selectedAnswers.hasOwnProperty(currentQuestion.id || currentQuestionIndex);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-600">
            Question {currentQuestionIndex + 1} of {questions.length}
          </span>
          <span className="text-sm text-gray-600">
            {Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}% Complete
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestionIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-lg shadow-lg p-6 mb-6"
        >
          <h3 className="text-xl font-bold mb-6 text-gray-800">
            {currentQuestion.question}
          </h3>

          <div className="space-y-3">
            {currentQuestion.options?.map((option, index) => {
              const isSelected = selectedAnswers[currentQuestion.id || currentQuestionIndex] === index;
              return (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleAnswerSelect(currentQuestion.id || currentQuestionIndex, index)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center">
                    <div className={`w-4 h-4 rounded-full border-2 mr-3 flex-shrink-0 ${
                      isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                    }`}>
                      {isSelected && (
                        <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
                      )}
                    </div>
                    <span className="font-medium">{option}</span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex justify-between items-center">
        <button
          onClick={handlePreviousQuestion}
          disabled={currentQuestionIndex === 0}
          className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Previous
        </button>

        <span className="text-sm text-gray-600">
          {Object.keys(selectedAnswers).length} of {questions.length} answered
        </span>

        <button
          onClick={handleNextQuestion}
          disabled={!isAnswered}
          className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {currentQuestionIndex === questions.length - 1 ? 'Finish Quiz' : 'Next'}
        </button>
      </div>
    </div>
  );
};

export default InteractiveQuiz;
