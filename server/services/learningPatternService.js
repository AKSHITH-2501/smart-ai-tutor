const { GoogleGenerativeAI } = require('@google/generative-ai');
const Assignment = require('../models/Assignment');
const StudySession = require('../models/StudySession');
const Subject = require('../models/Subject');

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);

class LearningPatternService {
  
  /**
   * 🎯 Advanced Learning Style Detection
   * Analyzes study patterns to identify optimal learning approaches
   */
  async detectLearningStyle(userId, timeRange = 90) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - timeRange);

      // Gather learning behavior data
      const studySessions = await StudySession.find({
        student: userId,
        startTime: { $gte: startDate },
        endTime: { $exists: true }
      })
      .populate('subject', 'name category')
      .lean();

      const assignments = await Assignment.find({
        student: userId,
        completedAt: { $gte: startDate },
        status: 'completed'
      })
      .populate('subject', 'name category')
      .lean();

      // Analyze different learning dimensions
      const timePreferences = this.analyzeTimePreferences(studySessions);
      const sessionLengthPreferences = this.analyzeSessionLength(studySessions);
      const subjectPerformancePatterns = this.analyzeSubjectPatterns(assignments, studySessions);
      const environmentPreferences = this.analyzeEnvironmentPreferences(studySessions);
      const focusPatterns = this.analyzeFocusPatterns(studySessions);
      const breakPatterns = this.analyzeBreakPatterns(studySessions);

      // Generate learning style profile
      const learningStyle = this.generateLearningStyleProfile({
        timePreferences,
        sessionLengthPreferences,
        subjectPerformancePatterns,
        environmentPreferences,
        focusPatterns,
        breakPatterns
      });

      // AI-enhanced learning recommendations
      const aiRecommendations = await this.generateAILearningRecommendations(learningStyle, studySessions, assignments);

      return {
        userId,
        analysisDate: new Date(),
        timeRange: `${timeRange} days`,
        learningStyle,
        patterns: {
          timePreferences,
          sessionLengthPreferences,
          subjectPerformancePatterns,
          environmentPreferences,
          focusPatterns,
          breakPatterns
        },
        recommendations: aiRecommendations,
        confidence: this.calculateAnalysisConfidence(studySessions, assignments)
      };

    } catch (error) {
      console.error('❌ Learning Style Detection Error:', error);
      throw new Error('Failed to detect learning style');
    }
  }

  /**
   * ⏰ Analyze Optimal Study Time Preferences
   */
  analyzeTimePreferences(studySessions) {
    const hourlyPerformance = new Array(24).fill(0);
    const hourlyCount = new Array(24).fill(0);
    const dailyPerformance = new Array(7).fill(0);
    const dailyCount = new Array(7).fill(0);

    studySessions.forEach(session => {
      const hour = new Date(session.startTime).getHours();
      const day = new Date(session.startTime).getDay();
      const performance = this.calculateSessionPerformance(session);

      hourlyPerformance[hour] += performance;
      hourlyCount[hour]++;
      dailyPerformance[day] += performance;
      dailyCount[day]++;
    });

    // Calculate average performance by hour
    const avgHourlyPerformance = hourlyPerformance.map((total, index) => 
      hourlyCount[index] > 0 ? total / hourlyCount[index] : 0
    );

    // Calculate average performance by day
    const avgDailyPerformance = dailyPerformance.map((total, index) => 
      dailyCount[index] > 0 ? total / dailyCount[index] : 0
    );

    // Identify peak performance times
    const peakHours = this.findPeakHours(avgHourlyPerformance, hourlyCount);
    const peakDays = this.findPeakDays(avgDailyPerformance, dailyCount);

    // Determine chronotype
    const chronotype = this.determineChronotype(peakHours);

    return {
      peakHours,
      peakDays,
      chronotype,
      hourlyDistribution: avgHourlyPerformance,
      dailyDistribution: avgDailyPerformance,
      insights: this.generateTimeInsights(peakHours, peakDays, chronotype)
    };
  }

  /**
   * 📏 Analyze Optimal Session Length Patterns
   */
  analyzeSessionLength(studySessions) {
    const sessionLengths = studySessions.map(session => ({
      duration: session.actualDuration || 0,
      performance: this.calculateSessionPerformance(session),
      focusLevel: session.focusLevel || 0
    }));

    // Group by session length ranges
    const ranges = {
      short: { min: 0, max: 30, sessions: [] },      // 0-30 minutes
      medium: { min: 30, max: 60, sessions: [] },    // 30-60 minutes
      long: { min: 60, max: 120, sessions: [] },     // 1-2 hours
      extended: { min: 120, max: 300, sessions: [] } // 2+ hours
    };

    sessionLengths.forEach(session => {
      Object.keys(ranges).forEach(range => {
        const { min, max } = ranges[range];
        if (session.duration >= min && session.duration < max) {
          ranges[range].sessions.push(session);
        }
      });
    });

    // Calculate performance for each range
    const rangeAnalysis = Object.keys(ranges).map(rangeName => {
      const range = ranges[rangeName];
      const avgPerformance = range.sessions.length > 0
        ? range.sessions.reduce((sum, s) => sum + s.performance, 0) / range.sessions.length
        : 0;
      const avgFocus = range.sessions.length > 0
        ? range.sessions.reduce((sum, s) => sum + s.focusLevel, 0) / range.sessions.length
        : 0;

      return {
        range: rangeName,
        duration: `${range.min}-${range.max} minutes`,
        sessionCount: range.sessions.length,
        avgPerformance: Math.round(avgPerformance * 100) / 100,
        avgFocus: Math.round(avgFocus * 10) / 10
      };
    });

    // Find optimal session length
    const optimalRange = rangeAnalysis
      .filter(range => range.sessionCount >= 3) // Minimum data points
      .sort((a, b) => b.avgPerformance - a.avgPerformance)[0];

    return {
      rangeAnalysis,
      optimalRange: optimalRange || null,
      averageSessionLength: sessionLengths.length > 0
        ? Math.round(sessionLengths.reduce((sum, s) => sum + s.duration, 0) / sessionLengths.length)
        : 0,
      recommendations: this.generateSessionLengthRecommendations(rangeAnalysis, optimalRange)
    };
  }

  /**
   * 📚 Analyze Subject-Specific Performance Patterns
   */
  analyzeSubjectPatterns(assignments, studySessions) {
    const subjectData = new Map();

    // Collect assignment data by subject
    assignments.forEach(assignment => {
      const subjectName = assignment.subject?.name || 'Unknown';
      if (!subjectData.has(subjectName)) {
        subjectData.set(subjectName, {
          name: subjectName,
          category: assignment.subject?.category || 'Other',
          grades: [],
          studyTime: 0,
          sessions: 0,
          assignments: 0
        });
      }

      const data = subjectData.get(subjectName);
      data.grades.push((assignment.grade?.score || 0) / (assignment.grade?.maxScore || 100) * 100);
      data.assignments++;
    });

    // Collect study session data by subject
    studySessions.forEach(session => {
      const subjectName = session.subject?.name || 'Unknown';
      if (subjectData.has(subjectName)) {
        const data = subjectData.get(subjectName);
        data.studyTime += session.actualDuration || 0;
        data.sessions++;
      }
    });

    // Analyze patterns for each subject
    const subjectAnalysis = Array.from(subjectData.values()).map(subject => {
      const avgGrade = subject.grades.length > 0
        ? subject.grades.reduce((sum, grade) => sum + grade, 0) / subject.grades.length
        : 0;
      const avgStudyTimePerAssignment = subject.assignments > 0
        ? subject.studyTime / subject.assignments
        : 0;

      // Determine learning efficiency for this subject
      const efficiency = this.calculateSubjectEfficiency(avgGrade, avgStudyTimePerAssignment);
      
      return {
        ...subject,
        avgGrade: Math.round(avgGrade * 100) / 100,
        avgStudyTimePerAssignment: Math.round(avgStudyTimePerAssignment),
        efficiency,
        strengthLevel: this.categorizeSubjectStrength(avgGrade, efficiency)
      };
    });

    // Identify learning preferences by subject category
    const categoryPatterns = this.analyzeCategoryPatterns(subjectAnalysis);

    return {
      subjectAnalysis: subjectAnalysis.sort((a, b) => b.avgGrade - a.avgGrade),
      categoryPatterns,
      strengths: subjectAnalysis.filter(s => s.strengthLevel === 'high'),
      challenges: subjectAnalysis.filter(s => s.strengthLevel === 'low'),
      insights: this.generateSubjectInsights(subjectAnalysis, categoryPatterns)
    };
  }

  /**
   * 🌍 Analyze Environment and Context Preferences
   */
  analyzeEnvironmentPreferences(studySessions) {
    const environmentData = {};

    studySessions.forEach(session => {
      const env = session.environment || 'unspecified';
      if (!environmentData[env]) {
        environmentData[env] = {
          sessions: 0,
          totalTime: 0,
          totalFocus: 0,
          performances: []
        };
      }

      const data = environmentData[env];
      data.sessions++;
      data.totalTime += session.actualDuration || 0;
      data.totalFocus += session.focusLevel || 0;
      data.performances.push(this.calculateSessionPerformance(session));
    });

    // Calculate averages for each environment
    const environmentAnalysis = Object.keys(environmentData).map(env => {
      const data = environmentData[env];
      return {
        environment: env,
        sessionCount: data.sessions,
        avgSessionLength: Math.round(data.totalTime / data.sessions),
        avgFocusLevel: Math.round((data.totalFocus / data.sessions) * 10) / 10,
        avgPerformance: Math.round((data.performances.reduce((sum, p) => sum + p, 0) / data.performances.length) * 100) / 100,
        totalTime: data.totalTime
      };
    }).sort((a, b) => b.avgPerformance - a.avgPerformance);

    const optimalEnvironment = environmentAnalysis[0] || null;

    return {
      environmentAnalysis,
      optimalEnvironment,
      recommendations: this.generateEnvironmentRecommendations(environmentAnalysis)
    };
  }

  /**
   * 🎯 Analyze Focus and Attention Patterns
   */
  analyzeFocusPatterns(studySessions) {
    const focusData = studySessions
      .filter(session => session.focusLevel !== undefined)
      .map(session => ({
        focusLevel: session.focusLevel,
        duration: session.actualDuration || 0,
        timeOfDay: new Date(session.startTime).getHours(),
        performance: this.calculateSessionPerformance(session)
      }));

    if (focusData.length === 0) {
      return {
        averageFocus: 0,
        focusDistribution: {},
        focusEfficiency: 0,
        patterns: [],
        recommendations: ['Track focus levels during study sessions for personalized insights']
      };
    }

    // Calculate focus statistics
    const averageFocus = focusData.reduce((sum, d) => sum + d.focusLevel, 0) / focusData.length;
    
    // Focus distribution
    const focusDistribution = {
      high: focusData.filter(d => d.focusLevel >= 8).length,
      medium: focusData.filter(d => d.focusLevel >= 6 && d.focusLevel < 8).length,
      low: focusData.filter(d => d.focusLevel < 6).length
    };

    // Focus efficiency (correlation between focus and performance)
    const focusEfficiency = this.calculateFocusEfficiency(focusData);

    // Identify focus patterns
    const patterns = this.identifyFocusPatterns(focusData);

    return {
      averageFocus: Math.round(averageFocus * 10) / 10,
      focusDistribution,
      focusEfficiency,
      patterns,
      recommendations: this.generateFocusRecommendations(averageFocus, patterns, focusEfficiency)
    };
  }

  /**
   * ⏸️ Analyze Break and Recovery Patterns
   */
  analyzeBreakPatterns(studySessions) {
    const sessionsWithBreaks = studySessions.filter(session => 
      session.breaks && session.breaks.length > 0
    );

    if (sessionsWithBreaks.length === 0) {
      return {
        breaksAnalysis: null,
        recommendations: ['Consider implementing regular breaks during longer study sessions']
      };
    }

    let totalBreaks = 0;
    let totalBreakTime = 0;
    const breakTypes = {};
    const sessionAnalysis = [];

    sessionsWithBreaks.forEach(session => {
      const breaks = session.breaks;
      totalBreaks += breaks.length;
      
      let sessionBreakTime = 0;
      breaks.forEach(breakItem => {
        const duration = breakItem.duration || 0;
        totalBreakTime += duration;
        sessionBreakTime += duration;
        
        const type = breakItem.type || 'unspecified';
        breakTypes[type] = (breakTypes[type] || 0) + 1;
      });

      sessionAnalysis.push({
        sessionDuration: session.actualDuration || 0,
        breakCount: breaks.length,
        totalBreakTime: sessionBreakTime,
        breakRatio: session.actualDuration > 0 ? sessionBreakTime / session.actualDuration : 0,
        performance: this.calculateSessionPerformance(session)
      });
    });

    // Calculate optimal break patterns
    const avgBreaksPerSession = totalBreaks / sessionsWithBreaks.length;
    const avgBreakDuration = totalBreaks > 0 ? totalBreakTime / totalBreaks : 0;
    
    // Find correlation between break patterns and performance
    const breakEffectiveness = this.analyzeBreakEffectiveness(sessionAnalysis);

    return {
      breaksAnalysis: {
        totalSessions: sessionsWithBreaks.length,
        avgBreaksPerSession: Math.round(avgBreaksPerSession * 10) / 10,
        avgBreakDuration: Math.round(avgBreakDuration),
        breakTypes,
        breakEffectiveness
      },
      recommendations: this.generateBreakRecommendations(avgBreaksPerSession, avgBreakDuration, breakEffectiveness)
    };
  }

  /**
   * 🧠 Generate Learning Style Profile
   */
  generateLearningStyleProfile(patterns) {
    const {
      timePreferences,
      sessionLengthPreferences,
      subjectPerformancePatterns,
      environmentPreferences,
      focusPatterns,
      breakPatterns
    } = patterns;

    // Determine primary learning characteristics
    const learningProfile = {
      chronotype: timePreferences.chronotype,
      optimalSessionLength: sessionLengthPreferences.optimalRange?.range || 'medium',
      preferredEnvironment: environmentPreferences.optimalEnvironment?.environment || 'unspecified',
      focusStyle: this.categorizeFocusStyle(focusPatterns.averageFocus, focusPatterns.patterns),
      subjectStrengths: subjectPerformancePatterns.strengths.map(s => s.category),
      learningChallenges: subjectPerformancePatterns.challenges.map(s => s.category)
    };

    // Generate learning style recommendations
    const styleRecommendations = this.generateStyleRecommendations(learningProfile);

    return {
      profile: learningProfile,
      recommendations: styleRecommendations,
      confidence: this.calculateProfileConfidence(patterns)
    };
  }

  /**
   * 🤖 Generate AI-Enhanced Learning Recommendations
   */
  async generateAILearningRecommendations(learningStyle, studySessions, assignments) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const prompt = `
      As an AI Learning Specialist, analyze this student's learning patterns and provide personalized recommendations:

      LEARNING PROFILE:
      - Chronotype: ${learningStyle.profile.chronotype}
      - Optimal Session Length: ${learningStyle.profile.optimalSessionLength}
      - Preferred Environment: ${learningStyle.profile.preferredEnvironment}
      - Focus Style: ${learningStyle.profile.focusStyle}
      - Subject Strengths: ${learningStyle.profile.subjectStrengths.join(', ')}
      - Learning Challenges: ${learningStyle.profile.learningChallenges.join(', ')}

      STUDY DATA:
      - Total Study Sessions: ${studySessions.length}
      - Total Assignments: ${assignments.length}
      - Average Focus Level: ${studySessions.length > 0 ? (studySessions.reduce((sum, s) => sum + (s.focusLevel || 0), 0) / studySessions.length).toFixed(1) : 'N/A'}/10

      Please provide:
      1. **Learning Style Assessment** (Primary learning style category and explanation)
      2. **Personalized Study Strategies** (4-5 specific techniques tailored to this profile)
      3. **Schedule Optimization** (Optimal study schedule recommendations)
      4. **Focus Enhancement** (Techniques to improve concentration and retention)
      5. **Challenge Areas** (Specific strategies for subjects/skills that need improvement)

      Format as JSON: {
        "learningStyleAssessment": "detailed assessment",
        "studyStrategies": ["strategy1", "strategy2", ...],
        "scheduleOptimization": ["schedule1", "schedule2", ...],
        "focusEnhancement": ["technique1", "technique2", ...],
        "challengeStrategies": ["strategy1", "strategy2", ...]
      }
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      try {
        const recommendations = JSON.parse(text);
        return {
          ...recommendations,
          confidence: 0.85,
          generatedAt: new Date(),
          model: 'gemini-1.5-flash'
        };
      } catch (parseError) {
        console.error('❌ AI Learning Recommendations Parse Error:', parseError);
        return this.getFallbackLearningRecommendations();
      }

    } catch (error) {
      console.error('❌ AI Learning Recommendations Error:', error);
      return this.getFallbackLearningRecommendations();
    }
  }

  // Helper Methods

  calculateSessionPerformance(session) {
    let performance = 0;
    
    // Focus level component (40%)
    performance += (session.focusLevel || 0) / 10 * 0.4;
    
    // Duration efficiency component (30%)
    const duration = session.actualDuration || 0;
    let durationScore = 0;
    if (duration >= 25 && duration <= 90) {
      durationScore = 1;
    } else if (duration < 25) {
      durationScore = duration / 25;
    } else {
      durationScore = Math.max(0.5, 1 - ((duration - 90) / 180));
    }
    performance += durationScore * 0.3;
    
    // Focus time ratio component (30%)
    const focusRatio = duration > 0 ? (session.focusTime || 0) / duration : 0;
    performance += focusRatio * 0.3;
    
    return Math.min(1, Math.max(0, performance));
  }

  findPeakHours(hourlyPerformance, hourlyCount) {
    return hourlyPerformance
      .map((performance, hour) => ({ hour, performance, count: hourlyCount[hour] }))
      .filter(item => item.count >= 2) // Minimum data points
      .sort((a, b) => b.performance - a.performance)
      .slice(0, 3)
      .map(item => item.hour);
  }

  findPeakDays(dailyPerformance, dailyCount) {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return dailyPerformance
      .map((performance, day) => ({ day: dayNames[day], performance, count: dailyCount[day] }))
      .filter(item => item.count >= 2)
      .sort((a, b) => b.performance - a.performance)
      .slice(0, 3)
      .map(item => item.day);
  }

  determineChronotype(peakHours) {
    if (peakHours.length === 0) return 'undefined';
    
    const avgPeakHour = peakHours.reduce((sum, hour) => sum + hour, 0) / peakHours.length;
    
    if (avgPeakHour < 10) return 'early_bird';
    if (avgPeakHour > 18) return 'night_owl';
    return 'intermediate';
  }

  generateTimeInsights(peakHours, peakDays, chronotype) {
    const insights = [];
    
    if (chronotype === 'early_bird') {
      insights.push('You perform best during morning hours - schedule difficult tasks early');
    } else if (chronotype === 'night_owl') {
      insights.push('Your peak performance occurs in evening hours - plan accordingly');
    }
    
    if (peakDays.length > 0) {
      insights.push(`Your most productive days are: ${peakDays.join(', ')}`);
    }
    
    return insights;
  }

  calculateSubjectEfficiency(avgGrade, studyTime) {
    if (studyTime === 0) return 0;
    return (avgGrade / 100) / (studyTime / 60); // Grade per hour
  }

  categorizeSubjectStrength(avgGrade, efficiency) {
    if (avgGrade >= 85 && efficiency >= 1) return 'high';
    if (avgGrade >= 75 && efficiency >= 0.5) return 'medium';
    return 'low';
  }

  analyzeCategoryPatterns(subjectAnalysis) {
    const categoryMap = new Map();
    
    subjectAnalysis.forEach(subject => {
      const category = subject.category;
      if (!categoryMap.has(category)) {
        categoryMap.set(category, {
          subjects: [],
          avgGrade: 0,
          avgEfficiency: 0
        });
      }
      categoryMap.get(category).subjects.push(subject);
    });
    
    // Calculate averages for each category
    Array.from(categoryMap.values()).forEach(category => {
      const subjects = category.subjects;
      category.avgGrade = subjects.reduce((sum, s) => sum + s.avgGrade, 0) / subjects.length;
      category.avgEfficiency = subjects.reduce((sum, s) => sum + s.efficiency, 0) / subjects.length;
    });
    
    return Object.fromEntries(categoryMap);
  }

  generateSubjectInsights(subjectAnalysis, categoryPatterns) {
    const insights = [];
    
    // Find best performing subject
    const topSubject = subjectAnalysis[0];
    if (topSubject) {
      insights.push(`Your strongest subject is ${topSubject.name} with ${topSubject.avgGrade}% average`);
    }
    
    // Find most challenging subject
    const challengingSubject = subjectAnalysis[subjectAnalysis.length - 1];
    if (challengingSubject && challengingSubject.avgGrade < 75) {
      insights.push(`${challengingSubject.name} needs additional focus with ${challengingSubject.avgGrade}% average`);
    }
    
    return insights;
  }

  generateSessionLengthRecommendations(rangeAnalysis, optimalRange) {
    const recommendations = [];
    
    if (optimalRange) {
      recommendations.push(`Your optimal session length is ${optimalRange.duration} based on performance data`);
    } else {
      recommendations.push('Try varying your session lengths to find your optimal study duration');
    }
    
    return recommendations;
  }

  generateEnvironmentRecommendations(environmentAnalysis) {
    const recommendations = [];
    
    if (environmentAnalysis.length > 0) {
      const best = environmentAnalysis[0];
      recommendations.push(`Your best performance environment is: ${best.environment}`);
      
      if (environmentAnalysis.length > 1) {
        const worst = environmentAnalysis[environmentAnalysis.length - 1];
        recommendations.push(`Consider avoiding: ${worst.environment} for important study sessions`);
      }
    }
    
    return recommendations;
  }

  calculateFocusEfficiency(focusData) {
    if (focusData.length < 3) return 0;
    
    // Calculate correlation between focus level and performance
    const n = focusData.length;
    const sumFocus = focusData.reduce((sum, d) => sum + d.focusLevel, 0);
    const sumPerf = focusData.reduce((sum, d) => sum + d.performance, 0);
    const sumFocusPerf = focusData.reduce((sum, d) => sum + (d.focusLevel * d.performance), 0);
    const sumFocusSquared = focusData.reduce((sum, d) => sum + (d.focusLevel * d.focusLevel), 0);
    const sumPerfSquared = focusData.reduce((sum, d) => sum + (d.performance * d.performance), 0);
    
    const numerator = n * sumFocusPerf - sumFocus * sumPerf;
    const denominator = Math.sqrt((n * sumFocusSquared - sumFocus * sumFocus) * (n * sumPerfSquared - sumPerf * sumPerf));
    
    return denominator !== 0 ? numerator / denominator : 0;
  }

  identifyFocusPatterns(focusData) {
    const patterns = [];
    
    // Check time-of-day focus patterns
    const morningFocus = focusData.filter(d => d.timeOfDay >= 6 && d.timeOfDay < 12);
    const afternoonFocus = focusData.filter(d => d.timeOfDay >= 12 && d.timeOfDay < 18);
    const eveningFocus = focusData.filter(d => d.timeOfDay >= 18 && d.timeOfDay < 24);
    
    const avgMorning = morningFocus.length > 0 ? morningFocus.reduce((sum, d) => sum + d.focusLevel, 0) / morningFocus.length : 0;
    const avgAfternoon = afternoonFocus.length > 0 ? afternoonFocus.reduce((sum, d) => sum + d.focusLevel, 0) / afternoonFocus.length : 0;
    const avgEvening = eveningFocus.length > 0 ? eveningFocus.reduce((sum, d) => sum + d.focusLevel, 0) / eveningFocus.length : 0;
    
    const bestTime = Math.max(avgMorning, avgAfternoon, avgEvening);
    if (bestTime === avgMorning && morningFocus.length >= 3) patterns.push('morning_focused');
    else if (bestTime === avgAfternoon && afternoonFocus.length >= 3) patterns.push('afternoon_focused');
    else if (bestTime === avgEvening && eveningFocus.length >= 3) patterns.push('evening_focused');
    
    return patterns;
  }

  generateFocusRecommendations(averageFocus, patterns, efficiency) {
    const recommendations = [];
    
    if (averageFocus < 6) {
      recommendations.push('Focus on improving concentration with meditation or mindfulness exercises');
    } else if (averageFocus >= 8) {
      recommendations.push('Excellent focus levels! Maintain current practices');
    }
    
    if (patterns.includes('morning_focused')) {
      recommendations.push('Schedule your most challenging tasks in the morning');
    } else if (patterns.includes('evening_focused')) {
      recommendations.push('Consider evening study sessions for optimal focus');
    }
    
    return recommendations;
  }

  analyzeBreakEffectiveness(sessionAnalysis) {
    const withBreaks = sessionAnalysis.filter(s => s.breakCount > 0);
    const withoutBreaks = sessionAnalysis.filter(s => s.breakCount === 0);
    
    if (withBreaks.length === 0 || withoutBreaks.length === 0) {
      return { effectiveness: 'insufficient_data' };
    }
    
    const avgPerfWithBreaks = withBreaks.reduce((sum, s) => sum + s.performance, 0) / withBreaks.length;
    const avgPerfWithoutBreaks = withoutBreaks.reduce((sum, s) => sum + s.performance, 0) / withoutBreaks.length;
    
    return {
      effectiveness: avgPerfWithBreaks > avgPerfWithoutBreaks ? 'beneficial' : 'neutral',
      improvement: Math.round((avgPerfWithBreaks - avgPerfWithoutBreaks) * 100) / 100
    };
  }

  generateBreakRecommendations(avgBreaks, avgDuration, effectiveness) {
    const recommendations = [];
    
    if (effectiveness.effectiveness === 'beneficial') {
      recommendations.push('Regular breaks improve your performance - continue this practice');
    }
    
    if (avgDuration < 5) {
      recommendations.push('Consider slightly longer breaks (5-10 minutes) for better recovery');
    } else if (avgDuration > 20) {
      recommendations.push('Shorter breaks (5-15 minutes) may help maintain momentum');
    }
    
    return recommendations;
  }

  categorizeFocusStyle(averageFocus, patterns) {
    if (averageFocus >= 8) return 'high_focus';
    if (averageFocus >= 6) return 'moderate_focus';
    return 'variable_focus';
  }

  generateStyleRecommendations(profile) {
    const recommendations = [];
    
    // Add recommendations based on profile
    if (profile.chronotype === 'early_bird') {
      recommendations.push('Schedule important study sessions in the morning');
    } else if (profile.chronotype === 'night_owl') {
      recommendations.push('Plan intensive study sessions for evening hours');
    }
    
    if (profile.optimalSessionLength === 'short') {
      recommendations.push('Use shorter, frequent study sessions for better retention');
    } else if (profile.optimalSessionLength === 'long') {
      recommendations.push('Utilize longer study blocks for deep work');
    }
    
    return recommendations;
  }

  calculateProfileConfidence(patterns) {
    let confidence = 0;
    
    // More data points = higher confidence
    const dataPoints = patterns.timePreferences?.peakHours?.length || 0;
    confidence += Math.min(0.3, dataPoints * 0.1);
    
    // Clear patterns = higher confidence
    if (patterns.timePreferences?.chronotype !== 'undefined') confidence += 0.2;
    if (patterns.sessionLengthPreferences?.optimalRange) confidence += 0.2;
    if (patterns.environmentPreferences?.optimalEnvironment) confidence += 0.15;
    if (patterns.focusPatterns?.patterns?.length > 0) confidence += 0.15;
    
    return Math.min(1, confidence);
  }

  calculateAnalysisConfidence(studySessions, assignments) {
    const totalDataPoints = studySessions.length + assignments.length;
    if (totalDataPoints < 10) return 0.4;
    if (totalDataPoints < 25) return 0.6;
    if (totalDataPoints < 50) return 0.8;
    return 0.9;
  }

  getFallbackLearningRecommendations() {
    return {
      learningStyleAssessment: 'Continue tracking your learning patterns for personalized insights',
      studyStrategies: [
        'Maintain consistent study schedule',
        'Take regular breaks during long sessions',
        'Focus on active learning techniques',
        'Review material regularly'
      ],
      scheduleOptimization: [
        'Identify your peak energy hours',
        'Schedule difficult subjects during high-energy times',
        'Plan review sessions before exams'
      ],
      focusEnhancement: [
        'Eliminate distractions during study time',
        'Use pomodoro technique',
        'Practice mindfulness exercises'
      ],
      challengeStrategies: [
        'Seek additional help for difficult subjects',
        'Break complex topics into smaller parts',
        'Use multiple learning resources'
      ],
      confidence: 0.7,
      generatedAt: new Date(),
      model: 'fallback'
    };
  }
}

module.exports = new LearningPatternService();
