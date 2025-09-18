import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CalendarIcon,
  AcademicCapIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { useTheme } from '../../contexts/ThemeContext_new';

const ProgressVisualization = ({ userId, timeRange = '7d' }) => {
  const [progressData, setProgressData] = useState(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState(timeRange);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState('performance');

  useEffect(() => {
    fetchProgressData();
  }, [userId, selectedTimeRange]);

  const fetchProgressData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/performance/progress-visualization?userId=${userId}&timeRange=${selectedTimeRange}`);
      const data = await response.json();
      
      if (data.success) {
        setProgressData(data.data);
      } else {
        setProgressData(getMockData());
      }
    } catch (error) {
      console.error('Error fetching progress data:', error);
      setProgressData(getMockData());
    } finally {
      setLoading(false);
    }
  };

  const getMockData = () => ({
    performanceOverTime: [
      { date: '2024-01-01', score: 75, studyHours: 2.5, efficiency: 68 },
      { date: '2024-01-02', score: 78, studyHours: 3.0, efficiency: 72 },
      { date: '2024-01-03', score: 82, studyHours: 2.8, efficiency: 76 },
      { date: '2024-01-04', score: 79, studyHours: 3.2, efficiency: 74 },
      { date: '2024-01-05', score: 85, studyHours: 3.5, efficiency: 81 },
      { date: '2024-01-06', score: 88, studyHours: 3.8, efficiency: 85 },
      { date: '2024-01-07', score: 86, studyHours: 3.6, efficiency: 83 }
    ],
    subjectBreakdown: [
      { subject: 'Mathematics', score: 88, hours: 12.5, trend: 'up' },
      { subject: 'Science', score: 85, hours: 10.8, trend: 'up' },
      { subject: 'History', score: 82, hours: 8.2, trend: 'stable' },
      { subject: 'Literature', score: 79, hours: 6.5, trend: 'down' },
      { subject: 'Programming', score: 91, hours: 15.2, trend: 'up' }
    ],
    weeklyComparison: {
      currentWeek: { hours: 25.2, sessions: 12, avgScore: 85 },
      previousWeek: { hours: 22.8, sessions: 10, avgScore: 81 },
      improvement: { hours: 10.5, sessions: 20, avgScore: 4.9 }
    },
    studyPatterns: {
      bestHours: [
        { hour: 9, efficiency: 92 },
        { hour: 14, efficiency: 88 },
        { hour: 20, efficiency: 85 }
      ],
      bestDays: [
        { day: 'Tuesday', efficiency: 89 },
        { day: 'Thursday', efficiency: 87 },
        { day: 'Saturday', efficiency: 86 }
      ]
    }
  });

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getMetricValue = (item, metric) => {
    switch (metric) {
      case 'performance': return item.score;
      case 'hours': return item.studyHours;
      case 'efficiency': return item.efficiency;
      default: return item.score;
    }
  };

  const getMetricLabel = (metric) => {
    switch (metric) {
      case 'performance': return 'Performance Score';
      case 'hours': return 'Study Hours';
      case 'efficiency': return 'Efficiency %';
      default: return 'Performance Score';
    }
  };

  const getMetricColor = (metric) => {
    switch (metric) {
      case 'performance': return 'blue';
      case 'hours': return 'green';
      case 'efficiency': return 'purple';
      default: return 'blue';
    }
  };

  const renderLineChart = () => {
    if (!progressData?.performanceOverTime) return null;

    const data = progressData.performanceOverTime;
    const maxValue = Math.max(...data.map(item => getMetricValue(item, selectedMetric)));
    const minValue = Math.min(...data.map(item => getMetricValue(item, selectedMetric)));
    const range = maxValue - minValue;
    const chartHeight = 200;
    const chartWidth = 400;
    const color = getMetricColor(selectedMetric);

    const points = data.map((item, index) => {
      const x = (index / (data.length - 1)) * chartWidth;
      const normalizedValue = range > 0 ? (getMetricValue(item, selectedMetric) - minValue) / range : 0.5;
      const y = chartHeight - (normalizedValue * chartHeight);
      return `${x},${y}`;
    }).join(' ');

    const getChartColors = (metric) => {
      switch (metric) {
        case 'performance':
          return { stroke: '#00ffff', fill: '#00ffff' }; // neon-cyan
        case 'hours':
          return { stroke: '#10b981', fill: '#10b981' }; // neon-green
        case 'efficiency':
          return { stroke: '#8b5cf6', fill: '#8b5cf6' }; // neon-purple
        default:
          return { stroke: '#00ffff', fill: '#00ffff' };
      }
    };

    const chartColors = getChartColors(selectedMetric);

    return (
      <div className="relative">
        <svg width={chartWidth} height={chartHeight} className="overflow-visible">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => (
            <line
              key={index}
              x1="0"
              y1={chartHeight * ratio}
              x2={chartWidth}
              y2={chartHeight * ratio}
              stroke="#374151"
              strokeWidth="1"
              opacity="0.3"
            />
          ))}
          
          {/* Line */}
          <polyline
            points={points}
            fill="none"
            stroke={chartColors.stroke}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="drop-shadow-lg"
            style={{ filter: `drop-shadow(0 0 8px ${chartColors.stroke}40)` }}
          />
          
          {/* Data points */}
          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * chartWidth;
            const normalizedValue = range > 0 ? (getMetricValue(item, selectedMetric) - minValue) / range : 0.5;
            const y = chartHeight - (normalizedValue * chartHeight);
            
            return (
              <motion.circle
                key={index}
                cx={x}
                cy={y}
                r="4"
                fill={chartColors.fill}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className="drop-shadow-lg"
                style={{ filter: `drop-shadow(0 0 6px ${chartColors.fill}60)` }}
              />
            );
          })}
        </svg>
        
        {/* X-axis labels */}
        <div className="flex justify-between mt-2 text-xs text-dark-secondary">
          {data.map((item, index) => (
            <span key={index}>{formatDate(item.date)}</span>
          ))}
        </div>
      </div>
    );
  };

  const renderBarChart = () => {
    if (!progressData?.subjectBreakdown) return null;

    const subjects = progressData.subjectBreakdown;
    const maxScore = Math.max(...subjects.map(s => s.score));

    const getSubjectColor = (index) => {
      const colors = [
        'from-neon-cyan to-cyan-400',
        'from-neon-green to-emerald-400', 
        'from-neon-purple to-purple-400',
        'from-neon-pink to-pink-400',
        'from-neon-blue to-blue-400'
      ];
      return colors[index % colors.length];
    };

    return (
      <div className="space-y-3">
        {subjects.map((subject, index) => (
          <motion.div
            key={subject.subject}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="relative"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-dark-primary">{subject.subject}</span>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-dark-secondary">{subject.score}%</span>
                {subject.trend === 'up' ? (
                  <ArrowTrendingUpIcon className="h-4 w-4 text-neon-green" />
                ) : subject.trend === 'down' ? (
                  <ArrowTrendingDownIcon className="h-4 w-4 text-neon-pink" />
                ) : (
                  <div className="h-4 w-4 bg-dark-surface rounded-full"></div>
                )}
              </div>
            </div>
            
            <div className="relative h-6 bg-dark-surface rounded-full overflow-hidden border border-dark-secondary">
              <motion.div
                className={`h-full bg-gradient-to-r ${getSubjectColor(index)} rounded-full`}
                initial={{ width: 0 }}
                animate={{ width: `${(subject.score / maxScore) * 100}%` }}
                transition={{ duration: 1, delay: index * 0.1 }}
                style={{ 
                  boxShadow: `0 0 12px ${index === 0 ? '#00ffff' : index === 1 ? '#10b981' : index === 2 ? '#8b5cf6' : index === 3 ? '#ec4899' : '#3b82f6'}40`
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-medium text-white mix-blend-difference">
                  {subject.hours}h
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="glass-dark-strong rounded-2xl border border-dark p-6 animate-pulse">
        <div className="h-6 bg-dark-surface rounded w-1/3 mb-4"></div>
        <div className="h-40 bg-dark-surface rounded mb-4"></div>
        <div className="space-y-3">
          <div className="h-4 bg-dark-surface rounded"></div>
          <div className="h-4 bg-dark-surface rounded"></div>
          <div className="h-4 bg-dark-surface rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-dark-strong rounded-2xl border border-dark neon-glow-purple"
    >
      {/* Header */}
      <div className="p-6 border-b border-dark-secondary">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-neon-cyan to-neon-blue p-2 rounded-xl">
              <ChartBarIcon className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-dark-primary text-glow-cyan">Progress Visualization</h2>
          </div>
          
          {/* Time range selector */}
          <select
            value={selectedTimeRange}
            onChange={(e) => setSelectedTimeRange(e.target.value)}
            className="text-sm glass-dark border border-dark-secondary rounded-xl px-3 py-2 text-dark-primary focus:border-neon-cyan focus:ring-2 focus:ring-neon-cyan transition-all duration-200"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
        
        {/* Metric selector */}
        <div className="flex space-x-2">
          {['performance', 'hours', 'efficiency'].map((metric) => {
            const isSelected = selectedMetric === metric;
            
            const getMetricColors = (metric, isSelected) => {
              if (metric === 'performance') {
                return isSelected ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-white neon-glow-cyan' : 'text-neon-cyan border border-cyan-500/30 hover:bg-cyan-500/10';
              } else if (metric === 'hours') {
                return isSelected ? 'bg-gradient-to-r from-neon-green to-emerald-500 text-white neon-glow-green' : 'text-neon-green border border-green-500/30 hover:bg-green-500/10';
              } else {
                return isSelected ? 'bg-gradient-to-r from-neon-purple to-pink-500 text-white neon-glow-purple' : 'text-neon-purple border border-purple-500/30 hover:bg-purple-500/10';
              }
            };
            
            return (
              <button
                key={metric}
                onClick={() => setSelectedMetric(metric)}
                className={`px-3 py-1 text-sm rounded-xl transition-all duration-200 ${getMetricColors(metric, isSelected)}`}
              >
                {getMetricLabel(metric)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6">
        {/* Main Chart */}
        <div className="mb-8">
          <h3 className="text-sm font-medium text-dark-primary mb-4 text-glow">
            {getMetricLabel(selectedMetric)} Trend
          </h3>
          <div className="glass-dark rounded-xl p-4 border border-dark-secondary">
            {renderLineChart()}
          </div>
        </div>

        {/* Subject Breakdown */}
        <div className="mb-8">
          <h3 className="text-sm font-medium text-dark-primary mb-4 text-glow">Subject Performance</h3>
          <div className="glass-dark rounded-xl p-4 border border-dark-secondary">
            {renderBarChart()}
          </div>
        </div>

        {/* Weekly Comparison */}
        {progressData?.weeklyComparison && (
          <div className="mb-8">
            <h3 className="text-sm font-medium text-dark-primary mb-4 text-glow">Weekly Comparison</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-blue-500/20 to-cyan-500/20 neon-glow-subtle">
                <div className="flex items-center space-x-2 mb-2">
                  <ClockIcon className="h-5 w-5 text-neon-cyan" />
                  <span className="text-sm font-medium text-neon-cyan">Study Hours</span>
                </div>
                <div className="text-2xl font-bold text-neon-cyan text-glow">
                  {progressData.weeklyComparison.currentWeek.hours}h
                </div>
                <div className="text-xs text-dark-secondary">
                  {progressData.weeklyComparison.improvement.hours > 0 ? '+' : ''}
                  {progressData.weeklyComparison.improvement.hours.toFixed(1)}% vs last week
                </div>
              </div>

              <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-green-500/20 to-emerald-500/20 neon-glow-subtle">
                <div className="flex items-center space-x-2 mb-2">
                  <CalendarIcon className="h-5 w-5 text-neon-green" />
                  <span className="text-sm font-medium text-neon-green">Sessions</span>
                </div>
                <div className="text-2xl font-bold text-neon-green text-glow">
                  {progressData.weeklyComparison.currentWeek.sessions}
                </div>
                <div className="text-xs text-dark-secondary">
                  {progressData.weeklyComparison.improvement.sessions > 0 ? '+' : ''}
                  {progressData.weeklyComparison.improvement.sessions.toFixed(1)}% vs last week
                </div>
              </div>

              <div className="glass-dark rounded-xl p-4 border border-dark-secondary bg-gradient-to-r from-purple-500/20 to-pink-500/20 neon-glow-subtle">
                <div className="flex items-center space-x-2 mb-2">
                  <AcademicCapIcon className="h-5 w-5 text-neon-purple" />
                  <span className="text-sm font-medium text-neon-purple">Avg Score</span>
                </div>
                <div className="text-2xl font-bold text-neon-purple text-glow">
                  {progressData.weeklyComparison.currentWeek.avgScore}%
                </div>
                <div className="text-xs text-dark-secondary">
                  {progressData.weeklyComparison.improvement.avgScore > 0 ? '+' : ''}
                  {progressData.weeklyComparison.improvement.avgScore.toFixed(1)}% vs last week
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Study Patterns */}
        {progressData?.studyPatterns && (
          <div>
            <h3 className="text-sm font-medium text-dark-primary mb-4 text-glow">Optimal Study Times</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Best Hours */}
              <div>
                <h4 className="text-sm font-medium text-dark-primary mb-3 text-glow">Most Productive Hours</h4>
                <div className="space-y-2">
                  {progressData.studyPatterns.bestHours.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-2 glass-dark rounded-xl border border-dark-secondary">
                      <span className="text-sm text-dark-primary">
                        {item.hour}:00 - {item.hour + 1}:00
                      </span>
                      <span className="text-sm font-medium text-neon-cyan">
                        {item.efficiency}% efficiency
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Best Days */}
              <div>
                <h4 className="text-sm font-medium text-dark-primary mb-3 text-glow">Most Productive Days</h4>
                <div className="space-y-2">
                  {progressData.studyPatterns.bestDays.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-2 glass-dark rounded-xl border border-dark-secondary">
                      <span className="text-sm text-dark-primary">{item.day}</span>
                      <span className="text-sm font-medium text-neon-green">
                        {item.efficiency}% efficiency
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ProgressVisualization;
