import React, { useState, useEffect } from 'react';
import { 
  Package, TrendingUp, Clock, FileText, BarChart3, Activity, 
  ArrowUpRight, Loader, RefreshCw, CheckCircle, AlertTriangle,
  PlayCircle, StopCircle, ShoppingCart, Target, Calendar, Award,
  ClipboardList, Zap, Users, TrendingDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import orderApiService from '../../services/orderApiService';
import taskApiService from '../../services/taskApiService';

const ProductionManagerDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [productionCapacity, setProductionCapacity] = useState(null);
  const [orders, setOrders] = useState({ paid: [], inProgress: [] });
  const [taskStats, setTaskStats] = useState({
    totalTasks: 0,
    assignedTasks: 0,
    inProgressTasks: 0,
    completedToday: 0,
    overdueTasks: 0,
    avgPerformance: 0,
    morningShiftPerf: 0,
    afternoonShiftPerf: 0
  });
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    
    setError('');
    
    try {
      // Fetch production statistics
      const inventoryStats = await inventoryApiService.getInventoryStatistics(token);
      setStats(inventoryStats);

      // Fetch production capacity
      const capacity = await inventoryApiService.getProductionCapacity(token);
      setProductionCapacity(capacity);

      // Fetch orders
      try {
        const paidOrders = await orderApiService.getOrdersByStatus(token, 'PAID');
        const inProgressOrders = await orderApiService.getInProgressOrders(token);
        setOrders({
          paid: paidOrders || [],
          inProgress: inProgressOrders || []
        });
      } catch (orderErr) {
        console.log('Error fetching orders:', orderErr);
        setOrders({ paid: [], inProgress: [] });
      }

      // Fetch task statistics
      try {
        const today = new Date().toISOString().split('T')[0];
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        const monthAgoStr = monthAgo.toISOString().split('T')[0];

        // Get all tasks from last month for statistics
        const allTasks = await taskApiService.getTasksByDateRange(token, monthAgoStr, today);
        
        // Get today's tasks for both shifts
        const morningTasks = await taskApiService.getTodaysActiveTasksForShift(token, 'MORNING');
        const afternoonTasks = await taskApiService.getTodaysActiveTasksForShift(token, 'AFTERNOON');
        
        // Get overdue tasks
        const overdue = await taskApiService.getOverdueTasks(token);

        // Calculate statistics
        const todayTasks = allTasks.filter(t => t.taskDate === today);
        const completedTasks = allTasks.filter(t => t.status === 'COMPLETED');
        const completedToday = todayTasks.filter(t => t.status === 'COMPLETED');
        
        const avgPerformance = completedTasks.length > 0
          ? completedTasks.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / completedTasks.length
          : 0;

        const morningCompleted = allTasks.filter(t => t.assignedShift === 'MORNING' && t.status === 'COMPLETED');
        const afternoonCompleted = allTasks.filter(t => t.assignedShift === 'AFTERNOON' && t.status === 'COMPLETED');

        const morningShiftPerf = morningCompleted.length > 0
          ? morningCompleted.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / morningCompleted.length
          : 0;

        const afternoonShiftPerf = afternoonCompleted.length > 0
          ? afternoonCompleted.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / afternoonCompleted.length
          : 0;

        setTaskStats({
          totalTasks: [...morningTasks, ...afternoonTasks].length,
          assignedTasks: [...morningTasks, ...afternoonTasks].filter(t => t.status === 'ASSIGNED').length,
          inProgressTasks: [...morningTasks, ...afternoonTasks].filter(t => t.status === 'IN_PROGRESS').length,
          completedToday: completedToday.length,
          overdueTasks: overdue.length,
          avgPerformance: Math.round(avgPerformance * 10) / 10,
          morningShiftPerf: Math.round(morningShiftPerf * 10) / 10,
          afternoonShiftPerf: Math.round(afternoonShiftPerf * 10) / 10
        });
      } catch (taskErr) {
        console.log('Error fetching task statistics:', taskErr);
      }

    } catch (err) {
      setError('Failed to load dashboard data: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchDashboardData(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Loader className="w-16 h-16 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600 text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-red-600 mx-auto mb-3" />
          <p className="text-lg font-semibold mb-2">Error Loading Dashboard</p>
          <p>{error}</p>
          <button 
            onClick={() => fetchDashboardData()}
            className="mt-4 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const pendingProductionCount = orders.paid?.length || 0;
  const activeProductionCount = orders.inProgress?.length || 0;
  const totalPendingSheets = orders.paid?.reduce((sum, order) => sum + (order.quantity || 0), 0) || 0;

  const getPerformanceGrade = (score) => {
    if (score >= 90) return { grade: 'A+', color: 'text-green-600', bg: 'bg-green-100' };
    if (score >= 80) return { grade: 'A', color: 'text-green-600', bg: 'bg-green-100' };
    if (score >= 70) return { grade: 'B', color: 'text-blue-600', bg: 'bg-blue-100' };
    if (score >= 60) return { grade: 'C', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    return { grade: 'D', color: 'text-red-600', bg: 'bg-red-100' };
  };

  const performanceGrade = getPerformanceGrade(taskStats.avgPerformance);

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user?.firstName || 'Production Manager'}! 👋
          </h1>
          <p className="text-gray-600 mt-1">Here's your production overview today</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Alert Banner - Pending Orders */}
      {pendingProductionCount > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">
                Orders Ready for Production!
              </h3>
              <p className="text-orange-50 mb-4 text-lg">
                You have <strong className="text-white">{pendingProductionCount}</strong> paid order{pendingProductionCount !== 1 ? 's' : ''} ready for production 
                ({totalPendingSheets} sheets total). Start production to fulfill customer orders.
              </p>
              <button
                onClick={() => setActivePage && setActivePage('production-orders')}
                className="px-6 py-3 bg-white text-orange-600 rounded-lg hover:bg-orange-50 transition-colors font-semibold flex items-center gap-2"
              >
                View Orders & Start Production
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alert Banner - Overdue Tasks */}
      {taskStats.overdueTasks > 0 && (
        <div className="bg-gradient-to-r from-red-600 to-red-700 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">
                {taskStats.overdueTasks} Overdue Task{taskStats.overdueTasks !== 1 ? 's' : ''}!
              </h3>
              <p className="text-red-50 mb-4 text-lg">
                Some tasks have exceeded their expected completion dates. Please review and prioritize these tasks.
              </p>
              <button
                onClick={() => setActivePage && setActivePage('production-orders')}
                className="px-6 py-3 bg-white text-red-600 rounded-lg hover:bg-red-50 transition-colors font-semibold flex items-center gap-2"
              >
                View Overdue Tasks
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics Grid - 5 columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* Production Capacity */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('production')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Package className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-blue-200" />
          </div>
          <p className="text-blue-100 text-sm font-medium mb-1">Available Material</p>
          <h3 className="text-4xl font-bold mb-2">
            {productionCapacity?.availableMaterialLength ? 
              parseFloat(productionCapacity.availableMaterialLength).toFixed(0) : '0'}m
          </h3>
          <div className="flex items-center gap-2 text-sm text-blue-100">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            {productionCapacity?.numberOfAvailableCoils || 0} coils ready
          </div>
        </div>

        {/* Max Production Capacity */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('production')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Target className="w-8 h-8" />
            </div>
            <BarChart3 className="w-6 h-6 text-purple-200" />
          </div>
          <p className="text-purple-100 text-sm font-medium mb-1">Max Production Capacity</p>
          <h3 className="text-4xl font-bold mb-2">
            {productionCapacity?.maxSheetsPossible?.toLocaleString() || '0'}
          </h3>
          <p className="text-sm text-purple-100">
            sheets possible
          </p>
        </div>

        {/* Pending Production */}
        <div className={`bg-gradient-to-br ${pendingProductionCount > 0 ? 'from-orange-500 to-orange-600' : 'from-gray-400 to-gray-500'} rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer`}
             onClick={() => setActivePage && setActivePage('production-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Clock className="w-8 h-8" />
            </div>
            {pendingProductionCount > 0 ? (
              <AlertTriangle className="w-6 h-6 text-orange-200 animate-pulse" />
            ) : (
              <CheckCircle className="w-6 h-6 text-gray-200" />
            )}
          </div>
          <p className="text-white text-opacity-90 text-sm font-medium mb-1">Pending Production</p>
          <h3 className="text-4xl font-bold mb-2">{pendingProductionCount}</h3>
          <p className="text-sm text-white text-opacity-80">
            {pendingProductionCount > 0 ? `${totalPendingSheets} sheets to produce` : 'No pending orders'}
          </p>
        </div>

        {/* Active Production */}
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('production-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <PlayCircle className="w-8 h-8" />
            </div>
            <Activity className="w-6 h-6 text-emerald-200" />
          </div>
          <p className="text-emerald-100 text-sm font-medium mb-1">In Production</p>
          <h3 className="text-4xl font-bold mb-2">{activeProductionCount}</h3>
          <p className="text-sm text-emerald-100">
            {activeProductionCount > 0 ? 'Active orders' : 'No active production'}
          </p>
        </div>

        {/* Task Performance */}
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('production-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Award className="w-8 h-8" />
            </div>
            <span className={`px-2 py-1 rounded-lg text-xs font-bold ${performanceGrade.bg} ${performanceGrade.color}`}>
              {performanceGrade.grade}
            </span>
          </div>
          <p className="text-indigo-100 text-sm font-medium mb-1">Avg Task Performance</p>
          <h3 className="text-4xl font-bold mb-2">{taskStats.avgPerformance}</h3>
          <p className="text-sm text-indigo-100">
            Out of 100 points
          </p>
        </div>
      </div>

      {/* Task Management Overview - NEW SECTION */}
      <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <ClipboardList className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Task Management Overview</h3>
              <p className="text-cyan-100 text-sm">Daily task tracking and shift performance</p>
            </div>
          </div>
          <button
            onClick={() => setActivePage && setActivePage('production-orders')}
            className="px-6 py-3 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all flex items-center gap-2"
          >
            <span className="font-medium">View All Tasks</span>
            <ArrowUpRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Assigned Tasks */}
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-20">
            <div className="flex items-center justify-between mb-2">
              <Clock className="w-6 h-6 text-cyan-200" />
              <span className="text-3xl font-bold">{taskStats.assignedTasks}</span>
            </div>
            <p className="text-sm text-cyan-100">Assigned Tasks</p>
            <p className="text-xs text-cyan-200 mt-1">Ready to start</p>
          </div>

          {/* In Progress Tasks */}
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-20">
            <div className="flex items-center justify-between mb-2">
              <Zap className="w-6 h-6 text-yellow-300" />
              <span className="text-3xl font-bold">{taskStats.inProgressTasks}</span>
            </div>
            <p className="text-sm text-cyan-100">In Progress</p>
            <p className="text-xs text-cyan-200 mt-1">Currently working</p>
          </div>

          {/* Completed Today */}
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-xl p-4 border border-white border-opacity-20">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle className="w-6 h-6 text-green-300" />
              <span className="text-3xl font-bold">{taskStats.completedToday}</span>
            </div>
            <p className="text-sm text-cyan-100">Completed Today</p>
            <p className="text-xs text-cyan-200 mt-1">Finished tasks</p>
          </div>

          {/* Overdue Tasks */}
          <div className={`bg-white bg-opacity-10 backdrop-blur-sm rounded-xl p-4 border ${taskStats.overdueTasks > 0 ? 'border-red-400 border-2' : 'border-white border-opacity-20'}`}>
            <div className="flex items-center justify-between mb-2">
              <AlertTriangle className={`w-6 h-6 ${taskStats.overdueTasks > 0 ? 'text-red-300 animate-pulse' : 'text-gray-300'}`} />
              <span className={`text-3xl font-bold ${taskStats.overdueTasks > 0 ? 'text-red-200' : ''}`}>{taskStats.overdueTasks}</span>
            </div>
            <p className="text-sm text-cyan-100">Overdue Tasks</p>
            <p className="text-xs text-cyan-200 mt-1">Needs attention</p>
          </div>
        </div>
      </div>

      {/* Shift Performance Comparison - NEW SECTION */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-primary-600" />
            Shift Performance Comparison
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Morning Shift */}
          <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl p-6 border-2 border-yellow-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-800">Morning Shift</h4>
                  <p className="text-sm text-gray-600">6 AM - 2 PM</p>
                </div>
              </div>
              {taskStats.morningShiftPerf > taskStats.afternoonShiftPerf && taskStats.morningShiftPerf > 0 && (
                <Award className="w-8 h-8 text-yellow-500" />
              )}
            </div>
            <div className="mb-3">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Performance Score</span>
                <span className="font-bold text-gray-800">{taskStats.morningShiftPerf}/100</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-yellow-400 to-orange-500 h-3 rounded-full transition-all"
                  style={{ width: `${taskStats.morningShiftPerf}%` }}
                />
              </div>
            </div>
            {taskStats.morningShiftPerf > 0 && (
              <div className="flex items-center gap-2 text-sm">
                {taskStats.morningShiftPerf >= 80 ? (
                  <>
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <span className="text-green-600 font-medium">Excellent performance</span>
                  </>
                ) : taskStats.morningShiftPerf >= 60 ? (
                  <>
                    <Activity className="w-4 h-4 text-blue-600" />
                    <span className="text-blue-600 font-medium">Good performance</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-4 h-4 text-orange-600" />
                    <span className="text-orange-600 font-medium">Needs improvement</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Afternoon Shift */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border-2 border-purple-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-800">Afternoon Shift</h4>
                  <p className="text-sm text-gray-600">2 PM - 10 PM</p>
                </div>
              </div>
              {taskStats.afternoonShiftPerf > taskStats.morningShiftPerf && taskStats.afternoonShiftPerf > 0 && (
                <Award className="w-8 h-8 text-purple-500" />
              )}
            </div>
            <div className="mb-3">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Performance Score</span>
                <span className="font-bold text-gray-800">{taskStats.afternoonShiftPerf}/100</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-purple-400 to-pink-500 h-3 rounded-full transition-all"
                  style={{ width: `${taskStats.afternoonShiftPerf}%` }}
                />
              </div>
            </div>
            {taskStats.afternoonShiftPerf > 0 && (
              <div className="flex items-center gap-2 text-sm">
                {taskStats.afternoonShiftPerf >= 80 ? (
                  <>
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <span className="text-green-600 font-medium">Excellent performance</span>
                  </>
                ) : taskStats.afternoonShiftPerf >= 60 ? (
                  <>
                    <Activity className="w-4 h-4 text-blue-600" />
                    <span className="text-blue-600 font-medium">Good performance</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-4 h-4 text-orange-600" />
                    <span className="text-orange-600 font-medium">Needs improvement</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Comparison Summary */}
        {taskStats.morningShiftPerf > 0 && taskStats.afternoonShiftPerf > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            {taskStats.morningShiftPerf > taskStats.afternoonShiftPerf ? (
              <div className="flex items-center justify-center gap-2 text-sm">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">
                  Morning shift is leading by <strong className="text-green-600">{(taskStats.morningShiftPerf - taskStats.afternoonShiftPerf).toFixed(1)} points</strong>
                </span>
              </div>
            ) : taskStats.afternoonShiftPerf > taskStats.morningShiftPerf ? (
              <div className="flex items-center justify-center gap-2 text-sm">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">
                  Afternoon shift is leading by <strong className="text-green-600">{(taskStats.afternoonShiftPerf - taskStats.morningShiftPerf).toFixed(1)} points</strong>
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 text-sm">
                <Activity className="w-5 h-5 text-blue-600" />
                <span className="text-gray-700">Both shifts are performing equally well</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Production Statistics */}
      <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <FileText className="w-10 h-10" />
            </div>
            <div>
              <p className="text-indigo-100 text-sm font-medium mb-1">Total Production Records</p>
              <h3 className="text-5xl font-bold">{stats?.totalProductionRecords || 0}</h3>
              <p className="text-indigo-100 text-sm mt-1">
                {stats?.totalFinishedProducts || 0} sheets produced (approved)
              </p>
            </div>
          </div>
          <button
            onClick={() => setActivePage && setActivePage('production-report')}
            className="px-6 py-3 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all flex items-center gap-2"
          >
            <span className="font-medium">View Performance Report</span>
            <ArrowUpRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Production Overview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders Status */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-primary-600" />
              Orders Overview
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('production-orders')}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1"
            >
              View All
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Paid Orders Ready */}
            <div className="flex items-center justify-between p-4 bg-orange-50 rounded-xl border-2 border-orange-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Ready for Production</p>
                  <p className="text-xs text-orange-600 font-medium">Paid orders waiting</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-3xl font-bold text-orange-600">{pendingProductionCount}</span>
                <p className="text-xs text-gray-600">{totalPendingSheets} sheets</p>
              </div>
            </div>

            {/* In Progress */}
            <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl border border-emerald-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center">
                  <PlayCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">In Production</p>
                  <p className="text-xs text-emerald-600">Currently working on</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-emerald-600">{activeProductionCount}</span>
            </div>
          </div>

          {/* Action Button */}
          {pendingProductionCount > 0 && (
            <button
              onClick={() => setActivePage && setActivePage('production-orders')}
              className="w-full mt-4 px-4 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:from-orange-600 hover:to-orange-700 transition-all font-semibold flex items-center justify-center gap-2"
            >
              Start Production on {pendingProductionCount} Order{pendingProductionCount !== 1 ? 's' : ''}
              <ArrowUpRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Production Records Status */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Activity className="w-6 h-6 text-emerald-600" />
              Production Records
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('production')}
              className="text-emerald-600 hover:text-emerald-700 text-sm font-medium flex items-center gap-1"
            >
              View Records
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium mb-2">Total Records</p>
              <p className="text-3xl font-bold text-emerald-600">{stats?.totalProductionRecords || 0}</p>
              <p className="text-xs text-emerald-600 mt-1">All time</p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
              <p className="text-xs text-blue-700 font-medium mb-2">Approved Sheets</p>
              <p className="text-3xl font-bold text-blue-600">{stats?.totalFinishedProducts || 0}</p>
              <p className="text-xs text-blue-600 mt-1">Ready to sell</p>
            </div>
          </div>

          {/* Pending Approval Status */}
          {stats?.pendingApprovals > 0 && (
            <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-xl border border-yellow-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Pending Approval</p>
                  <p className="text-xs text-yellow-700">Waiting for stock manager</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-yellow-600">{stats.pendingApprovals}</span>
            </div>
          )}

          {/* Production Capacity Info */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Current Capacity</p>
                <p className="text-2xl font-bold text-primary-600">
                  {productionCapacity?.maxSheetsPossible?.toLocaleString() || '0'}
                  <span className="text-sm text-gray-500 ml-1">sheets</span>
                </p>
              </div>
              <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center">
                <BarChart3 className="w-7 h-7 text-primary-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-br from-primary-600 to-blue-600 rounded-2xl shadow-xl p-6 text-white">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Activity className="w-7 h-7" />
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <button 
            onClick={() => setActivePage && setActivePage('production')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <FileText className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Record Production</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('production-orders')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <ShoppingCart className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">View Orders</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('production-report')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <BarChart3 className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Performance Report</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('production')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <Package className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Check Capacity</p>
          </button>
        </div>
      </div>

      {/* Recent Production Orders */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-primary-600" />
            Recent Orders
          </h3>
          <button 
            onClick={() => setActivePage && setActivePage('production-orders')}
            className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1"
          >
            View All
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {(orders.paid?.length > 0 || orders.inProgress?.length > 0) ? (
          <div className="space-y-3">
            {/* Show in-progress orders first */}
            {orders.inProgress?.slice(0, 3).map((order, index) => (
              <div 
                key={`progress-${index}`}
                className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors border border-emerald-200 bg-emerald-50"
              >
                <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <PlayCircle className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-800 text-sm">Order #{order.id}</h4>
                  <p className="text-sm text-gray-600 mt-1">{order.quantity} sheets - {order.customerName}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                      In Production
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {/* Show pending orders */}
            {orders.paid?.slice(0, 2).map((order, index) => (
              <div 
                key={`paid-${index}`}
                className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors border border-orange-200 bg-orange-50"
              >
                <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-800 text-sm">Order #{order.id}</h4>
                  <p className="text-sm text-gray-600 mt-1">{order.quantity} sheets - {order.customerName}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">
                      Ready for Production
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No recent production orders</p>
          </div>
        )}
      </div>

      {/* System Health Indicator */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary-600" />
          Production System Status
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Material Available</p>
              <p className="text-xs text-green-600">
                {productionCapacity?.availableMaterialLength ? 
                  `${parseFloat(productionCapacity.availableMaterialLength).toFixed(0)}m ready` : 
                  'Ready'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Production Tracking</p>
              <p className="text-xs text-green-600">Active</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Orders Sync</p>
              <p className="text-xs text-green-600">Up to date</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionManagerDashboard;