/**
 * Topic-based Lesson Generation Service
 * Generates comprehensive lesson modules using Gemini AI API directly
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const TopicLessonPlan = require('../models/TopicLessonPlan');
const { GoogleGenerativeAI } = require('@google/generative-ai');

class TopicLessonGenerator {
  constructor() {
    // Initialize Gemini AI directly
    if (process.env.GEMINI_API_KEY) {
      this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      this.isGeminiAvailable = true;
      console.log('� Gemini AI initialized directly for lesson generation');
    } else {
      this.isGeminiAvailable = false;
      console.log('🎭 Demo Mode - Using enhanced fallback content (set GEMINI_API_KEY when ready)');
    }

    // Topic curriculum mapping for dynamic lesson planning
    this.topicCurriculum = {
      "oop in python": {
        subtopics: [
          "Classes and Objects",
          "Inheritance", 
          "Polymorphism",
          "Encapsulation",
          "Abstraction",
          "Method Overriding",
          "Constructor and Destructor",
          "Class Variables vs Instance Variables"
        ],
        difficulty: "intermediate"
      },
      "linkedlist": {
        subtopics: [
          "Core Concepts",
          "Fundamentals & Syntax",
          "Practical Applications", 
          "Advanced Techniques"
        ],
        difficulty: "intermediate"
      },
      "javascript": {
        subtopics: [
          "Variables and Data Types",
          "Functions and Scope",
          "Objects and Arrays",
          "DOM Manipulation",
          "Async Programming",
          "ES6+ Features"
        ],
        difficulty: "beginner"
      },
      "python": {
        subtopics: [
          "Basic Syntax",
          "Data Structures",
          "Functions and Modules",
          "File Handling",
          "Error Handling",
          "Advanced Features"
        ],
        difficulty: "beginner"
      }
    };
  }

  /**
   * Main AI text generation using Gemini API directly
   */
  async generateAIText(prompt, maxTokens = 150, delayMs = 1000) {
    if (!this.isGeminiAvailable) {
      console.log('⚠️  No Gemini API key configured, using fallback content');
      return this.generateEngagingFallback(prompt);
    }

    try {
      // Small delay to prevent overwhelming API
      if (delayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
      
      console.log('🔗 Calling Gemini API for text generation...');
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      if (text && text.trim()) {
        console.log('✅ Gemini API generated text successfully');
        return text.trim();
      }
      
      console.log('⚠️  Gemini API response empty, using fallback');
      return this.generateEngagingFallback(prompt);
      
    } catch (error) {
      console.log('⚠️  Gemini API call failed:', error.message);
      console.log('📝 Using engaging fallback content instead');
      return this.generateEngagingFallback(prompt);
    }
  }

  /**
   * Generate engaging fallback content when AI is unavailable
   */
  generateEngagingFallback(prompt) {
    const topic = prompt.toLowerCase();
    
    if (topic.includes('javascript') && topic.includes('variable')) {
      return `🚀 JavaScript variables are like labeled containers that store data! Think of them as boxes where you can keep different types of information - numbers, text, or even complex objects. You can create variables using 'let', 'const', or 'var' keywords, and they're the building blocks of every JavaScript program.

Key concepts to master:
• Variable declaration and initialization
• Different data types (string, number, boolean, object)
• Scope and hoisting behavior
• Best practices for naming conventions

Understanding variables is essential because they form the foundation for all programming logic and data manipulation in JavaScript!`;
    }
    
    if (topic.includes('function')) {
      return `⚡ Functions are reusable blocks of code that perform specific tasks! They're like mini-programs within your program. You can pass data to functions (parameters) and get results back (return values). Functions help organize code and avoid repetition - write once, use many times!

Essential function concepts:
• Function declaration vs expression
• Parameters and arguments
• Return statements and values
• Arrow functions and modern syntax
• Higher-order functions and callbacks

Functions are the heart of JavaScript programming - they enable modular, maintainable, and efficient code!`;
    }
    
    if (topic.includes('linkedlist') || topic.includes('linked list')) {
      return `🔗 Linked Lists are dynamic data structures where elements (nodes) are connected through pointers! Unlike arrays, linked lists don't store elements in contiguous memory locations. Each node contains data and a reference to the next node, creating a chain-like structure.

Core advantages:
• Dynamic size allocation
• Efficient insertion and deletion
• Memory-efficient for sparse data
• Foundation for advanced data structures

Linked lists are fundamental to computer science and form the basis for understanding more complex data structures like trees and graphs!`;
    }
    
    if (topic.includes('oop') || topic.includes('object-oriented')) {
      return `🏗️ Object-Oriented Programming (OOP) is a programming paradigm that organizes code around objects and classes! It's like creating blueprints (classes) and then building actual houses (objects) from those blueprints. OOP makes code more organized, reusable, and easier to maintain.

Four pillars of OOP:
• Encapsulation - bundling data and methods
• Inheritance - creating new classes from existing ones
• Polymorphism - one interface, multiple implementations
• Abstraction - hiding complex implementation details

OOP revolutionizes how we think about programming by modeling real-world concepts in code!`;
    }
    
    // Generic engaging content
    return `✨ This is a fascinating topic that forms a crucial part of programming knowledge! Understanding these concepts will significantly enhance your coding abilities and open up new possibilities for solving complex problems. 

Learning objectives:
• Master fundamental concepts and principles
• Understand practical applications and use cases
• Develop problem-solving skills for real-world scenarios
• Build confidence through hands-on practice

Let's dive deep into this exciting subject and unlock your programming potential!`;
  }

  /**
   * Generate code examples using Gemini API
   */
  async generateCodeExample(topic, language = 'javascript') {
    const prompt = `Generate a practical ${language} code example for ${topic}. Include comments explaining each part:`;
    
    try {
      const code = await this.generateAIText(prompt, 200);
      return this.formatCodeExample(code, language);
    } catch (error) {
      console.error('Code generation error:', error.message);
      return this.getFallbackCodeExample(topic, language);
    }
  }

  /**
   * Format generated code example
   */
  formatCodeExample(code, language) {
    return {
      language: language,
      code: code,
      explanation: `This example demonstrates key concepts in ${language} programming.`
    };
  }

  /**
   * Fallback code examples
   */
  getFallbackCodeExample(topic, language) {
    const examples = {
      javascript: {
        variables: `// JavaScript Variables Example
let studentName = "Alice";        // String variable
const age = 20;                   // Number constant
var isEnrolled = true;           // Boolean variable

// Display information
console.log(\`Student: \${studentName}, Age: \${age}, Enrolled: \${isEnrolled}\`);

// Variables can be reassigned (except const)
studentName = "Bob";
console.log("Updated name:", studentName);`,
        
        functions: `// JavaScript Functions Example
function calculateGrade(score, maxScore) {
    const percentage = (score / maxScore) * 100;
    
    if (percentage >= 90) return "A";
    if (percentage >= 80) return "B";  
    if (percentage >= 70) return "C";
    if (percentage >= 60) return "D";
    return "F";
}

// Using the function
const studentScore = 85;
const totalPoints = 100;
const grade = calculateGrade(studentScore, totalPoints);
console.log(\`Grade: \${grade}\`);`,

        linkedlist: `// JavaScript Linked List Implementation
class Node {
    constructor(data) {
        this.data = data;
        this.next = null;
    }
}

class LinkedList {
    constructor() {
        this.head = null;
    }
    
    append(data) {
        const newNode = new Node(data);
        if (!this.head) {
            this.head = newNode;
            return;
        }
        
        let current = this.head;
        while (current.next) {
            current = current.next;
        }
        current.next = newNode;
    }
    
    display() {
        const elements = [];
        let current = this.head;
        while (current) {
            elements.push(current.data);
            current = current.next;
        }
        return elements;
    }
}

// Example usage
const ll = new LinkedList();
ll.append("Alice");
ll.append("Bob");
ll.append("Charlie");
console.log("Linked List:", ll.display());`
      },
      python: {
        linkedlist: `# Python Linked List Implementation
class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

class LinkedList:
    def __init__(self):
        self.head = None
    
    def append(self, data):
        new_node = Node(data)
        if not self.head:
            self.head = new_node
            return
        current = self.head
        while current.next:
            current = current.next
        current.next = new_node
    
    def display(self):
        elements = []
        current = self.head
        while current:
            elements.append(current.data)
            current = current.next
        return elements

# Example usage
ll = LinkedList()
ll.append("Alice")
ll.append("Bob")
ll.append("Charlie")
print("Linked List:", ll.display())`,

        oop: `# Python OOP Example
class Student:
    def __init__(self, name, age, student_id):
        self.name = name
        self.age = age
        self.student_id = student_id
        self.courses = []
        self.gpa = 0.0
    
    def enroll_course(self, course_name):
        self.courses.append(course_name)
        print(f"{self.name} enrolled in {course_name}")
    
    def calculate_gpa(self, grades):
        if grades:
            self.gpa = sum(grades) / len(grades)
        return self.gpa
    
    def display_info(self):
        return f"Student: {self.name}, ID: {self.student_id}, GPA: {self.gpa:.2f}"

# Example usage
student = Student("Alice Johnson", 20, "STU001")
student.enroll_course("Computer Science")
student.enroll_course("Mathematics")
student.calculate_gpa([3.8, 3.6, 3.9])
print(student.display_info())`
      }
    };

    const topicKey = topic.toLowerCase();
    const langExamples = examples[language] || examples.javascript;
    
    for (const [key, code] of Object.entries(langExamples)) {
      if (topicKey.includes(key)) {
        return {
          language: language,
          code: code,
          explanation: `This example demonstrates ${topic} concepts in ${language}.`
        };
      }
    }
    
    // Default fallback
    return {
      language: language,
      code: `// ${topic} example\nconsole.log("Learning ${topic} is exciting!");`,
      explanation: `Example code for ${topic} concepts.`
    };
  }

  /**
   * Generate comprehensive lesson content using Gemini API with optimized single call
   */
  async generateComprehensiveLesson(subtopic, mainTopic, difficulty = 'intermediate') {
    console.log(`🎯 Generating comprehensive lesson for: ${subtopic}`);
    
    // Check if Gemini AI is available
    if (!this.isGeminiAvailable) {
      console.log('⚠️ Gemini AI not available, using fallback content');
      return this.createFallbackLesson(subtopic, mainTopic, difficulty);
    }
    
    try {
      console.log('🔗 Calling Gemini API for comprehensive lesson generation...');
      // Create one comprehensive prompt instead of multiple API calls
      const comprehensivePrompt = `Create a complete educational lesson about "${subtopic}" in the context of "${mainTopic}" for ${difficulty} level students.

Please structure your response in exactly this format:

**INTRODUCTION:**
[Write an engaging 100-word introduction explaining what ${subtopic} is and why it's important]

**MAIN CONTENT:**
[Provide detailed explanation of ${subtopic} - 250 words covering key concepts, how it works, and important details]

**EXAMPLES:**
[Create 3 practical examples with code snippets if applicable]
Example 1: [description and code]
Example 2: [description and code]  
Example 3: [description and code]

**PRACTICE QUESTIONS:**
[Create 2 multiple choice questions]
Q1: [question text]
A) [option] B) [option] C) [option] D) [option]
Answer: [correct letter]

Q2: [question text]
A) [option] B) [option] C) [option] D) [option]
Answer: [correct letter]

**ASSESSMENT QUESTIONS:**
[Create 2 more challenging multiple choice questions for assessment]
Q1: [advanced question text]
A) [option] B) [option] C) [option] D) [option]
Answer: [correct letter]

Q2: [advanced question text]
A) [option] B) [option] C) [option] D) [option]
Answer: [correct letter]

**TRUE/FALSE:**
[Create 2 true/false statements]
1. [statement] (True/False)
2. [statement] (True/False)`;

      console.log('🔗 Calling Gemini API for comprehensive lesson generation...');
      const result = await this.model.generateContent(comprehensivePrompt);
      const response = await result.response;
      const fullContent = response.text();

      if (fullContent && fullContent.trim()) {
        console.log('✅ Gemini API generated comprehensive lesson successfully');
        console.log('🔍 Raw AI Response Preview:', fullContent.substring(0, 500) + '...');
        console.log('🔍 Checking for required sections in AI response:');
        console.log('   - INTRODUCTION:', fullContent.includes('**INTRODUCTION:**'));
        console.log('   - MAIN CONTENT:', fullContent.includes('**MAIN CONTENT:**'));
        console.log('   - EXAMPLES:', fullContent.includes('**EXAMPLES:**'));
        console.log('   - PRACTICE QUESTIONS:', fullContent.includes('**PRACTICE QUESTIONS:**'));
        console.log('   - ASSESSMENT QUESTIONS:', fullContent.includes('**ASSESSMENT QUESTIONS:**'));
        console.log('   - TRUE/FALSE:', fullContent.includes('**TRUE/FALSE:**'));
        return this.parseComprehensiveLesson(fullContent, subtopic, difficulty);
      } else {
        console.log('⚠️  Gemini API response empty, using fallback');
        return this.createFallbackLesson(subtopic, mainTopic, difficulty);
      }
      
    } catch (error) {
      console.log('❌ Gemini API call failed with error:', error.message);
      console.log('🔍 Error details:', error);
      console.log('📝 Using engaging fallback content instead');
      return this.createFallbackLesson(subtopic, mainTopic, difficulty);
    }
  }

  /**
   * Parse the comprehensive lesson response from Gemini
   */
  parseComprehensiveLesson(content, subtopic, difficulty) {
    console.log('🔍 Starting to parse comprehensive lesson content...');
    console.log('📝 Content length:', content.length);
    
    try {
      const sections = {
        introduction: '',
        mainContent: '',
        examples: [],
        practiceQuestions: [],
        assessmentQuestions: [],
        trueFalse: []
      };

      // Extract introduction - more flexible regex
      const introMatch = content.match(/\*\*INTRODUCTION:\*\*\s*(.*?)\s*\*\*MAIN CONTENT:\*\*/is);
      if (introMatch) {
        sections.introduction = introMatch[1].trim();
        console.log('✅ Found introduction section');
      } else {
        // Try alternative formats
        const altIntroMatch = content.match(/introduction[:\s]*\n?(.*?)\n.*?main[\s_]content/is) ||
                              content.match(/^(.*?)\n.*?main[\s_]content/is);
        if (altIntroMatch) {
          sections.introduction = altIntroMatch[1].trim();
          console.log('✅ Found introduction section (alternative format)');
        } else {
          console.log('⚠️ No introduction section found');
          // Use first paragraph as introduction
          const firstParagraph = content.split('\n\n')[0];
          if (firstParagraph && firstParagraph.length > 20) {
            sections.introduction = firstParagraph.trim();
            console.log('📝 Using first paragraph as introduction');
          }
        }
      }

      // Extract main content - more flexible regex
      const contentMatch = content.match(/\*\*MAIN CONTENT:\*\*\s*(.*?)\s*\*\*EXAMPLES:\*\*/is);
      if (contentMatch) {
        sections.mainContent = contentMatch[1].trim();
        console.log('✅ Found main content section');
      } else {
        // Try alternative formats
        const altContentMatch = content.match(/main[\s_]content[:\s]*\n?(.*?)\n.*?examples/is);
        if (altContentMatch) {
          sections.mainContent = altContentMatch[1].trim();
          console.log('✅ Found main content section (alternative format)');
        } else {
          console.log('⚠️ No main content section found');
          // Use entire content if no sections found
          sections.mainContent = content.substring(0, 500).trim();
          console.log('📝 Using truncated content as main content');
        }
      }

      // Extract examples - more flexible regex
      const examplesMatch = content.match(/\*\*EXAMPLES:\*\*\s*(.*?)\s*\*\*PRACTICE QUESTIONS:\*\*/is);
      if (examplesMatch) {
        const exampleText = examplesMatch[1].trim();
        const exampleMatches = exampleText.match(/Example \d+:(.*?)(?=Example \d+:|$)/gis);
        if (exampleMatches) {
          sections.examples = exampleMatches.map(ex => ex.replace(/Example \d+:/i, '').trim());
          console.log('✅ Found', sections.examples.length, 'examples');
        } else {
          // Try to split by numbered lists or bullet points
          const altExamples = exampleText.split(/\n\s*(?:\d+\.|[-*])\s+/).filter(ex => ex.trim().length > 10);
          if (altExamples.length > 0) {
            sections.examples = altExamples.map(ex => ex.trim());
            console.log('✅ Found', sections.examples.length, 'examples (alternative format)');
          } else {
            sections.examples = [exampleText.trim()];
            console.log('✅ Using entire examples section as single example');
          }
        }
      } else {
        console.log('⚠️ No examples section found');
      }

      // Extract practice questions - more flexible regex
      const practiceMatch = content.match(/\*\*PRACTICE QUESTIONS:\*\*\s*(.*?)\s*\*\*TRUE\/FALSE:\*\*/is);
      if (practiceMatch) {
        const practiceText = practiceMatch[1].trim();
        // Parse multiple choice questions with more flexible patterns
        const qMatches = practiceText.match(/Q\d*[:\.]?\s*(.*?)(?=Q\d|$)/gis);
        if (qMatches) {
          sections.practiceQuestions = qMatches.map((q, index) => {
            // Extract question and options with various formats
            const lines = q.split('\n').map(line => line.trim()).filter(line => line);
            if (lines.length >= 5) {
              const questionText = lines[0].replace(/^Q\d*[:\.]?\s*/i, '').trim();
              const options = [];
              let correctAnswer = 'A';
              
              for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                if (line.match(/^[A-D][\)\.]?\s*/i)) {
                  options.push(line.replace(/^[A-D][\)\.]?\s*/i, '').trim());
                } else if (line.match(/^Answer\s*[:=]\s*([A-D])/i)) {
                  correctAnswer = line.match(/^Answer\s*[:=]\s*([A-D])/i)[1].toUpperCase();
                }
              }
              
              if (questionText && options.length >= 4) {
                return {
                  question: questionText,
                  options: options.slice(0, 4), // Ensure exactly 4 options
                  correctAnswer: correctAnswer,
                  type: 'multiple-choice'
                };
              }
            }
            return null;
          }).filter(Boolean);
          console.log('✅ Found', sections.practiceQuestions.length, 'practice questions');
        } else {
          console.log('⚠️ Practice questions section found but no questions parsed');
        }
      } else {
        console.log('⚠️ No practice questions section found');
      }

      // Extract assessment questions
      const assessmentMatch = content.match(/\*\*ASSESSMENT QUESTIONS:\*\*(.*?)\*\*TRUE\/FALSE:/s);
      if (assessmentMatch) {
        const assessmentText = assessmentMatch[1].trim();
        const assessmentQuestions = assessmentText.split(/\d+\./).filter(q => q.trim());
        
        sections.assessmentQuestions = assessmentQuestions.map(q => {
          if (!q.trim()) return null;
          
          try {
            // Extract question and options with various formats
            const lines = q.split('\n').map(line => line.trim()).filter(line => line);
            if (lines.length >= 5) {
              const questionText = lines[0].replace(/^Q\d*[:\.]?\s*/i, '').trim();
              const options = [];
              let correctAnswer = 'A';
              
              for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                if (line.match(/^[A-D][\)\.]?\s*/i)) {
                  options.push(line.replace(/^[A-D][\)\.]?\s*/i, '').trim());
                } else if (line.match(/^Answer\s*[:=]\s*([A-D])/i)) {
                  correctAnswer = line.match(/^Answer\s*[:=]\s*([A-D])/i)[1].toUpperCase();
                }
              }
              
              if (questionText && options.length >= 4) {
                return {
                  question: questionText,
                  options: options.slice(0, 4), // Ensure exactly 4 options
                  correctAnswer: correctAnswer,
                  type: 'multiple-choice'
                };
              }
            }
            return null;
          } catch (err) {
            console.warn('Error parsing assessment question:', err.message);
            return null;
          }
        }).filter(Boolean);
        console.log('✅ Found', sections.assessmentQuestions.length, 'assessment questions');
      } else {
        console.log('⚠️ No assessment questions section found');
      }

      // Extract true/false questions
      const tfMatch = content.match(/\*\*TRUE\/FALSE:\*\*(.*?)$/s);
      if (tfMatch) {
        const tfText = tfMatch[1].trim();
        const tfMatches = tfText.match(/\d+\.\s*(.*?)\s*\((True|False)\)/g);
        if (tfMatches) {
          sections.trueFalse = tfMatches.map(tf => {
            const match = tf.match(/\d+\.\s*(.*?)\s*\((True|False)\)/);
            if (match) {
              return {
                statement: match[1].trim(),
                answer: match[2].toLowerCase() === 'true',
                type: 'true-false'
              };
            }
            return null;
          }).filter(Boolean);
          console.log('✅ Found', sections.trueFalse.length, 'true/false questions');
        } else {
          console.log('⚠️ True/false section found but no statements parsed');
        }
      } else {
        console.log('⚠️ No true/false section found');
      }

      // Return formatted lesson
      console.log('📦 Building final lesson structure...');
      const lesson = {
        title: subtopic,
        content: sections.mainContent || sections.introduction || `Comprehensive lesson on ${subtopic}`,
        explanation: sections.introduction || `Introduction to ${subtopic}`,
        examples: sections.examples.length > 0 ? sections.examples : [
          `Basic example of ${subtopic}`,
          `Intermediate example of ${subtopic}`,
          `Advanced example of ${subtopic}`
        ],
        difficulty: difficulty,
        estimatedTime: 20,
        quizzes: {
          practice: {
            questions: (sections.practiceQuestions || []).map((q, index) => ({
              id: `practice_${Date.now()}_${index}`,
              question: q.question,
              options: q.options,
              correctAnswer: ['A', 'B', 'C', 'D'].indexOf(q.correctAnswer.toUpperCase()),
              explanation: `Correct answer is ${q.correctAnswer}`,
              type: 'multiple-choice'
            }))
          },
          assessment: {
            questions: (sections.assessmentQuestions || []).map((q, index) => ({
              id: `assessment_${Date.now()}_${index}`,
              question: q.question,
              options: q.options,
              correctAnswer: ['A', 'B', 'C', 'D'].indexOf(q.correctAnswer.toUpperCase()),
              explanation: `Correct answer is ${q.correctAnswer}`,
              type: 'multiple-choice'
            }))
          },
          trueFalse: {
            statements: sections.trueFalse.map((tf, index) => ({
              id: `tf_${Date.now()}_${index}`,
              statement: tf.statement,
              correctAnswer: tf.answer,
              explanation: `This statement is ${tf.answer ? 'True' : 'False'}`,
              type: 'true-false'
            }))
          },
          multipleChoice: {
            questions: sections.practiceQuestions.map((q, index) => ({
              id: `mc_${Date.now()}_${index}`,
              question: q.question,
              options: q.options,
              correctAnswer: ['A', 'B', 'C', 'D'].indexOf(q.correctAnswer.toUpperCase()),
              explanation: `Correct answer is ${q.correctAnswer}`,
              type: 'multiple-choice'
            }))
          }
        },
        completed: false,
        progress: 0,
        lastAccessed: new Date().toISOString().split('T')[0]
      };

      console.log('✅ Lesson structure built successfully:');
      console.log(`   - Content: ${lesson.content.length} chars`);
      console.log(`   - Examples: ${lesson.examples.length}`);
      console.log(`   - Practice Questions: ${lesson.quizzes.practice.questions.length}`);
      console.log(`   - Assessment Questions: ${lesson.quizzes.assessment.questions.length}`);
      console.log(`   - True/False: ${lesson.quizzes.trueFalse.statements.length}`);

      return lesson;

    } catch (parseError) {
      console.warn('⚠️ Failed to parse comprehensive lesson:', parseError.message);
      console.log('📝 Using fallback structure instead');
      return this.createFallbackLesson(subtopic, 'Programming', difficulty);
    }
  }

  /**
   * Parse examples text into array format
   */
  parseExamplesFromText(examplesText) {
    if (!examplesText) return [];
    
    // Split by numbered examples or bullet points
    const examples = examplesText
      .split(/(?:\n|^)(?:\d+\.|\-|\*)\s+/)
      .filter(example => example.trim().length > 10)
      .slice(0, 5); // Limit to 5 examples
      
    return examples.length > 0 ? examples : [examplesText];
  }

  /**
   * Generate quiz questions for a lesson in the correct format
   */
  async generateQuizForLesson(subtopic, difficulty) {
    try {
      const practicePrompt = `Create 3 multiple choice practice questions for ${subtopic} at ${difficulty} level. Format: Q: question text | A: option1 | B: option2 | C: option3 | D: option4 | Correct: A | Explanation: why`;
      const practiceText = await this.generateAIText(practicePrompt, 300, 2000);
      const practiceQuestions = this.parseQuizQuestions(practiceText, 'practice');
      
      const assessmentPrompt = `Create 2 multiple choice assessment questions for ${subtopic} at ${difficulty} level. Format: Q: question text | A: option1 | B: option2 | C: option3 | D: option4 | Correct: B | Explanation: why`;
      const assessmentText = await this.generateAIText(assessmentPrompt, 200, 2000);
      const assessmentQuestions = this.parseQuizQuestions(assessmentText, 'assessment');
      
      return {
        practice: { questions: practiceQuestions },
        assessment: { questions: assessmentQuestions },
        challenge: { questions: [] }
      };
    } catch (error) {
      console.error('Quiz generation error:', error.message);
      return {
        practice: { questions: this.getFallbackQuizQuestions(subtopic, difficulty, 'practice') },
        assessment: { questions: this.getFallbackQuizQuestions(subtopic, difficulty, 'assessment') }, 
        challenge: { questions: [] }
      };
    }
  }

  /**
   * Parse quiz questions from generated text into proper format
   */
  parseQuizQuestions(text, type) {
    const questions = [];
    const questionBlocks = text.split(/Q:|Question \d+:/).filter(block => block.trim());
    
    questionBlocks.forEach((block, index) => {
      const lines = block.split('|').map(line => line.trim());
      if (lines.length >= 6) {
        const questionText = lines[0].replace(/^\d+\.?\s*/, '').trim();
        const options = [
          lines[1].replace(/^A:\s*/, ''),
          lines[2].replace(/^B:\s*/, ''),
          lines[3].replace(/^C:\s*/, ''),
          lines[4].replace(/^D:\s*/, '')
        ];
        const correctLetter = lines[5].replace(/^Correct:\s*/, '').trim().toUpperCase();
        const correctAnswer = ['A', 'B', 'C', 'D'].indexOf(correctLetter);
        const explanation = lines[6] ? lines[6].replace(/^Explanation:\s*/, '') : '';
        
        if (questionText && options.every(opt => opt.length > 0) && correctAnswer >= 0) {
          questions.push({
            id: `${type}_${Date.now()}_${index}`,
            question: questionText,
            options: options,
            correctAnswer: correctAnswer,
            explanation: explanation
          });
        }
      }
    });
    
    // Fallback if parsing failed
    if (questions.length === 0) {
      return this.getFallbackQuizQuestions(`Topic: ${text.substring(0, 30)}...`, 'intermediate', type);
    }
    
    return questions;
  }

  /**
   * Generate example section using Gemini API
   */
  async generateExampleSection(subtopic, mainTopic) {
    try {
      const examplesPrompt = `Create practical examples for ${subtopic} in ${mainTopic}. Include code examples, real-world applications, and step-by-step explanations:`;
      const examplesText = await this.generateAIText(examplesPrompt, 250);
      
      // Generate code example using Gemini API
      const codeExample = await this.generateCodeExample(subtopic, this.getLanguageFromTopic(mainTopic));
      
      return {
        text: examplesText,
        codeExample: codeExample,
        realWorldApplications: await this.generateRealWorldApplications(subtopic)
      };
    } catch (error) {
      console.error('Example generation error:', error.message);
      return this.getFallbackExamples(subtopic, mainTopic);
    }
  }

  /**
   * Generate real-world applications using Gemini API
   */
  async generateRealWorldApplications(subtopic) {
    const prompt = `List 3-5 real-world applications and use cases for ${subtopic}. Explain where and why these concepts are used in professional development:`;
    
    try {
      const applications = await this.generateAIText(prompt, 200);
      return applications;
    } catch (error) {
      console.error('Real-world applications generation error:', error.message);
      return `Real-world applications of ${subtopic} include web development, software engineering, data analysis, and system design. These concepts are widely used in professional programming environments.`;
    }
  }

  /**
   * Generate practice questions using Gemini API
   */
  async generatePracticeQuestions(subtopic, difficulty) {
    const prompt = `Create 3-5 practice questions for ${subtopic} at ${difficulty} level. Include a mix of conceptual and practical questions:`;
    
    try {
      const questionsText = await this.generateAIText(prompt, 250);
      return this.parsePracticeQuestions(questionsText, subtopic);
    } catch (error) {
      console.error('Practice questions generation error:', error.message);
      return this.getFallbackPracticeQuestions(subtopic, difficulty);
    }
  }

  /**
   * Parse practice questions from AI-generated text
   */
  parsePracticeQuestions(questionsText, subtopic) {
    const questions = [];
    const lines = questionsText.split('\n').filter(line => line.trim());
    
    let currentQuestion = null;
    
    for (const line of lines) {
      if (line.match(/^\d+\.|^Q\d+|^Question/i)) {
        if (currentQuestion) {
          questions.push(currentQuestion);
        }
        currentQuestion = {
          question: line.replace(/^\d+\.\s*|^Q\d+:?\s*|^Question\s*\d*:?\s*/i, '').trim(),
          type: 'conceptual',
          difficulty: 'intermediate'
        };
      } else if (currentQuestion && line.trim()) {
        currentQuestion.question += ' ' + line.trim();
      }
    }
    
    if (currentQuestion) {
      questions.push(currentQuestion);
    }
    
    return questions.length > 0 ? questions : this.getFallbackPracticeQuestions(subtopic, 'intermediate');
  }

  /**
   * Generate quiz using Gemini API
   */
  async generateQuiz(subtopic, difficulty) {
    try {
      // Generate multiple choice questions using Gemini API
      const mcqPrompt = `Create 2 multiple choice questions about ${subtopic} at ${difficulty} level. Format each question as:
Question: [question text]
A) [option A]
B) [option B] 
C) [option C]
D) [option D]
Correct: [A/B/C/D]
Explanation: [why this is correct]`;

      const mcqText = await this.generateAIText(mcqPrompt, 300);
      const multipleChoice = this.parseMCQuestions(mcqText, subtopic);

      // Generate true/false questions using Gemini API
      const tfPrompt = `Create 2 true/false questions about ${subtopic}. Format each as:
Statement: [statement]
Answer: [True/False]
Explanation: [explanation]`;

      const tfText = await this.generateAIText(tfPrompt, 150);
      const trueFalse = this.parseTFQuestions(tfText, subtopic);

      return {
        multipleChoice: multipleChoice,
        trueFalse: trueFalse,
        coding: [] // Keep coding challenges simple for now
      };
      
    } catch (error) {
      console.error('Quiz generation error:', error.message);
      return this.getFallbackQuiz(subtopic, difficulty);
    }
  }

  /**
   * Parse multiple choice questions from AI text
   */
  parseMCQuestions(text, subtopic) {
    const questions = [];
    const sections = text.split(/Question:/i).filter(section => section.trim());
    
    for (const section of sections.slice(0, 2)) { // Limit to 2 questions
      const lines = section.split('\n').map(l => l.trim()).filter(l => l);
      if (lines.length >= 6) {
        const question = lines[0];
        const options = [];
        let correctAnswer = 'A';
        let explanation = '';
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          if (line.match(/^[A-D]\)/)) {
            options.push(line.substring(2).trim());
          } else if (line.match(/^Correct:/i)) {
            correctAnswer = line.replace(/^Correct:\s*/i, '').trim().toUpperCase();
          } else if (line.match(/^Explanation:/i)) {
            explanation = line.replace(/^Explanation:\s*/i, '').trim();
          }
        }
        
        if (question && options.length >= 4) {
          questions.push({
            question: question,
            options: options,
            correctAnswer: correctAnswer,
            explanation: explanation || `This tests understanding of ${subtopic} concepts.`
          });
        }
      }
    }
    
    return questions.length > 0 ? questions : this.getFallbackPracticeQuestions(subtopic);
  }

  /**
   * Parse true/false questions from AI text
   */
  parseTFQuestions(text, subtopic) {
    const questions = [];
    const sections = text.split(/Statement:/i).filter(section => section.trim());
    
    for (const section of sections.slice(0, 2)) { // Limit to 2 questions
      const lines = section.split('\n').map(l => l.trim()).filter(l => l);
      if (lines.length >= 3) {
        const statement = lines[0];
        let correctAnswer = true;
        let explanation = '';
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          if (line.match(/^Answer:/i)) {
            correctAnswer = line.replace(/^Answer:\s*/i, '').trim().toLowerCase() === 'true';
          } else if (line.match(/^Explanation:/i)) {
            explanation = line.replace(/^Explanation:\s*/i, '').trim();
          }
        }
        
        if (statement) {
          questions.push({
            statement: statement,
            correctAnswer: correctAnswer,
            explanation: explanation || `This statement tests understanding of ${subtopic}.`
          });
        }
      }
    }
    
    return questions.length > 0 ? questions : this.getFallbackTFQuestions(subtopic);
  }

  /**
   * Get programming language from topic
   */
  getLanguageFromTopic(topic) {
    const topicLower = topic.toLowerCase();
    if (topicLower.includes('python')) return 'python';
    if (topicLower.includes('javascript') || topicLower.includes('js')) return 'javascript';
    if (topicLower.includes('java')) return 'java';
    if (topicLower.includes('c++')) return 'cpp';
    return 'javascript'; // Default
  }

  /**
   * Calculate estimated study time
   */
  calculateEstimatedTime(subtopic) {
    const baseTime = 15; // Base 15 minutes
    const complexityMultiplier = subtopic.toLowerCase().includes('advanced') ? 1.5 : 1;
    return Math.ceil(baseTime * complexityMultiplier);
  }

  /**
   * Main chunked lesson generation method
   */
  async* generateTopicLessonsChunked(topic, difficulty = 'intermediate', totalLessons = 4) {
    console.log(`🚀 Starting chunked generation for topic: ${topic}`);
    
    try {
      // Check for existing lesson plan
      const existingPlan = await this.checkExistingPlan(topic, difficulty);
      if (existingPlan) {
        console.log('✅ Found existing lesson plan in database');
        yield existingPlan;
        return;
      }

      const curriculum = this.topicCurriculum[topic.toLowerCase()] || {
        subtopics: [`Core Concepts`, `Fundamentals & Syntax`, `Practical Applications`, `Advanced Techniques`],
        difficulty: difficulty
      };

      const lessons = [];
      let lessonCount = 0;

      for (const subtopic of curriculum.subtopics.slice(0, totalLessons)) {
        lessonCount++;
        console.log(`🎯 Generating lesson ${lessonCount}/${totalLessons}: ${subtopic}`);
        
        try {
          // Set longer timeout for individual lesson generation
          const lessonPromise = this.generateComprehensiveLesson(subtopic, topic, difficulty);
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Lesson generation timeout')), 180000) // 3 minutes per lesson
          );
          
          const lesson = await Promise.race([lessonPromise, timeoutPromise]);
          lessons.push(lesson);
          console.log(`✅ Generated lesson: ${subtopic}`);
          
          // Yield progress update
          yield {
            type: 'progress',
            lesson: lesson,
            completed: lessonCount,
            total: totalLessons
          };
          
        } catch (error) {
          console.error(`⚠️ Failed to generate lesson ${lessonCount}, creating fallback`);
          const fallbackLesson = this.createFallbackLesson(subtopic, topic, difficulty);
          lessons.push(fallbackLesson);
          console.log(`✅ Generated lesson: ${subtopic}`);
          
          yield {
            type: 'progress', 
            lesson: fallbackLesson,
            completed: lessonCount,
            total: totalLessons
          };
        }
      }

      // Create final lesson plan
      const lessonPlan = {
        mainTopic: topic,
        difficulty: difficulty,
        totalLessons: lessons.length,
        lessons: lessons,
        metadata: {
          generatedAt: new Date(),
          estimatedStudyTime: lessons.reduce((total, lesson) => total + (lesson.estimatedTime || 15), 0),
          source: this.isGeminiAvailable ? 'gemini_api_generated' : 'mock_data_fallback'
        }
      };

      // Save to database only once
      try {
        const savedPlan = await this.saveLessonPlan(lessonPlan);
        // Return the saved plan with database ID
        yield {
          ...savedPlan.toObject ? savedPlan.toObject() : savedPlan,
          alreadySaved: true // Flag to prevent duplicate saves
        };
      } catch (dbError) {
        console.error('⚠️ Database save failed, returning generated data anyway');
        yield {
          ...lessonPlan,
          alreadySaved: false // Indicate save failed
        };
      }

    } catch (error) {
      console.error('❌ Topic lesson generation failed:', error.message);
      yield this.createEmergencyFallback(topic, difficulty);
    }
  }

  /**
   * Check for existing lesson plan in database
   */
  async checkExistingPlan(topic, difficulty) {
    try {
      // Skip database check for now to avoid timeout issues
      // TODO: Implement proper database caching later
      console.log(`⚡ Skipping database check for topic: ${topic} (performance optimization)`);
      return null;
      
      // Original database check code (commented out for stability)
      /*
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Database query timeout after 15 seconds')), 15000)
      );
      
      const queryPromise = TopicLessonPlan.findOne({
        mainTopic: { $regex: new RegExp(topic, 'i') },
        difficulty: difficulty
      }).sort({ generatedAt: -1 }).lean();

      const existingPlan = await Promise.race([queryPromise, timeoutPromise]);
      
      if (existingPlan) {
        try {
          await TopicLessonPlan.findByIdAndUpdate(existingPlan._id, {
            $push: {
              accessHistory: {
                accessedAt: new Date(),
                accessType: 'generated_request'
              }
            }
          });
        } catch (updateError) {
          console.warn('Failed to update access history:', updateError.message);
        }
      }
      
      return existingPlan;
      */
    } catch (error) {
      console.error('Database check error (falling back to generation):', error.message);
      return null;
    }
  }

  /**
   * Save lesson plan to database
   */
  async saveLessonPlan(lessonPlan) {
    try {
      // Debug: Log the lesson plan structure before saving
      console.log('🔍 Saving lesson plan with structure:');
      console.log('   - Main Topic:', lessonPlan.mainTopic);
      console.log('   - Lessons count:', lessonPlan.lessons?.length);
      
      // Validate and clean the lesson plan data
      const cleanedLessonPlan = {
        mainTopic: lessonPlan.mainTopic || 'Untitled Topic',
        difficulty: lessonPlan.difficulty || 'intermediate',
        totalLessons: lessonPlan.lessons?.length || 0,
        lessons: (lessonPlan.lessons || []).map(lesson => ({
          title: lesson.title || 'Untitled Lesson',
          content: lesson.content || 'Content not available',
          explanation: lesson.explanation || 'Explanation not available',
          examples: Array.isArray(lesson.examples) ? lesson.examples : [],
          difficulty: lesson.difficulty || lessonPlan.difficulty || 'intermediate',
          estimatedTime: lesson.estimatedTime || 15,
          quizzes: {
            practice: {
              questions: Array.isArray(lesson.quizzes?.practice?.questions) 
                ? lesson.quizzes.practice.questions 
                : []
            },
            assessment: {
              questions: Array.isArray(lesson.quizzes?.assessment?.questions) 
                ? lesson.quizzes.assessment.questions 
                : []
            },
            trueFalse: {
              statements: Array.isArray(lesson.quizzes?.trueFalse?.statements) 
                ? lesson.quizzes.trueFalse.statements 
                : []
            }
          },
          completed: lesson.completed || false,
          progress: lesson.progress || 0,
          lastAccessed: lesson.lastAccessed || new Date().toISOString().split('T')[0]
        })),
        metadata: lessonPlan.metadata || {
          generatedAt: new Date(),
          estimatedStudyTime: 60,
          source: 'generated'
        }
      };
      
      console.log('🔍 Cleaned lesson plan structure:');
      console.log('   - Assessment questions in first lesson:', cleanedLessonPlan.lessons[0]?.quizzes?.assessment?.questions?.length || 0);
      
      // Add timeout to save operation
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Database save timeout after 10 seconds')), 10000)
      );
      
      const newPlan = new TopicLessonPlan(cleanedLessonPlan);
      const savePromise = newPlan.save();
      
      const savedPlan = await Promise.race([savePromise, timeoutPromise]);
      console.log('✅ Lesson plan saved to database with ID:', savedPlan._id);
      return { ...savedPlan.toObject(), alreadySaved: true };
    } catch (error) {
      console.error('Database save error (proceeding without save):', error.message);
      // Don't throw error, just return the unsaved plan without alreadySaved flag
      return { ...lessonPlan, alreadySaved: false };
    }
  }

  /**
   * Create engaging fallback lesson when AI generation fails
   */
  createFallbackLesson(subtopic, mainTopic, difficulty) {
    const topicEmojis = {
      'javascript': '🚀',
      'python': '🐍', 
      'linkedlist': '🔗',
      'oop': '🏗️',
      'algorithm': '⚡'
    };
    
    const emoji = topicEmojis[mainTopic.toLowerCase()] || '📚';
    
    const content = `${subtopic} is a core concept that every developer should master. Here's what makes it special:

🎯 **Key Learning Points:**
• Understand the fundamental principles behind ${subtopic}
• Learn practical applications and real-world use cases  
• Master the syntax and implementation details
• Develop problem-solving skills using these concepts

💡 **Why It Matters:**
This topic forms the foundation for advanced programming concepts and is essential for building scalable, maintainable applications. Professional developers use these principles daily in their work.

🚀 **What You'll Achieve:**
By the end of this lesson, you'll have a solid understanding of ${subtopic} and be able to apply these concepts in your own projects with confidence!`;

    const explanation = `${emoji} Welcome to ${subtopic}! This is a fundamental concept in ${mainTopic} that will enhance your programming skills. Understanding ${subtopic} is crucial for building robust and efficient applications. Let's explore this exciting topic together and discover how it can transform your coding abilities!`;

    return {
      title: subtopic,
      content: content,
      explanation: explanation,
      examples: this.getFallbackExamples(subtopic, mainTopic),
      difficulty: difficulty,
      estimatedTime: 20,
      quizzes: {
        practice: {
          questions: this.getFallbackQuizQuestions(subtopic, difficulty, 'practice')
        },
        assessment: {
          questions: this.getFallbackQuizQuestions(subtopic, difficulty, 'assessment')
        },
        challenge: {
          questions: []
        }
      }
    };
  }

  /**
   * Generate fallback quiz questions in proper format
   */
  getFallbackQuizQuestions(topic, difficulty, type) {
    const questions = [];
    const questionCount = type === 'practice' ? 3 : 2;
    
    for (let i = 0; i < questionCount; i++) {
      questions.push({
        id: `${type}_fallback_${Date.now()}_${i}`,
        question: `Which of the following best describes ${topic}?`,
        options: [
          `A fundamental concept in programming`,
          `An advanced technique used by experts`,
          `A deprecated feature no longer used`,
          `A tool for debugging applications`
        ],
        correctAnswer: 0,
        explanation: `${topic} is indeed a fundamental concept that every developer should understand.`
      });
    }
    
    return questions;
  }

  /**
   * Get a lesson plan by topic from the database
   */
  async getLessonPlanByTopic(topic) {
    try {
      // Case-insensitive search for the topic
      const lessonPlan = await TopicLessonPlan.findOne({ topic: new RegExp(`^${topic}$`, 'i') });
      return lessonPlan;
    } catch (error) {
      console.error(`Error retrieving lesson plan for topic "${topic}":`, error);
      throw new Error('Failed to retrieve lesson plan by topic');
    }
  }

  /**
   * Get a lesson plan by ID from the database
   */
  async getLessonPlanById(id) {
    try {
      const lessonPlan = await TopicLessonPlan.findById(id);
      return lessonPlan;
    } catch (error) {
      console.error(`Error retrieving lesson plan with ID "${id}":`, error);
      throw new Error('Failed to retrieve lesson plan by ID');
    }
  }

  /**
   * Get all lesson plans from the database
   */
  async getAllLessonPlans() {
    try {
      const allLessons = await TopicLessonPlan.find({}).sort({ createdAt: -1 });
      return allLessons;
    } catch (error) {
      console.error('Error retrieving all lesson plans:', error);
      throw new Error('Failed to retrieve all lesson plans');
    }
  }

  /**
   * Get recent lesson plans from the database
   */
  async getRecentLessonPlans(limit = 5) {
    try {
      const recentLessons = await TopicLessonPlan.find({})
        .sort({ createdAt: -1 })
        .limit(limit);
      return recentLessons;
    } catch (error) {
      console.error(`Error retrieving recent lesson plans (limit: ${limit}):`, error);
      throw new Error('Failed to retrieve recent lesson plans');
    }
  }

  /**
   * Record lesson activity (completion, progress, etc.)
   */
  async recordLessonActivity(planId, action) {
    try {
      const lessonPlan = await TopicLessonPlan.findById(planId);
      if (!lessonPlan) {
        throw new Error('Lesson plan not found');
      }

      // Update activity metadata
      if (!lessonPlan.metadata.activity) {
        lessonPlan.metadata.activity = [];
      }

      lessonPlan.metadata.activity.push({
        action: action,
        timestamp: new Date()
      });

      await lessonPlan.save();
      return { success: true, message: 'Activity recorded' };
    } catch (error) {
      console.error('Error recording lesson activity:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get fallback practice questions
   */
  getFallbackPracticeQuestions(subtopic, difficulty = 'intermediate') {
    return [
      {
        question: `What is the main purpose of ${subtopic}?`,
        type: 'short_answer',
        difficulty: difficulty,
        hints: [`Think about the core functionality of ${subtopic}`]
      },
      {
        question: `How would you implement ${subtopic} in a real project?`,
        type: 'essay',
        difficulty: difficulty,
        hints: [`Consider practical applications and use cases`]
      },
      {
        question: `What are the key benefits of using ${subtopic}?`,
        type: 'multiple_choice',
        difficulty: difficulty,
        options: ['Efficiency', 'Maintainability', 'Performance', 'All of the above'],
        correct: 'All of the above'
      }
    ];
  }

  /**
   * Get fallback quiz questions
   */
  getFallbackQuiz(subtopic, difficulty = 'intermediate') {
    return {
      questions: [
        {
          question: `What is the main concept behind ${subtopic}?`,
          options: ['Concept A', 'Concept B', 'Core Principle', 'All of the above'],
          correct: 'Core Principle',
          explanation: `${subtopic} is built around core principles that guide its implementation`
        },
        {
          question: `When would you use ${subtopic}?`,
          options: ['Never', 'Sometimes', 'When appropriate', 'Always'],
          correct: 'When appropriate',
          explanation: `${subtopic} should be used when it fits the problem requirements`
        }
      ]
    };
  }

  /**
   * Get fallback examples
   */
  getFallbackExamples(subtopic, mainTopic) {
    return [
      {
        title: `Basic ${subtopic} Example`,
        description: `A simple example demonstrating ${subtopic} concepts`,
        code: `// Basic ${subtopic} implementation\n// This example shows fundamental concepts`,
        explanation: `This example illustrates the core principles of ${subtopic}`
      },
      {
        title: `Advanced ${subtopic} Usage`,
        description: `More complex application of ${subtopic}`,
        code: `// Advanced ${subtopic} example\n// This shows more sophisticated usage`,
        explanation: `This demonstrates advanced techniques for ${subtopic}`
      }
    ];
  }

  /**
   * Create emergency fallback content when everything else fails
   */
  createEmergencyFallback(topic, difficulty = 'intermediate') {
    const fallbackLessons = [
      {
        title: `Introduction to ${topic}`,
        content: `# Introduction to ${topic}

## Overview
${topic} is an important concept in programming and computer science.

## Key Points
- Understanding the fundamentals
- Practical applications
- Best practices
- Common use cases

## Learning Objectives
By the end of this lesson, you will:
- Understand the basic concepts of ${topic}
- Know how to apply ${topic} in practice
- Recognize common patterns and techniques`,
        examples: [`Basic example of ${topic}`, `Practical application of ${topic}`],
        difficulty: difficulty,
        estimatedTime: 20,
        quizzes: {
          practice: {
            questions: [{
              id: 'fallback_1',
              question: `What is ${topic}?`,
              options: ['A concept', 'A technique', 'A tool', 'All of the above'],
              correctAnswer: 3,
              explanation: `${topic} encompasses various aspects of programming`
            }]
          }
        }
      }
    ];

    return {
      mainTopic: topic,
      difficulty: difficulty,
      lessons: fallbackLessons,
      totalLessons: 1,
      metadata: {
        generatedAt: new Date(),
        estimatedStudyTime: '20 minutes',
        source: 'emergency_fallback',
        aiModel: 'fallback'
      },
      accessHistory: [],
      _id: 'fallback_' + Date.now()
    };
  }
}

module.exports = TopicLessonGenerator;
