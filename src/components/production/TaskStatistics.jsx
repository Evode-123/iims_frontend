import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, Award, Clock, CheckCircle, XCircle,
  Calendar, BarChart3, PieChart, Activity, Users, Target,
  AlertTriangle, Zap, Package, Box, Loader
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import taskApiService from '../../services/taskApiService';

const TaskStatistics = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('month'); // week, month, year
  const [selectedShift, setSelectedShift] = useState('ALL');
  
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    assignedTasks: 0,
    cancelledTasks: 0,
    overdueTasks: 0,
    
    avgPerformanceScore: 0,
    avgQualityScore: 0,
    avgCompletionTime: 0,
    
    productionTasks: 0,
    packingTasks: 0,
    
    morningShiftStats: { tasks: 0, avgPerformance: 0 },
    afternoonShiftStats: { tasks: 0, avgPerformance: 0 },
    
    recentTasks: []
  });

  useEffect(() => {
    fetchStatistics();
  }, [dateRange, selectedShift]);

  const fetchStatistics = async () => {
    setLoading(true);
    try {
      const { startDate, endDate } = getDateRange();
      
      // Fetch tasks in date range
      const tasksInRange = await taskApiService.getTasksByDateRange(token, startDate, endDate);
      
      // Fetch overdue tasks
      const overdueTasks = await taskApiService.getOverdueTasks(token);
      
      // Filter by shift if needed
      let filteredTasks = tasksInRange;
      if (selectedShift !== 'ALL') {
        filteredTasks = tasksInRange.filter(t => t.assignedShift === selectedShift);
      }
      
      // Calculate statistics
      const totalTasks = filteredTasks.length;
      const completedTasks = filteredTasks.filter(t => t.status === 'COMPLETED');
      const inProgressTasks = filteredTasks.filter(t => t.status === 'IN_PROGRESS');
      const assignedTasks = filteredTasks.filter(t => t.status === 'ASSIGNED');
      const cancelledTasks = filteredTasks.filter(t => t.status === 'CANCELLED');
      
      // Calculate averages from completed tasks
      const avgPerformanceScore = completedTasks.length > 0
        ? completedTasks.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / completedTasks.length
        : 0;
      
      const avgQualityScore = completedTasks.length > 0
        ? completedTasks.reduce((sum, t) => sum + (t.qualityScore || 100), 0) / completedTasks.length
        : 0;
      
      const avgCompletionTime = completedTasks.length > 0
        ? completedTasks.reduce((sum, t) => sum + (t.actualDays || 0), 0) / completedTasks.length
        : 0;
      
      // Task type breakdown
      const productionTasks = filteredTasks.filter(t => t.taskType === 'PRODUCTION').length;
      const packingTasks = filteredTasks.filter(t => t.taskType === 'PACKING').length;
      
      // Shift statistics
      const morningTasks = tasksInRange.filter(t => t.assignedShift === 'MORNING' && t.status === 'COMPLETED');
      const afternoonTasks = tasksInRange.filter(t => t.assignedShift === 'AFTERNOON' && t.status === 'COMPLETED');
      
      const morningShiftStats = {
        tasks: morningTasks.length,
        avgPerformance: morningTasks.length > 0
          ? morningTasks.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / morningTasks.length
          : 0
      };
      
      const afternoonShiftStats = {
        tasks: afternoonTasks.length,
        avgPerformance: afternoonTasks.length > 0
          ? afternoonTasks.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / afternoonTasks.length
          : 0
      };
      
      setStats({
        totalTasks,
        completedTasks: completedTasks.length,
        inProgressTasks: inProgressTasks.length,
        assignedTasks: assignedTasks.length,
        cancelledTasks: cancelledTasks.length,
        overdueTasks: overdueTasks.length,
        
        avgPerformanceScore: Math.round(avgPerformanceScore * 10) / 10,
        avgQualityScore: Math.round(avgQualityScore * 10) / 10,
        avgCompletionTime: Math.round(avgCompletionTime * 10) / 10,
        
        productionTasks,
        packingTasks,
        
        morningShiftStats,
        afternoonShiftStats,
        
        recentTasks: completedTasks.slice(-5).reverse()
      });
      
    } catch (err) {
      console.error('Failed to fetch statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = () => {
    const endDate = new Date().toISOString().split('T')[0];
    let startDate;
    
    switch (dateRange) {
      case 'week':
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        startDate = weekAgo.toISOString().split('T')[0];
        break;
      case 'month':
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        startDate = monthAgo.toISOString().split('T')[0];
        break;
      case 'year':
        const yearAgo = new Date();
        yearAgo.setFullYear(yearAgo.getFullYear() - 1);
        startDate = yearAgo.toISOString().split('T')[0];
        break;
      default:
        startDate = endDate;
    }
    
    return { startDate, endDate };
  };

  const getCompletionRate = () => {
    if (stats.totalTasks === 0) return 0;
    return Math.round((stats.completedTasks / stats.totalTasks) * 100);
  };

  const getPerformanceGrade = (score) => {
    if (score >= 90) return { grade: 'A+', color: 'text-green-600', bg: 'bg-green-50' };
    if (score >= 80) return { grade: 'A', color: 'text-green-600', bg: 'bg-green-50' };
    if (score >= 70) return { grade: 'B', color: 'text-blue-600', bg: 'bg-blue-50' };
    if (score >= 60) return { grade: 'C', color: 'text-yellow-600', bg: 'bg-yellow-50' };
    return { grade: 'D', color: 'text-red-600', bg: 'bg-red-50' };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-12 h-12 text-green-600 animate-spin" />
      </div>
    );
  }

  const completionRate = getCompletionRate();
  const performanceGrade = getPerformanceGrade(stats.avgPerformanceScore);

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Task Performance Analytics</h2>
          <p className="text-gray-600 mt-1">Track productivity and performance metrics</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          {/* Date Range Selector */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
          >
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="year">Last Year</option>
          </select>
          
          {/* Shift Filter */}
          <select
            value={selectedShift}
            onChange={(e) => setSelectedShift(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
          >
            <option value="ALL">All Shifts</option>
            <option value="MORNING">Morning Shift</option>
            <option value="AFTERNOON">Afternoon Shift</option>
          </select>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tasks */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-600 rounded-lg">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-blue-900">{stats.totalTasks}</span>
          </div>
          <p className="text-sm font-medium text-blue-800">Total Tasks</p>
          <p className="text-xs text-blue-600 mt-1">All tasks in period</p>
        </div>

        {/* Completion Rate */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-green-600 rounded-lg">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-green-900">{completionRate}%</span>
          </div>
          <p className="text-sm font-medium text-green-800">Completion Rate</p>
          <p className="text-xs text-green-600 mt-1">{stats.completedTasks} of {stats.totalTasks} completed</p>
        </div>

        {/* Average Performance */}
        <div className={`bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200`}>
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-purple-600 rounded-lg">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div className="text-right">
              <span className="text-3xl font-bold text-purple-900">{stats.avgPerformanceScore}</span>
              <span className={`ml-2 px-2 py-1 rounded-lg text-xs font-bold ${performanceGrade.bg} ${performanceGrade.color}`}>
                {performanceGrade.grade}
              </span>
            </div>
          </div>
          <p className="text-sm font-medium text-purple-800">Avg Performance</p>
          <p className="text-xs text-purple-600 mt-1">Out of 100 points</p>
        </div>

        {/* Average Quality */}
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6 border border-yellow-200">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-yellow-600 rounded-lg">
              <Target className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-yellow-900">{stats.avgQualityScore}</span>
          </div>
          <p className="text-sm font-medium text-yellow-800">Avg Quality Score</p>
          <p className="text-xs text-yellow-600 mt-1">Quality assessment</p>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* In Progress */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Activity className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.inProgressTasks}</p>
                <p className="text-xs text-gray-600">In Progress</p>
              </div>
            </div>
          </div>
        </div>

        {/* Assigned */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.assignedTasks}</p>
                <p className="text-xs text-gray-600">Assigned</p>
              </div>
            </div>
          </div>
        </div>

        {/* Overdue */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.overdueTasks}</p>
                <p className="text-xs text-gray-600">Overdue</p>
              </div>
            </div>
          </div>
        </div>

        {/* Avg Completion Time */}
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Zap className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.avgCompletionTime}</p>
                <p className="text-xs text-gray-600">Avg Days</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Task Type Breakdown & Shift Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Type Distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-green-600" />
            Task Type Distribution
          </h3>
          
          <div className="space-y-4">
            {/* Production Tasks */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Production</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{stats.productionTasks}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all"
                  style={{ 
                    width: stats.totalTasks > 0 
                      ? `${(stats.productionTasks / stats.totalTasks) * 100}%` 
                      : '0%' 
                  }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.totalTasks > 0 
                  ? `${Math.round((stats.productionTasks / stats.totalTasks) * 100)}%` 
                  : '0%'} of total
              </p>
            </div>

            {/* Packing Tasks */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Box className="w-4 h-4 text-green-600" />
                  <span className="text-sm font-medium text-gray-700">Packing</span>
                </div>
                <span className="text-sm font-bold text-gray-900">{stats.packingTasks}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all"
                  style={{ 
                    width: stats.totalTasks > 0 
                      ? `${(stats.packingTasks / stats.totalTasks) * 100}%` 
                      : '0%' 
                  }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.totalTasks > 0 
                  ? `${Math.round((stats.packingTasks / stats.totalTasks) * 100)}%` 
                  : '0%'} of total
              </p>
            </div>
          </div>
        </div>

        {/* Shift Performance Comparison */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-green-600" />
            Shift Performance
          </h3>
          
          <div className="space-y-6">
            {/* Morning Shift */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Morning Shift</span>
                <span className="text-sm font-bold text-gray-900">
                  {stats.morningShiftStats.avgPerformance.toFixed(1)}/100
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-yellow-400 to-orange-500 h-3 rounded-full transition-all"
                  style={{ width: `${stats.morningShiftStats.avgPerformance}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.morningShiftStats.tasks} completed tasks
              </p>
            </div>

            {/* Afternoon Shift */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Afternoon Shift</span>
                <span className="text-sm font-bold text-gray-900">
                  {stats.afternoonShiftStats.avgPerformance.toFixed(1)}/100
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-purple-400 to-pink-500 h-3 rounded-full transition-all"
                  style={{ width: `${stats.afternoonShiftStats.avgPerformance}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {stats.afternoonShiftStats.tasks} completed tasks
              </p>
            </div>

            {/* Comparison */}
            {stats.morningShiftStats.tasks > 0 && stats.afternoonShiftStats.tasks > 0 && (
              <div className="pt-4 border-t border-gray-200">
                {stats.morningShiftStats.avgPerformance > stats.afternoonShiftStats.avgPerformance ? (
                  <div className="flex items-center gap-2 text-sm text-green-600">
                    <TrendingUp className="w-4 h-4" />
                    <span className="font-medium">
                      Morning shift leading by {(stats.morningShiftStats.avgPerformance - stats.afternoonShiftStats.avgPerformance).toFixed(1)} points
                    </span>
                  </div>
                ) : stats.afternoonShiftStats.avgPerformance > stats.morningShiftStats.avgPerformance ? (
                  <div className="flex items-center gap-2 text-sm text-green-600">
                    <TrendingUp className="w-4 h-4" />
                    <span className="font-medium">
                      Afternoon shift leading by {(stats.afternoonShiftStats.avgPerformance - stats.morningShiftStats.avgPerformance).toFixed(1)} points
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-blue-600">
                    <Activity className="w-4 h-4" />
                    <span className="font-medium">Both shifts performing equally</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Completed Tasks */}
      {stats.recentTasks.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Recent Completed Tasks
          </h3>
          
          <div className="space-y-3">
            {stats.recentTasks.map((task) => (
              <div 
                key={task.id} 
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {task.taskType === 'PRODUCTION' ? (
                    <Package className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  ) : (
                    <Box className="w-5 h-5 text-green-600 flex-shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 truncate">{task.taskNumber}</p>
                    <p className="text-xs text-gray-600 truncate">{task.taskDescription}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 flex-shrink-0 ml-4">
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{task.performanceScore}/100</p>
                    <p className="text-xs text-gray-500">Performance</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{task.actualDays}d</p>
                    <p className="text-xs text-gray-500">Duration</p>
                  </div>
                  {task.performanceScore >= 90 ? (
                    <Award className="w-6 h-6 text-yellow-500" />
                  ) : task.performanceScore >= 70 ? (
                    <TrendingUp className="w-6 h-6 text-green-500" />
                  ) : (
                    <TrendingDown className="w-6 h-6 text-orange-500" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {stats.totalTasks === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No tasks found in this period</p>
          <p className="text-gray-400 text-sm mt-2">Try selecting a different date range or shift</p>
        </div>
      )}
    </div>
  );
};

export default TaskStatistics;