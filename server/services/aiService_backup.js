const { HfInference } = require('@huggingface/inference');
const Character = require('../models/Character');
const Lesson = require('../models/Lesson');

class AIService {
  constructor() {
    this.hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
    
    // AI Models for different tasks
    this.models = {
      textGeneration: 'microsoft/DialoGPT-medium',
      questionGeneration: 'google/flan-t5-large',
      translation: 'facebook/mbart-large-50-many-to-many-mmt',
      sentimentAnalysis: 'cardiffnlp/twitter-roberta-base-sentiment-latest',
      contentGeneration: 'microsoft/DialoGPT-large'
    };
  }

  /**
   * Generate lesson content using AI
   */
  async generateLessonContent(subject, topic, difficulty, userProfile) {
    try {
      const prompt = this.buildLessonPrompt(subject, topic, difficulty, userProfile);
      
      const response = await this.hf.textGeneration({
        model: this.models.questionGeneration,
        inputs: prompt,
        parameters: {
          max_new_tokens: 1000,
          temperature: 0.7,
          do_sample: true,
          return_full_text: false
        }
      });

      return this.parseLessonContent(response.generated_text, subject, topic, difficulty);
      
    } catch (error) {
      console.error('❌ AI Lesson Generation Error:', error);
      return this.getFallbackLesson(subject, topic, difficulty);
    }
  }

  /**
   * Generate personalized tutor response based on character personality
   */
  async generateTutorResponse(message, characterId, context = {}) {
    try {
      const character = await Character.findById(characterId);
      if (!character) {
        throw new Error('Character not found');
      }

      const prompt = this.buildCharacterPrompt(message, character, context);
      
      const response = await this.hf.textGeneration({
        model: this.models.textGeneration,
        inputs: prompt,
        parameters: {
          max_new_tokens: 150,
          temperature: character.aiPersonality.creativity,
          do_sample: true,
          pad_token_id: 50256
        }
      });

      const tutorResponse = this.formatCharacterResponse(
        response.generated_text, 
        character
      );

      return {
        message: tutorResponse,
        character: {
          id: character._id,
          name: character.name,
          expression: this.determineExpression(message, context),
          mood: this.determineMood(message, context)
        },
        context: {
          ...context,
          responseGenerated: true,
          timestamp: new Date()
        }
      };

    } catch (error) {
      console.error('❌ AI Tutor Response Error:', error);
      return this.getFallbackResponse(characterId, message);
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
   * Generate character dialogue for specific situations
   */
  async generateCharacterDialogue(characterId, situation, context) {
    try {
      const character = await Character.findById(characterId);
      const prompt = `${character.name} is a ${character.personality} ${character.archetype} anime character who tutors ${character.subjects.join(' and ')}.

Situation: ${situation}
Context: ${JSON.stringify(context)}

Generate a response that matches ${character.name}'s personality. Keep it engaging, educational, and anime-style:`;

      const response = await this.hf.textGeneration({
        model: this.models.textGeneration,
        inputs: prompt,
        parameters: {
          max_new_tokens: 100,
          temperature: character.aiPersonality.enthusiasm,
          do_sample: true
        }
      });

      return this.formatCharacterDialogue(response.generated_text, character);

    } catch (error) {
      console.error('❌ AI Character Dialogue Error:', error);
      return this.getFallbackDialogue(characterId, situation);
    }
  }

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

  buildCharacterPrompt(message, character, context) {
    return `You are ${character.name}, a ${character.personality} ${character.archetype} anime character.
Personality traits: ${character.personality}
Subjects: ${character.subjects.join(', ')}
Style: ${character.explanationStyle}

Student says: "${message}"
Context: ${JSON.stringify(context)}

Respond as ${character.name} would, keeping it educational and encouraging:`;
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

  formatCharacterResponse(generatedText, character) {
    // Clean up AI response and add character-specific formatting
    let response = generatedText.trim();
    
    // Remove any unwanted prefixes
    response = response.replace(/^[^:]*:\s*/, '');
    
    // Add character-specific elements
    if (character.catchphrases && character.catchphrases.length > 0 && Math.random() < 0.3) {
      const catchphrase = character.catchphrases[Math.floor(Math.random() * character.catchphrases.length)];
      response += ` ${catchphrase}`;
    }
    
    // Add emojis based on personality
    if (character.personality === 'cheerful') {
      response += ' ✨';
    } else if (character.personality === 'energetic') {
      response += ' 🚀';
    }
    
    return response;
  }

  determineExpression(message, context) {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('help') || lowerMessage.includes('confused')) {
      return 'encouraging';
    } else if (lowerMessage.includes('correct') || lowerMessage.includes('right')) {
      return 'happy';
    } else if (lowerMessage.includes('wrong') || lowerMessage.includes('mistake')) {
      return 'thinking';
    } else if (context.isFirstInteraction) {
      return 'excited';
    }
    
    return 'happy';
  }

  determineMood(message, context) {
    // Simple sentiment analysis
    const positiveWords = ['good', 'great', 'awesome', 'love', 'like', 'understand'];
    const negativeWords = ['bad', 'hard', 'difficult', 'confused', 'hate', 'don\'t understand'];
    
    const lowerMessage = message.toLowerCase();
    const hasPositive = positiveWords.some(word => lowerMessage.includes(word));
    const hasNegative = negativeWords.some(word => lowerMessage.includes(word));
    
    if (hasPositive && !hasNegative) return 'encouraging';
    if (hasNegative && !hasPositive) return 'supportive';
    return 'neutral';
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

  getFallbackResponse(characterId, message) {
    const responses = [
      "That's a great question! Let me help you understand this better. 📚",
      "I can see you're thinking hard about this! That shows great dedication! ✨",
      "Learning can be challenging, but you're doing amazing! Keep going! 🌟",
      "Every expert was once a beginner. You're on the right path! 🚀"
    ];
    
    return {
      message: responses[Math.floor(Math.random() * responses.length)],
      character: { expression: 'encouraging', mood: 'supportive' },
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

  getFallbackDialogue(characterId, situation) {
    const dialogues = {
      lesson_start: "Ready to learn something amazing today? Let's dive in! ✨",
      correct_answer: "Excellent work! You're really getting the hang of this! 🎉",
      wrong_answer: "That's okay! Mistakes help us learn. Let's try a different approach! 💪",
      lesson_complete: "Fantastic job completing this lesson! You should be proud! 🏆",
      encouragement: "You're doing so well! I believe in you! Keep going! 🌟"
    };
    
    return dialogues[situation] || "Let's keep learning together! You've got this! 📚";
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
}

module.exports = new AIService();
