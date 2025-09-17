const { GoogleGenerativeAI } = require('@google/generative-ai');
const Lesson = require('../models/Lesson');

class AIService {
  constructor() {
    // Initialize Gemini AI directly
    if (process.env.GEMINI_API_KEY) {
      this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      this.isGeminiAvailable = true;
      console.log('🔥 Gemini AI initialized directly (no Flask server needed)');
    } else {
      this.isGeminiAvailable = false;
      console.warn('⚠️ No GEMINI_API_KEY found - AI features will use fallback content');
    }
  }

  /**
   * Generate lesson content using Gemini AI directly
   */
  async generateLessonContent(subject, topic, difficulty, userProfile) {
    try {
      if (!this.isGeminiAvailable) {
        return this.getFallbackLesson(subject, topic, difficulty);
      }

      console.log('🔥 Using Gemini AI directly for lesson generation...');
      
      const gradeLevel = this.convertDifficultyToGradeLevel(difficulty) || 
                        this.convertAgeToGradeLevel(userProfile?.age) || 
                        '7th grade';

      const prompt = this.buildLessonPrompt(subject, topic, difficulty, gradeLevel);
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return this.parseLessonContent(text, subject, topic, difficulty);
      
    } catch (error) {
      console.error('❌ AI Lesson Generation Error:', error);
      return this.getFallbackLesson(subject, topic, difficulty);
    }
  }

  /**
   * Generate personalized tutor response using Gemini AI directly
   */
  async generateTutorResponse(message, context = {}) {
    try {
      if (!this.isGeminiAvailable) {
        return this.getFallbackResponse(message);
      }

      console.log('🔥 Using Gemini AI directly for tutor response...');
      
      const prompt = this.buildTutorPrompt(message, context);
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const tutorResponse = response.text();

      return {
        message: tutorResponse,
        context: {
          ...context,
          responseGenerated: true,
          aiModel: 'gemini-1.5-flash',
          timestamp: new Date()
        }
      };

    } catch (error) {
      console.error('❌ AI Tutor Response Error:', error);
      return this.getFallbackResponse(message);
    }
  }

  /**
   * Generate quiz questions for a lesson
   */
  async generateQuizQuestions(lessonContent, difficulty, count = 5) {
    try {
      const prompt = `Generate ${count} ${difficulty} level quiz questions about: ${lessonContent.title}

Content: ${lessonContent.description}

Format as JSON with this structure:
{
  "questions": [
    {
      "question": "What is...",
      "type": "multiple-choice",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "explanation": "Because...",
      "points": 10
    }
  ]
}`;

      const response = await this.hf.textGeneration({
        model: this.models.questionGeneration,
        inputs: prompt,
        parameters: {
          max_new_tokens: 800,
          temperature: 0.3,
          do_sample: true
        }
      });

      return this.parseQuizQuestions(response.generated_text);

    } catch (error) {
      console.error('❌ AI Quiz Generation Error:', error);
      return this.getFallbackQuiz(lessonContent.subject, difficulty);
    }
  }

  /**
   * Analyze user performance and provide insights
   */
  async analyzeUserPerformance(userProgress, gameData) {
    try {
      const performanceData = this.extractPerformanceMetrics(userProgress, gameData);
      
      const prompt = `Analyze this student's learning performance and provide insights:

Performance Data:
- Completed Lessons: ${performanceData.completedLessons}
- Average Accuracy: ${performanceData.averageAccuracy}%
- Study Time: ${performanceData.totalStudyTime} minutes
- Streak: ${performanceData.currentStreak} days
- Strong Subjects: ${performanceData.strongSubjects.join(', ')}
- Weak Subjects: ${performanceData.weakSubjects.join(', ')}

Provide personalized recommendations for improvement in JSON format:
{
  "strengths": ["area1", "area2"],
  "improvementAreas": ["area1", "area2"],
  "recommendations": ["tip1", "tip2", "tip3"],
  "nextLessons": ["lesson1", "lesson2"],
  "motivationalMessage": "encouraging message"
}`;

      const response = await this.hf.textGeneration({
        model: this.models.questionGeneration,
        inputs: prompt,
        parameters: {
          max_new_tokens: 500,
          temperature: 0.5
        }
      });

      return this.parseAnalysisResults(response.generated_text);

    } catch (error) {
      console.error('❌ AI Performance Analysis Error:', error);
      return this.getFallbackAnalysis(userProgress);
    }
  }

  /**
   * Generate adaptive content based on user's learning style
   */
  async adaptContentForUser(originalContent, userProfile) {
    try {
      const adaptationPrompt = this.buildAdaptationPrompt(originalContent, userProfile);
      
      const response = await this.hf.textGeneration({
        model: this.models.contentGeneration,
        inputs: adaptationPrompt,
        parameters: {
          max_new_tokens: 600,
          temperature: 0.6
        }
      });

      return this.parseAdaptedContent(response.generated_text, userProfile.learningStyle);

    } catch (error) {
      console.error('❌ AI Content Adaptation Error:', error);
      return originalContent; // Return original if adaptation fails
    }
  }

  /**
   * Generate AI tutor responses for educational situations
   */
  // Helper Methods
  buildLessonPrompt(subject, topic, difficulty, userProfile) {
    return `Create an educational lesson about ${topic} in ${subject} for ${difficulty} level students.

User Profile:
- Age: ${userProfile.age || 'N/A'}
- Learning Style: ${userProfile.learningStyle || 'visual'}
- Language: ${userProfile.preferredLanguage || 'en'}

Include:
1. Clear explanation
2. 2-3 examples
3. Practice problems
4. Key takeaways

Make it engaging and interactive:`;
  }

  buildTutorPrompt(message, context) {
    return `You are Smart Tutor AI, a helpful and encouraging AI tutor that helps students learn any subject.
You are knowledgeable, patient, and adapt your explanations to the student's level.

Student says: "${message}"
Context: ${JSON.stringify(context)}

Respond as a helpful AI tutor would, keeping it educational and encouraging:`;
  }

  buildAdaptationPrompt(content, userProfile) {
    return `Adapt this educational content for a ${userProfile.learningStyle} learner:

Original: ${content}

Learning Style: ${userProfile.learningStyle}
Language: ${userProfile.preferredLanguage}
Difficulty: ${userProfile.preferredDifficulty}

Provide adapted version:`;
  }

  parseLessonContent(generatedText, subject, topic, difficulty) {
    // Parse AI response into structured lesson format
    try {
      const sections = generatedText.split('\n\n');
      return {
        title: `${topic} - ${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}`,
        subject,
        topic,
        difficulty,
        description: sections[0] || `Learn about ${topic}`,
        sections: sections.map((section, index) => ({
          type: this.determineSectionType(index),
          title: this.extractSectionTitle(section),
          content: section.trim(),
          order: index,
          estimatedTime: 5,
          aiGenerated: true,
          generatedAt: new Date()
        })),
        estimatedDuration: sections.length * 5,
        aiGenerated: true
      };
    } catch (error) {
      return this.getFallbackLesson(subject, topic, difficulty);
    }
  }

  parseQuizQuestions(generatedText) {
    try {
      // Try to parse JSON response
      const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      // Fallback parsing
      return this.parseQuizFromText(generatedText);
    } catch (error) {
      return this.getFallbackQuiz('general', 'beginner');
    }
  }

  parseAnalysisResults(generatedText) {
    try {
      const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        strengths: ["Consistent practice"],
        improvementAreas: ["Need more practice"],
        recommendations: ["Focus on weak areas", "Practice daily"],
        nextLessons: [],
        motivationalMessage: "Keep up the great work! 🌟"
      };
    } catch (error) {
      return this.getFallbackAnalysis();
    }
  }

  // Fallback methods for when AI fails
  getFallbackLesson(subject, topic, difficulty) {
    return {
      title: `Introduction to ${topic}`,
      subject,
      topic,
      difficulty,
      description: `Learn the basics of ${topic} in ${subject}`,
      sections: [
        {
          type: 'explanation',
          title: 'Overview',
          content: `This lesson covers the fundamentals of ${topic}.`,
          order: 0,
          estimatedTime: 10,
          aiGenerated: false
        }
      ],
      estimatedDuration: 15,
      aiGenerated: false
    };
  }

  getFallbackResponse(message) {
    const responses = [
      "That's a great question! Let me help you understand this better. 📚",
      "I can see you're thinking hard about this! That shows great dedication! ✨",
      "Learning can be challenging, but you're doing amazing! Keep going! 🌟",
      "Every expert was once a beginner. You're on the right path! 🚀"
    ];
    
    return {
      message: responses[Math.floor(Math.random() * responses.length)],
      context: { fallback: true }
    };
  }

  getFallbackQuiz(subject, difficulty) {
    return {
      questions: [
        {
          question: `What is an important concept in ${subject}?`,
          type: 'multiple-choice',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: 'Option A',
          explanation: 'This is the correct answer because...',
          points: 10
        }
      ]
    };
  }

  getFallbackAnalysis(userProgress = {}) {
    return {
      strengths: ["Consistent effort", "Good progress"],
      improvementAreas: ["Time management", "Practice frequency"],
      recommendations: [
        "Set a daily study schedule",
        "Practice a little bit each day",
        "Review previous lessons regularly"
      ],
      nextLessons: [],
      motivationalMessage: "You're doing great! Keep up the excellent work! 🌟"
    };
  }

  // Utility methods
  determineSectionType(index) {
    const types = ['introduction', 'explanation', 'example', 'practice'];
    return types[index] || 'explanation';
  }

  extractSectionTitle(section) {
    const lines = section.split('\n');
    return lines[0].replace(/^\d+\.\s*/, '').trim();
  }

  parseQuizFromText(text) {
    // Simple text parsing for quiz questions
    const questions = [];
    const lines = text.split('\n');
    
    let currentQuestion = null;
    
    lines.forEach(line => {
      line = line.trim();
      if (line.startsWith('Q:') || line.match(/^\d+\./)) {
        if (currentQuestion) {
          questions.push(currentQuestion);
        }
        currentQuestion = {
          question: line.replace(/^(Q:|^\d+\.\s*)/, ''),
          type: 'multiple-choice',
          options: [],
          points: 10
        };
      } else if (line.match(/^[A-D]\)/) && currentQuestion) {
        currentQuestion.options.push(line.replace(/^[A-D]\)\s*/, ''));
      }
    });
    
    if (currentQuestion && currentQuestion.options.length > 0) {
      currentQuestion.correctAnswer = currentQuestion.options[0]; // Default to first option
      currentQuestion.explanation = "Generated explanation";
      questions.push(currentQuestion);
    }
    
    return { questions };
  }

  extractPerformanceMetrics(userProgress, gameData) {
    return {
      completedLessons: userProgress.filter(p => p.status === 'completed').length,
      averageAccuracy: userProgress.reduce((sum, p) => sum + (p.accuracy || 0), 0) / userProgress.length || 0,
      totalStudyTime: userProgress.reduce((sum, p) => sum + (p.timeSpent || 0), 0),
      currentStreak: gameData.dailyStreak || 0,
      strongSubjects: this.identifyStrongSubjects(userProgress),
      weakSubjects: this.identifyWeakSubjects(userProgress)
    };
  }

  identifyStrongSubjects(userProgress) {
    const subjectPerformance = {};
    userProgress.forEach(progress => {
      if (progress.lesson && progress.lesson.subject) {
        if (!subjectPerformance[progress.lesson.subject]) {
          subjectPerformance[progress.lesson.subject] = [];
        }
        subjectPerformance[progress.lesson.subject].push(progress.accuracy || 0);
      }
    });

    return Object.keys(subjectPerformance).filter(subject => {
      const avg = subjectPerformance[subject].reduce((a, b) => a + b, 0) / subjectPerformance[subject].length;
      return avg >= 80;
    });
  }

  identifyWeakSubjects(userProgress) {
    const subjectPerformance = {};
    userProgress.forEach(progress => {
      if (progress.lesson && progress.lesson.subject) {
        if (!subjectPerformance[progress.lesson.subject]) {
          subjectPerformance[progress.lesson.subject] = [];
        }
        subjectPerformance[progress.lesson.subject].push(progress.accuracy || 0);
      }
    });

    return Object.keys(subjectPerformance).filter(subject => {
      const avg = subjectPerformance[subject].reduce((a, b) => a + b, 0) / subjectPerformance[subject].length;
      return avg < 60;
    });
  }

  // Utility methods for Gemini integration
  convertDifficultyToGradeLevel(difficulty) {
    const difficultyMap = {
      'easy': '4th grade',
      'beginner': '5th grade',
      'medium': '7th grade',
      'intermediate': '8th grade',
      'hard': '10th grade',
      'advanced': '12th grade'
    };
    return difficultyMap[difficulty?.toLowerCase()] || '7th grade';
  }

  convertAgeToGradeLevel(age) {
    if (!age) return null;
    if (age >= 5 && age <= 10) return '4th grade';
    if (age >= 11 && age <= 12) return '6th grade';
    if (age >= 13 && age <= 14) return '8th grade';
    if (age >= 15 && age <= 16) return '10th grade';
    if (age >= 17 && age <= 18) return '12th grade';
    return '7th grade';
  }

  formatLessonForDatabase(geminiData, subject, topic, difficulty, userId) {
    return {
      subject,
      topic,
      difficulty,
      content: geminiData.fullContent || geminiData.content,
      objectives: geminiData.objectives || [],
      questions: geminiData.questions || [],
      simplifiedExplanation: geminiData.simplifiedExplanation || '',
      aiGenerated: true,
      aiModel: 'Gemini 2.5 Flash',
      generatedAt: new Date(),
      userId
    };
  }
}

module.exports = new AIService();
