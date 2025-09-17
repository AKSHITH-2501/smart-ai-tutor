import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { questionsAPI } from '../../services/api';
import InteractiveQuiz from '../quizzes/InteractiveQuiz';
import LessonPlanManager from './LessonPlanManager';

const TopicLessonGenerator = () => {
  const [topicName, setTopicName] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLessons, setGeneratedLessons] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [currentSection, setCurrentSection] = useState('introduction'); // introduction, explanation, examples, quizzes
  const [recentLessons, setRecentLessons] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const lessonsRef = useRef(null);
  
  // Lesson Plan Manager
  const lessonPlanManager = LessonPlanManager();

  // Load recent lessons on component mount
  useEffect(() => {
    loadRecentLessons();
  }, []);

  const loadRecentLessons = async () => {
    try {
      setLoadingRecent(true);
      const result = await questionsAPI.getRecentLessons(5);
      if (result.success && result.data) {
        setRecentLessons(Array.isArray(result.data) ? result.data : []);
      } else {
        setRecentLessons([]);
      }
    } catch (error) {
      console.error('Failed to load recent lessons:', error);
      setRecentLessons([]);
    } finally {
      setLoadingRecent(false);
    }
  };

  const popularTopics = [
    'OOP in Python',
    'Data Structures',
    'Web Development',
    'Machine Learning',
    'Database Design',
    'React.js',
    'Node.js APIs',
    'JavaScript ES6+'
  ];

  const handleGenerateLessons = async () => {
    if (!topicName.trim()) {
      toast.error('Please enter a topic name');
      return;
    }

    setIsGenerating(true);
    setGeneratedLessons(null);

    // Show enhanced loading message with progress simulation
    toast.loading('🤖 AI is generating 4 comprehensive lessons with Gemini 2.5 Flash... This takes 3-5 minutes for quality content. Please wait! ✨', {
      id: 'lesson-generation',
      duration: Infinity
    });

    // Optional: Add progress updates after delays to keep user engaged
    setTimeout(() => {
      toast.loading('📚 Lesson 1/4: Generating core concepts...', { id: 'lesson-generation', duration: Infinity });
    }, 30000); // After 30 seconds

    setTimeout(() => {
      toast.loading('📖 Lesson 2/4: Creating practical examples...', { id: 'lesson-generation', duration: Infinity });
    }, 90000); // After 1.5 minutes

    setTimeout(() => {
      toast.loading('🧩 Lesson 3/4: Building interactive quizzes...', { id: 'lesson-generation', duration: Infinity });
    }, 150000); // After 2.5 minutes

    setTimeout(() => {
      toast.loading('✨ Lesson 4/4: Finalizing comprehensive content...', { id: 'lesson-generation', duration: Infinity });
    }, 210000); // After 3.5 minutes

    try {
      const result = await questionsAPI.generateTopicLessons(topicName.trim(), difficulty);

      if (result.success) {
        setGeneratedLessons(result.data);
        
        // Save to lesson plans automatically
        const planId = lessonPlanManager.saveLessonPlan({
          topic: topicName.trim(),
          difficulty: difficulty,
          lessons: result.data.lessons
        });
        
        // Scroll to lessons section after generation
        setTimeout(() => {
          if (lessonsRef.current) {
            lessonsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 500);
        
        toast.dismiss('lesson-generation');
        toast.success(`Generated ${result.data.totalLessons} lessons for ${topicName}! Saved to database 📚`);
        
        // Refresh lesson plans and recent lessons
        loadRecentLessons();
        lessonPlanManager.loadLessonPlansFromDB();
      } else {
        toast.dismiss('lesson-generation');
        toast.error(result.message || 'Failed to generate lessons');
      }
    } catch (error) {
      console.error('Lesson generation error:', error);
      
      toast.dismiss('lesson-generation');
      
      // Specific error messages for better UX
      if (error.code === 'ECONNABORTED') {
        toast.error('Lesson generation is taking longer than expected. Please try a simpler topic or try again later.');
      } else if (error.response?.status === 401) {
        toast.error('Authentication error. Please refresh the page and try again.');
      } else if (error.response?.status >= 500) {
        toast.error('Server error. Please check if the backend is running.');
      } else {
        toast.error('Failed to generate lessons. Please try again.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleQuickTopic = (topic) => {
    setTopicName(topic);
  };

  const handleViewLesson = (lesson) => {
    setSelectedLesson(lesson);
  };

  const containerStyles = {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem',
    minHeight: '100vh'
  };

  const cardStyles = {
    background: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(15px)',
    borderRadius: '1rem',
    padding: '2rem',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37)',
    marginBottom: '2rem'
  };

  const inputStyles = {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '0.5rem',
    color: 'white',
    fontSize: '1rem',
    outline: 'none'
  };

  const buttonStyles = {
    background: 'linear-gradient(45deg, #8B5CF6, #EC4899)',
    border: 'none',
    color: 'white',
    padding: '0.75rem 2rem',
    borderRadius: '0.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'transform 0.2s'
  };

  if (selectedLesson) {
    return (
      <div style={containerStyles}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <button
            onClick={() => setSelectedLesson(null)}
            style={{
              ...buttonStyles,
              background: 'rgba(255, 255, 255, 0.2)',
              marginBottom: '2rem'
            }}
          >
            ← Back to Lessons
          </button>

          <div style={cardStyles}>
            <h1 style={{ color: 'white', fontSize: '2.5rem', marginBottom: '1rem' }}>
              Lesson {selectedLesson?.lessonNumber || 1}: {selectedLesson?.title || 'Loading...'}
            </h1>
            
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
              <span style={{ 
                background: 'rgba(139, 92, 246, 0.3)', 
                color: '#A78BFA', 
                padding: '0.5rem 1rem', 
                borderRadius: '2rem',
                fontSize: '0.875rem'
              }}>
                {String(selectedLesson?.difficulty || 'intermediate')}
              </span>
              <span style={{ 
                background: 'rgba(34, 197, 94, 0.3)', 
                color: '#4ADE80', 
                padding: '0.5rem 1rem', 
                borderRadius: '2rem',
                fontSize: '0.875rem'
              }}>
                {selectedLesson?.estimatedTime || '15 minutes'}
              </span>
            </div>

            {/* Content Section */}
            <div style={{ marginBottom: '3rem' }}>
              <h3 style={{ color: '#A78BFA', fontSize: '1.5rem', marginBottom: '1rem' }}>
                📚 Content
              </h3>
              
              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{ color: 'white', marginBottom: '0.5rem' }}>Introduction</h4>
                <div style={{ color: 'rgba(255, 255, 255, 0.8)', lineHeight: '1.6' }}>
                  {selectedLesson.content ? (
                    <div 
                      style={{ whiteSpace: 'pre-line' }}
                      dangerouslySetInnerHTML={{ 
                        __html: selectedLesson.content
                          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                          .replace(/\n/g, '<br>')
                      }} 
                    />
                  ) : (
                    'Introduction content is being generated...'
                  )}
                </div>
              </div>

              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{ color: 'white', marginBottom: '0.5rem' }}>Explanation</h4>
                <div style={{ color: 'rgba(255, 255, 255, 0.8)', lineHeight: '1.6' }}>
                  {selectedLesson.explanation ? (
                    <div 
                      style={{ whiteSpace: 'pre-line' }}
                      dangerouslySetInnerHTML={{ 
                        __html: selectedLesson.explanation
                          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                          .replace(/```javascript\n(.*?)\n```/gs, '<pre style="background: rgba(0, 0, 0, 0.3); padding: 1rem; border-radius: 0.5rem; color: #A78BFA; overflow: auto; font-size: 0.875rem; margin: 1rem 0;"><code>$1</code></pre>')
                          .replace(/`([^`]+)`/g, '<code style="background: rgba(0, 0, 0, 0.3); padding: 0.2rem 0.4rem; border-radius: 0.25rem; color: #A78BFA; font-size: 0.875rem;">$1</code>')
                          .replace(/\n/g, '<br>')
                      }} 
                    />
                  ) : (
                    'Detailed explanation coming soon...'
                  )}
                </div>
              </div>

              {selectedLesson.content?.codeExamples?.length > 0 && (
                <div style={{ marginBottom: '2rem' }}>
                  <h4 style={{ color: 'white', marginBottom: '1rem' }}>Code Examples</h4>
                  {selectedLesson.content?.codeExamples?.map((example, index) => (
                    <div key={index} style={{ marginBottom: '1rem' }}>
                      <pre style={{
                        background: 'rgba(0, 0, 0, 0.3)',
                        padding: '1rem',
                        borderRadius: '0.5rem',
                        color: '#A78BFA',
                        overflow: 'auto',
                        fontSize: '0.875rem'
                      }}>
                        {example.code}
                      </pre>
                      <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                        {example.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginBottom: '2rem' }}>
                <h4 style={{ color: 'white', marginBottom: '1rem' }}>Key Points</h4>
                <ul style={{ color: 'rgba(255, 255, 255, 0.8)', paddingLeft: '1.5rem' }}>
                  {selectedLesson.content?.keyPoints?.map((point, index) => (
                    <li key={index} style={{ marginBottom: '0.5rem', lineHeight: '1.5' }}>
                      {point}
                    </li>
                  )) || <li>Key points are being generated...</li>}
                </ul>
              </div>
            </div>

            {/* Quizzes Section */}
            <div style={{ marginBottom: '3rem' }}>
              <h3 style={{ color: '#F472B6', fontSize: '1.5rem', marginBottom: '1rem' }}>
                🧩 Interactive Quizzes
              </h3>
              
              <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
                {/* Assessment 1 - Practice Questions */}
                {selectedLesson.quizzes?.practice?.questions && selectedLesson.quizzes.practice.questions.length > 0 && (
                  <div 
                    onClick={() => {
                      console.log('Assessment 1 clicked!');
                      console.log('Available quizzes:', selectedLesson.quizzes);
                      setActiveQuiz('practice');
                      setCurrentSection('quizzes');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      background: 'rgba(139, 92, 246, 0.2)',
                      padding: '1rem',
                      borderRadius: '0.5rem',
                      border: '1px solid rgba(139, 92, 246, 0.3)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      transform: 'scale(1)',
                    }}
                    onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
                    onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                  >
                    <h4 style={{ color: '#A78BFA', marginBottom: '0.5rem' }}>Assessment 1</h4>
                    <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.875rem' }}>
                      {selectedLesson.quizzes.practice.questions.length} questions
                    </p>
                  </div>
                )}

                {/* Assessment 2 - Assessment Questions */}
                {selectedLesson.quizzes?.assessment?.questions && selectedLesson.quizzes.assessment.questions.length > 0 && (
                  <div 
                    onClick={() => {
                      console.log('Assessment 2 clicked!');
                      setActiveQuiz('assessment');
                      setCurrentSection('quizzes');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      background: 'rgba(34, 197, 94, 0.2)',
                      padding: '1rem',
                      borderRadius: '0.5rem',
                      border: '1px solid rgba(34, 197, 94, 0.3)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    <h4 style={{ color: '#4ADE80', marginBottom: '0.5rem' }}>Assessment 2</h4>
                    <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.875rem' }}>
                      {selectedLesson.quizzes.assessment.questions.length} questions
                    </p>
                  </div>
                )}

                {/* Assessment 3 - True/False (if available) */}
                {selectedLesson.quizzes?.trueFalse?.questions && selectedLesson.quizzes.trueFalse.questions.length > 0 && (
                  <div 
                    onClick={() => {
                      console.log('Assessment 3 clicked!');
                      setActiveQuiz('trueFalse');
                      setCurrentSection('quizzes');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      background: 'rgba(251, 191, 36, 0.2)',
                      padding: '1rem',
                      borderRadius: '0.5rem',
                      border: '1px solid rgba(251, 191, 36, 0.3)',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    <h4 style={{ color: '#FBBF24', marginBottom: '0.5rem' }}>Assessment 3</h4>
                    <p style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.875rem' }}>
                      {selectedLesson.quizzes.trueFalse.questions.length} questions
                    </p>
                  </div>
                )}
              </div>
              
              {/* Interactive Quiz Section */}
              {activeQuiz && (
                <div style={{ marginTop: '2rem' }}>
                  <div style={{ 
                    background: 'rgba(139, 92, 246, 0.1)', 
                    padding: '2rem', 
                    borderRadius: '1rem',
                    border: '1px solid rgba(139, 92, 246, 0.3)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h4 style={{ color: 'white', fontSize: '1.2rem' }}>
                        {activeQuiz === 'practice' && '🧩 Practice Quiz'}
                        {activeQuiz === 'assessment' && '� Assessment Quiz'}
                        {activeQuiz === 'trueFalse' && '✅ True/False Questions'}
                      </h4>
                      <button 
                        onClick={() => setActiveQuiz(null)}
                        style={{ 
                          background: 'rgba(255, 255, 255, 0.1)', 
                          border: 'none', 
                          color: 'white', 
                          padding: '0.5rem 1rem', 
                          borderRadius: '0.5rem',
                          cursor: 'pointer'
                        }}
                      >
                        Close Quiz
                      </button>
                    </div>
                    
                    {/* Debug Quiz Data */}
                    {process.env.NODE_ENV === 'development' && (
                      <div style={{ 
                        background: 'rgba(255, 255, 255, 0.1)', 
                        padding: '1rem', 
                        borderRadius: '0.5rem',
                        marginBottom: '1rem',
                        fontSize: '0.875rem',
                        color: 'rgba(255, 255, 255, 0.8)'
                      }}>
                        <strong>Debug Info:</strong><br/>
                        Active Quiz: {activeQuiz}<br/>
                        Quiz Data Available: {selectedLesson.quizzes?.[activeQuiz] ? 'Yes' : 'No'}<br/>
                        Questions Count: {selectedLesson.quizzes?.[activeQuiz]?.questions?.length || 0}<br/>
                        Quiz Keys: {Object.keys(selectedLesson.quizzes || {}).join(', ')}<br/>
                        First Question: {selectedLesson.quizzes?.[activeQuiz]?.questions?.[0]?.question || 'None'}
                      </div>
                    )}
                    
                    <InteractiveQuiz 
                      quiz={{
                        ...selectedLesson.quizzes?.[activeQuiz],
                        questions: selectedLesson.quizzes?.[activeQuiz]?.questions || []
                      }}
                      quizType={activeQuiz}
                      onComplete={(score) => {
                        console.log('Quiz completed with score:', score);
                        toast.success(`Quiz completed! Score: ${score.percentage}%`);
                        
                        // Update lesson plan with quiz score
                        const lessonPlans = JSON.parse(localStorage.getItem('lessonPlans') || '[]');
                        const updatedPlans = lessonPlans.map(plan => {
                          if (plan.name === selectedLesson.subtopic) {
                            const updatedLessons = plan.lessons.map(lesson => {
                              if (lesson.subtopic === selectedLesson.subtopic) {
                                return {
                                  ...lesson,
                                  quizScores: {
                                    ...lesson.quizScores,
                                    [activeQuiz]: score.percentage
                                  },
                                  completed: true
                                };
                              }
                              return lesson;
                            });
                            return { ...plan, lessons: updatedLessons };
                          }
                          return plan;
                        });
                        localStorage.setItem('lessonPlans', JSON.stringify(updatedPlans));
                        
                        setActiveQuiz(null);
                      }}
                      onNext={() => setActiveQuiz(null)}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div style={containerStyles}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ 
            fontSize: '3rem', 
            fontWeight: 'bold', 
            color: 'white', 
            marginBottom: '1rem',
            background: 'linear-gradient(45deg, #8B5CF6, #EC4899)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            🎓 AI Lesson Generator
          </h1>
          <p style={{ 
            color: 'rgba(255, 255, 255, 0.7)', 
            fontSize: '1.2rem',
            maxWidth: '600px',
            margin: '0 auto'
          }}>
            Generate comprehensive lesson modules with multiple subtopics, detailed content, and various quiz types
          </p>
        </div>

        {/* Topic Input */}
        <div style={cardStyles}>
          <h2 style={{ color: 'white', fontSize: '1.5rem', marginBottom: '1rem' }}>
            📝 Enter Your Topic
          </h2>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <input
              type="text"
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              placeholder="e.g., OOP in Python, Data Structures, Web Development..."
              style={inputStyles}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.875rem', marginBottom: '0.5rem', display: 'block' }}>
              Difficulty Level
            </label>
            <select 
              value={difficulty} 
              onChange={(e) => setDifficulty(e.target.value)}
              style={{
                ...inputStyles,
                cursor: 'pointer'
              }}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <button
            onClick={handleGenerateLessons}
            disabled={isGenerating}
            style={{
              ...buttonStyles,
              opacity: isGenerating ? 0.7 : 1,
              cursor: isGenerating ? 'not-allowed' : 'pointer'
            }}
            onMouseEnter={(e) => !isGenerating && (e.target.style.transform = 'scale(1.05)')}
            onMouseLeave={(e) => !isGenerating && (e.target.style.transform = 'scale(1)')}
          >
            {isGenerating ? '🤖 Generating Lessons...' : '✨ Generate Lessons'}
          </button>
        </div>

        {/* Recent Lessons from Database */}
        {loadingRecent ? (
          <div style={cardStyles}>
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div style={{ color: 'white', opacity: 0.6 }}>Loading recent lessons...</div>
            </div>
          </div>
        ) : recentLessons && recentLessons.length > 0 && (
          <div style={cardStyles}>
            <h3 style={{ color: 'white', fontSize: '1.25rem', marginBottom: '1rem' }}>
              🕒 Recently Generated Lessons
            </h3>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {(recentLessons || []).map((lesson) => (
                <div
                  key={lesson._id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    padding: '1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onClick={() => {
                    // Load the recent lesson
                    setGeneratedLessons(lesson);
                    // Record activity
                    questionsAPI.recordLessonActivity(lesson._id, 'view');
                    toast.success(`Loaded "${lesson.mainTopic}" lessons! 📖`);
                    
                    // Scroll to lessons section
                    setTimeout(() => {
                      if (lessonsRef.current) {
                        lessonsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }, 100);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ color: 'white', margin: 0 }}>{lesson.mainTopic}</h4>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <span style={{ 
                        background: 'rgba(139, 92, 246, 0.3)', 
                        color: '#A78BFA',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0.75rem',
                        fontSize: '0.675rem'
                      }}>
                        {String(lesson.difficulty || 'intermediate')}
                      </span>
                      <span style={{ 
                        background: 'rgba(34, 197, 94, 0.3)', 
                        color: '#4ADE80',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0.75rem',
                        fontSize: '0.675rem'
                      }}>
                        {lesson.totalLessons} lessons
                      </span>
                    </div>
                  </div>
                  <div style={{ 
                    fontSize: '0.75rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    marginTop: '0.5rem'
                  }}>
                    {lesson.metadata?.estimatedStudyTime} • {new Date(lesson.metadata?.generatedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Saved Lesson Plans */}
        {lessonPlanManager.lessonPlans.length > 0 && (
          <div style={cardStyles}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ color: 'white', fontSize: '1.25rem', margin: 0 }}>
                📚 Your Lesson Plans ({lessonPlanManager.lessonPlans.length})
              </h3>
              <button
                onClick={() => {
                  console.log('🔄 Refreshing lesson plans from database...');
                  lessonPlanManager.refreshLessonPlans();
                }}
                style={{
                  padding: '0.5rem 1rem',
                  background: 'rgba(0, 255, 255, 0.2)',
                  color: '#00ffff',
                  border: '1px solid #00ffff',
                  borderRadius: '0.5rem',
                  cursor: 'pointer',
                  fontSize: '0.875rem'
                }}
                title="Refresh lesson plans from database"
              >
                🔄 Refresh
              </button>
            </div>
            {lessonPlanManager.loading ? (
              <div style={{ color: 'white', textAlign: 'center', padding: '2rem' }}>
                Loading lesson plans from database...
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
                {lessonPlanManager.lessonPlans.map((plan) => (
                  <div
                    key={plan._id || plan.id}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      padding: '1.5rem',
                      borderRadius: '0.75rem',
                      border: '1px solid rgba(255, 255, 255, 0.2)'
                    }}
                  >
                    <h4 style={{ color: 'white', marginBottom: '0.5rem' }}>{plan.mainTopic || plan.name}</h4>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                      <span style={{ 
                        background: 'rgba(139, 92, 246, 0.3)', 
                        color: '#A78BFA',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '1rem',
                        fontSize: '0.75rem'
                      }}>
                        {String(plan.difficulty || 'intermediate')}
                      </span>
                    <span style={{ 
                      background: 'rgba(34, 197, 94, 0.3)', 
                      color: '#4ADE80',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.75rem'
                    }}>
                      {plan.totalLessons} lessons
                    </span>
                    <span style={{ 
                      background: 'rgba(34, 197, 94, 0.3)', 
                      color: '#4ADE80',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '1rem',
                      fontSize: '0.75rem'
                    }}>
                      {plan.metadata?.estimatedStudyTime || 'Study time N/A'}
                    </span>
                  </div>
                  <div style={{ 
                    fontSize: '0.75rem',
                    color: 'rgba(255, 255, 255, 0.7)',
                    marginBottom: '1rem'
                  }}>
                    Created: {new Date(plan.metadata?.generatedAt || plan.createdAt).toLocaleDateString()}
                  </div>
                  <button
                    onClick={() => {
                      // Load the lesson plan and record activity
                      setGeneratedLessons({
                        ...plan,
                        lessons: plan.lessons,
                        totalLessons: plan.totalLessons,
                        metadata: plan.metadata
                      });
                      
                      // Record lesson activity in database
                      if (plan._id) {
                        questionsAPI.recordLessonActivity(plan._id, 'view');
                      }
                      
                      // Scroll to lessons section
                      setTimeout(() => {
                        if (lessonsRef.current) {
                          lessonsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }, 100);
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #A78BFA, #3B82F6)',
                      border: 'none',
                      color: 'white',
                      padding: '0.5rem 1rem',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                      width: '100%',
                      marginBottom: '0.5rem'
                    }}
                  >
                    Continue Learning
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Are you sure you want to delete "${plan.mainTopic || plan.name}" lesson plan?`)) {
                        lessonPlanManager.deleteLessonPlan(plan._id || plan.id);
                      }
                    }}
                    style={{
                      background: 'rgba(239, 68, 68, 0.3)',
                      border: '1px solid rgba(239, 68, 68, 0.5)',
                      color: '#F87171',
                      padding: '0.5rem 1rem',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                      width: '100%'
                    }}
                  >
                    🗑️ Delete Plan
                  </button>
                </div>
              ))}
            </div>
            )}
          </div>
        )}

        {/* Quick Topics */}
        <div style={cardStyles}>
          <h3 style={{ color: 'white', fontSize: '1.25rem', marginBottom: '1rem' }}>
            🚀 Quick Start Topics
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {popularTopics.map((topic) => (
              <button
                key={topic}
                onClick={() => handleQuickTopic(topic)}
                style={{
                  background: 'rgba(139, 92, 246, 0.2)',
                  border: '1px solid rgba(139, 92, 246, 0.3)',
                  color: '#A78BFA',
                  padding: '0.5rem 1rem',
                  borderRadius: '2rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = 'rgba(139, 92, 246, 0.3)';
                  e.target.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'rgba(139, 92, 246, 0.2)';
                  e.target.style.transform = 'scale(1)';
                }}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>

        {/* Generated Lessons */}
        {generatedLessons && (
          <motion.div
            ref={lessonsRef}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            style={cardStyles}
          >
            <h2 style={{ 
              color: 'white', 
              fontSize: '2rem', 
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              🎯 {generatedLessons.mainTopic} - Lesson Module
            </h2>
            
            <div style={{ 
              display: 'flex', 
              gap: '1rem', 
              marginBottom: '2rem',
              flexWrap: 'wrap'
            }}>
              <span style={{ 
                background: 'rgba(34, 197, 94, 0.3)', 
                color: '#4ADE80', 
                padding: '0.5rem 1rem', 
                borderRadius: '2rem',
                fontSize: '0.875rem'
              }}>
                {generatedLessons?.totalLessons || 0} Lessons
              </span>
              <span style={{ 
                background: 'rgba(251, 191, 36, 0.3)', 
                color: '#FBBF24', 
                padding: '0.5rem 1rem', 
                borderRadius: '2rem',
                fontSize: '0.875rem'
              }}>
                {generatedLessons?.metadata?.estimatedStudyTime || 'Calculating...'}
              </span>
            </div>

            <div style={{ 
              display: 'grid', 
              gap: '1rem', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' 
            }}>
              {(generatedLessons?.lessons || []).map((lesson, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '0.75rem',
                    padding: '1.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onClick={() => handleViewLesson(lesson)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.transform = 'translateY(-4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'flex-start',
                    marginBottom: '1rem'
                  }}>
                    <h3 style={{ 
                      color: 'white', 
                      fontSize: '1.1rem', 
                      fontWeight: '600',
                      flex: 1
                    }}>
                      Lesson {lesson?.lessonNumber || 1}: {lesson?.title || 'Loading lesson...'}
                    </h3>
                    <span style={{ 
                      background: `rgba(${lesson?.difficulty === 'beginner' ? '34, 197, 94' : lesson?.difficulty === 'intermediate' ? '251, 191, 36' : '239, 68, 68'}, 0.3)`,
                      color: lesson?.difficulty === 'beginner' ? '#4ADE80' : lesson?.difficulty === 'intermediate' ? '#FBBF24' : '#F87171',
                      padding: '0.25rem 0.75rem', 
                      borderRadius: '1rem',
                      fontSize: '0.75rem',
                      fontWeight: '600'
                    }}>
                      {String(lesson?.difficulty || 'intermediate')}
                    </span>
                  </div>
                  
                  <p style={{ 
                    color: 'rgba(255, 255, 255, 0.7)', 
                    fontSize: '0.875rem',
                    marginBottom: '1rem',
                    lineHeight: '1.4'
                  }}>
                    {lesson.content?.introduction?.substring(0, 120) || lesson.description || 'Learn about this topic in detail...'}...
                  </p>
                  
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center'
                  }}>
                    <span style={{ 
                      color: 'rgba(255, 255, 255, 0.6)', 
                      fontSize: '0.75rem' 
                    }}>
                      {lesson.estimatedTime}
                    </span>
                    <span style={{ 
                      color: '#8B5CF6', 
                      fontSize: '0.875rem',
                      fontWeight: '600'
                    }}>
                      View Lesson →
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default TopicLessonGenerator;
