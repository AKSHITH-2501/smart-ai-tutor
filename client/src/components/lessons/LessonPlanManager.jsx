import { useState, useEffect } from 'react';
import { questionsAPI } from '../../services/api';
import toast from 'react-hot-toast';

const LessonPlanManager = () => {
  const [lessonPlans, setLessonPlans] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load lesson plans from database
  const loadLessonPlansFromDB = async (forceRefresh = false) => {
    setLoading(true);
    try {
      // Clear any cached data if forcing refresh
      if (forceRefresh) {
        console.log('🔄 Force refreshing lesson plans...');
      }
      
      // First try to load from API
      const response = await questionsAPI.getLessonPlans();
      if (response.success) {
        // Backend returns { success: true, data: { lessonPlans: [...], pagination: {...} } }
        const lessonPlansData = response.data.lessonPlans || response.data || [];
        setLessonPlans(Array.isArray(lessonPlansData) ? lessonPlansData : []);
        console.log(`✅ Loaded ${lessonPlansData.length} lesson plans from database`);
        
        // Debug: Log the actual lesson content
        if (lessonPlansData.length > 0) {
          const firstPlan = lessonPlansData[0];
          console.log('🔍 Frontend received lesson plan:');
          console.log('- Main Topic:', firstPlan.mainTopic);
          console.log('- Has lessons:', !!firstPlan.lessons);
          if (firstPlan.lessons && firstPlan.lessons.length > 0) {
            console.log('- First lesson title:', firstPlan.lessons[0].title);
            console.log('- First lesson content preview:', firstPlan.lessons[0].content?.substring(0, 100));
          }
        }
      } else {
        console.warn('API response unsuccessful, falling back to localStorage');
        loadFromLocalStorage();
      }
    } catch (error) {
      console.error('Error loading lesson plans from database:', error);
      // Fallback to localStorage
      console.warn('Falling back to localStorage due to API error');
      loadFromLocalStorage();
    } finally {
      setLoading(false);
    }
  };

  // Load lesson plans from localStorage as fallback
  const loadFromLocalStorage = () => {
    try {
      const stored = localStorage.getItem('lessonPlans');
      if (stored) {
        const plans = JSON.parse(stored);
        setLessonPlans(plans);
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      setLessonPlans([]);
    }
  };

  // Save lesson plan
  const saveLessonPlan = async (planData) => {
    const lessonPlan = {
      id: Date.now().toString(),
      _id: Date.now().toString(),
      mainTopic: planData.topic,
      name: planData.topic,
      difficulty: planData.difficulty,
      lessons: planData.lessons,
      totalLessons: planData.lessons?.length || 0,
      createdAt: new Date().toISOString(),
      metadata: {
        generatedAt: new Date().toISOString(),
        estimatedStudyTime: calculateEstimatedTime(planData.lessons),
        lessonCount: planData.lessons?.length || 0
      }
    };

    try {
      // Try to save to database first
      const response = await questionsAPI.saveLessonPlan(lessonPlan);
      if (response.success) {
        // Update local state with the response data (which might include server-generated ID)
        const savedPlan = response.data || lessonPlan;
        setLessonPlans(prev => [savedPlan, ...prev]);
        
        // Also save to localStorage as backup
        saveToLocalStorage([savedPlan, ...lessonPlans]);
        
        toast.success('Lesson plan saved to database!');
        return savedPlan._id || savedPlan.id;
      } else {
        throw new Error(response.message || 'Failed to save to database');
      }
    } catch (error) {
      console.error('Error saving to database, using localStorage:', error);
      
      // Fallback to localStorage
      const updatedPlans = [lessonPlan, ...lessonPlans];
      setLessonPlans(updatedPlans);
      saveToLocalStorage(updatedPlans);
      
      toast.success('Lesson plan saved locally!');
      return lessonPlan.id;
    }
  };

  // Delete lesson plan
  const deleteLessonPlan = async (planId) => {
    try {
      // Try to delete from database first
      const response = await questionsAPI.deleteLessonPlan(planId);
      if (response.success) {
        // Update local state
        const updatedPlans = lessonPlans.filter(plan => 
          (plan._id !== planId) && (plan.id !== planId)
        );
        setLessonPlans(updatedPlans);
        saveToLocalStorage(updatedPlans);
        
        toast.success('Lesson plan deleted from database!');
      } else {
        throw new Error(response.message || 'Failed to delete from database');
      }
    } catch (error) {
      console.error('Error deleting from database, using localStorage:', error);
      
      // Fallback to localStorage
      const updatedPlans = lessonPlans.filter(plan => 
        (plan._id !== planId) && (plan.id !== planId)
      );
      setLessonPlans(updatedPlans);
      saveToLocalStorage(updatedPlans);
      
      toast.success('Lesson plan deleted locally!');
    }
  };

  // Update lesson plan with quiz scores
  const updateLessonPlanScore = async (planId, quizType, score) => {
    try {
      const updatedPlans = lessonPlans.map(plan => {
        if (plan._id === planId || plan.id === planId) {
          const updatedPlan = {
            ...plan,
            scores: {
              ...plan.scores,
              [quizType]: score
            },
            lastAccessed: new Date().toISOString()
          };
          return updatedPlan;
        }
        return plan;
      });

      setLessonPlans(updatedPlans);
      saveToLocalStorage(updatedPlans);

      // Try to update in database
      const response = await questionsAPI.updateLessonPlan(planId, {
        scores: updatedPlans.find(p => p._id === planId || p.id === planId)?.scores,
        lastAccessed: new Date().toISOString()
      });

      if (!response.success) {
        console.warn('Failed to update lesson plan score in database');
      }
    } catch (error) {
      console.error('Error updating lesson plan score:', error);
    }
  };

  // Helper function to save to localStorage
  const saveToLocalStorage = (plans) => {
    try {
      localStorage.setItem('lessonPlans', JSON.stringify(plans));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  // Helper function to calculate estimated study time
  const calculateEstimatedTime = (lessons) => {
    if (!lessons || !Array.isArray(lessons)) return 'N/A';
    
    // Estimate 10-15 minutes per lesson
    const minutes = lessons.length * 12;
    if (minutes < 60) {
      return `${minutes} mins`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMins = minutes % 60;
      return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
    }
  };

  // Refresh function for manual reload
  const refreshLessonPlans = () => {
    console.log('🔄 Manually refreshing lesson plans...');
    loadLessonPlansFromDB(true);
  };

  // Load lesson plans on component mount
  useEffect(() => {
    loadLessonPlansFromDB();
  }, []);

  return {
    lessonPlans,
    loading,
    saveLessonPlan,
    deleteLessonPlan,
    updateLessonPlanScore,
    loadLessonPlansFromDB,
    loadFromLocalStorage,
    refreshLessonPlans
  };
};

export default LessonPlanManager;
