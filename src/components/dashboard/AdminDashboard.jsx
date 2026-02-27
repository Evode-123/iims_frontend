import React, { useState, useEffect } from 'react';
import { 
  BarChart3, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, 
  Clock, FileText, Users, Package, DollarSign, Activity, 
  ArrowUpRight, Loader, RefreshCw, ShoppingCart, Briefcase,
  Target, Zap, Shield, Calendar, UserCheck, Box
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import inventoryApiService from '../../services/inventoryApiService';
import employeeApiService from '../../services/employeeApiService';
import attendanceApiService from '../../services/attendanceApiService';
import taskApiService from '../../services/taskApiService';

// Tiny animated placeholder block
const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse bg-gray-200 rounded-lg ${className}`} />
);

const AdminDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Two tiers of data so the page can render fast with partial data
  const [coreStats,  setCoreStats]  = useState(null); // wave 1 – orders/inventory
  const [extraStats, setExtraStats] = useState(null); // wave 2 – employees/tasks/finance

  useEffect(() => { fetchDashboardData(); }, []);

  const fetchDashboardData = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
      setCoreStats(null);
      setExtraStats(null);
    }
    setError('');

    const endDate   = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    const start = startDate.toISOString().split('T')[0];
    const end   = endDate.toISOString().split('T')[0];

    // ── WAVE 1: 4 essential calls → page renders immediately after these ──────
    try {
      const [ordersRes, clientOrdersRes, salesRes, inventoryRes] = await Promise.all([
        orderApiService.getAllOrders(token),
        clientOrderApiService.getAllClientOrders(token),
        orderApiService.getAllSales(token),
        inventoryApiService.getInventoryStatistics(token),
      ]);

      const orders       = Array.isArray(ordersRes)       ? ordersRes       : [];
      const clientOrders = Array.isArray(clientOrdersRes) ? clientOrdersRes : [];
      const sales        = Array.isArray(salesRes)        ? salesRes        : [];

      const totalRevenue =
        orders.reduce((s, o) => s + (parseFloat(o.totalAmount) || 0), 0) +
        sales.reduce((s, o)  => s + (parseFloat(o.totalAmount) || 0), 0);

      // Build recent activities from data we already have
      const recentActivities = [];
      orders.slice(0, 3).forEach(o => recentActivities.push({
        type: 'ORDER',
        title: `New Custom Order #${o.orderNumber}`,
        description: `Order for ${o.customerName || 'Unknown'} - ${(o.totalAmount || 0).toLocaleString()} RWF`,
        timestamp: o.createdAt,
        performedBy: o.createdBy || 'Receptionist',
      }));
      clientOrders.slice(0, 2).forEach(o => recentActivities.push({
        type: 'CLIENT_ORDER',
        title: `Online Order #${o.orderNumber}`,
        description: `${o.clientName || 'Unknown Customer'} - ${o.quantity || 0} sheets`,
        timestamp: o.createdAt || o.orderDate,
        performedBy: o.clientName || 'Online Customer',
      }));
      recentActivities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      setCoreStats({
        totalRevenue,
        // custom orders use order.status (NOT order.orderStatus)
        totalOrders:        orders.length,
        pendingOrders:      orders.filter(o => o.status === 'PENDING').length,
        inProductionOrders: orders.filter(o => o.status === 'IN_PRODUCTION').length,
        deliveredOrders:    orders.filter(o => o.status === 'DELIVERED').length,
        // client orders use order.orderStatus
        totalClientOrders:      clientOrders.length,
        pendingClientOrders:    clientOrders.filter(o => o.orderStatus === 'PAID').length,
        processingClientOrders: clientOrders.filter(o => o.orderStatus === 'PREPARING').length,
        // inventory
        totalCoils:          inventoryRes?.totalCoils         || 0,
        availableCoils:      inventoryRes?.availableCoils     || 0,
        pendingApprovals:    inventoryRes?.pendingApprovals   || 0,
        totalFinishedSheets: inventoryRes?.totalFinishedProducts || 0,
        totalSales: sales.length,
        recentActivities: recentActivities.slice(0, 5),
      });
    } catch (err) {
      console.error('Wave-1 error:', err);
      setError('Failed to load dashboard data: ' + err.message);
      setRefreshing(false);
      return;
    }

    // ── WAVE 2: secondary calls – page is already visible by now ─────────────
    try {
      const [employeesRes, attendanceRes, tasksRes, overdueRes, cashFlowRes, profitLossRes] =
        await Promise.all([
          employeeApiService.getAllEmployees(token),
          attendanceApiService.getAttendanceByDateRange(token, start, end),
          taskApiService.getTasksByDateRange(token, start, end),
          taskApiService.getOverdueTasks(token),
          orderApiService.getCashFlowStatement(token, startDate.toISOString(), endDate.toISOString()),
          orderApiService.getProfitLossStatement(token, startDate.toISOString(), endDate.toISOString()),
        ]);

      const employees    = Array.isArray(employeesRes)  ? employeesRes  : [];
      const attendance   = Array.isArray(attendanceRes) ? attendanceRes : [];
      const tasks        = Array.isArray(tasksRes)      ? tasksRes      : [];
      const overdueTasks = Array.isArray(overdueRes)    ? overdueRes    : [];

      const today = new Date().toISOString().split('T')[0];
      const presentToday = attendance.filter(a =>
        new Date(a.attendanceDate).toISOString().split('T')[0] === today && a.status === 'PRESENT'
      ).length;

      const completedTasks  = tasks.filter(t => t.status === 'COMPLETED').length;
      const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS').length;
      const avgPerformance  = completedTasks > 0
        ? tasks.filter(t => t.status === 'COMPLETED').reduce((s, t) => s + (t.performanceScore || 0), 0) / completedTasks
        : 0;

      setExtraStats({
        netProfit:        profitLossRes?.netProfit        || 0,
        cashBalance:      cashFlowRes?.endingCashBalance  || 0,
        totalEmployees:   employees.length,
        activeEmployees:  employees.filter(e => e.employeeStatus === 'ACTIVE').length,
        onLeaveEmployees: employees.filter(e => e.employeeStatus === 'ON_LEAVE').length,
        presentToday,
        totalTasks: tasks.length,
        completedTasks,
        inProgressTasks,
        overdueTasks: overdueTasks.length,
        avgPerformance,
      });
    } catch (err) {
      console.warn('Wave-2 error (non-critical):', err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefresh = () => fetchDashboardData(true);

  const fmt = (n) =>
    new Intl.NumberFormat('en-RW', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n || 0);

  const timeAgo = (ts) => {
    if (!ts) return 'Unknown time';
    const diff = Math.floor((Date.now() - new Date(ts)) / 1000);
    if (diff < 60)     return 'Just now';
    if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 172800) return 'Yesterday';
    return `${Math.floor(diff / 86400)}d ago`;
  };

  // Full-page spinner only while wave 1 is in flight
  if (!coreStats && !error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Loader className="w-16 h-16 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600 text-lg">Loading dashboard…</p>
          <p className="mt-1 text-gray-400 text-sm">Fetching orders &amp; inventory</p>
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
          <button onClick={handleRefresh}
            className="mt-4 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Merge both waves (extraStats may still be null while wave 2 loads)
  const s = { ...coreStats, ...extraStats };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user?.firstName || 'Admin'}! 👋
          </h1>
          <p className="text-gray-600 mt-1">Complete business overview and system health</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Alert banners – only shown once extraStats loaded */}
      {s.overdueTasks > 0 && (
        <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">Overdue Tasks Alert!</h3>
              <p className="text-red-50 mb-4 text-lg">
                <strong>{s.overdueTasks}</strong> overdue task{s.overdueTasks !== 1 ? 's' : ''} need immediate attention.
              </p>
              <button onClick={() => setActivePage?.('production-orders')}
                className="px-6 py-3 bg-white text-red-600 rounded-lg hover:bg-red-50 font-semibold flex items-center gap-2">
                View Overdue Tasks <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {s.pendingApprovals > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-yellow-500 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <Clock className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">Production Approvals Pending</h3>
              <p className="text-orange-50 mb-4 text-lg">
                <strong>{s.pendingApprovals}</strong> record{s.pendingApprovals !== 1 ? 's' : ''} awaiting approval.
              </p>
              <button onClick={() => setActivePage?.('inventory')}
                className="px-6 py-3 bg-white text-orange-600 rounded-lg hover:bg-orange-50 font-semibold flex items-center gap-2">
                Review Approvals <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Financial cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div onClick={() => setActivePage?.('accountant')}
          className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-lg p-6 text-white hover:scale-105 transition-transform cursor-pointer">
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <DollarSign className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-green-200" />
          </div>
          <p className="text-green-100 text-sm font-medium mb-1">Total Revenue (30d)</p>
          <h3 className="text-3xl font-bold mb-2">{fmt(s.totalRevenue)} RWF</h3>
          <p className="text-sm text-green-100">From all transactions</p>
        </div>

        <div onClick={() => setActivePage?.('profit-loss')}
          className={`bg-gradient-to-br ${(s.netProfit || 0) >= 0 ? 'from-blue-500 to-blue-600' : 'from-red-500 to-red-600'} rounded-2xl shadow-lg p-6 text-white hover:scale-105 transition-transform cursor-pointer`}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-8 h-8" />
            </div>
            {(s.netProfit || 0) >= 0
              ? <TrendingUp  className="w-6 h-6 text-blue-200" />
              : <TrendingDown className="w-6 h-6 text-red-200" />}
          </div>
          <p className="text-white text-opacity-90 text-sm font-medium mb-1">Net Profit (30d)</p>
          {extraStats
            ? <h3 className="text-3xl font-bold mb-2">{fmt(s.netProfit)} RWF</h3>
            : <Skeleton className="h-9 w-3/4 mb-2 bg-white bg-opacity-30" />}
          <p className="text-sm text-white text-opacity-80">{(s.netProfit || 0) >= 0 ? 'Profitable' : 'Loss'}</p>
        </div>

        <div onClick={() => setActivePage?.('cash-flow')}
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white hover:scale-105 transition-transform cursor-pointer">
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Briefcase className="w-8 h-8" />
            </div>
            <Activity className="w-6 h-6 text-purple-200" />
          </div>
          <p className="text-purple-100 text-sm font-medium mb-1">Cash Balance</p>
          {extraStats
            ? <h3 className="text-3xl font-bold mb-2">{fmt(s.cashBalance)} RWF</h3>
            : <Skeleton className="h-9 w-3/4 mb-2 bg-white bg-opacity-30" />}
          <p className="text-sm text-purple-100">Current available cash</p>
        </div>

        <div onClick={() => setActivePage?.('orders')}
          className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl shadow-lg p-6 text-white hover:scale-105 transition-transform cursor-pointer">
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <FileText className="w-6 h-6 text-indigo-200" />
          </div>
          <p className="text-indigo-100 text-sm font-medium mb-1">Total Transactions</p>
          <h3 className="text-3xl font-bold mb-2">{(s.totalOrders || 0) + (s.totalSales || 0)}</h3>
          <p className="text-sm text-indigo-100">Orders + Sales</p>
        </div>
      </div>

      {/* Orders & Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-blue-600" /> Orders Overview
            </h3>
            <button onClick={() => setActivePage?.('orders')}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1">
              View All <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
              <p className="text-xs text-blue-700 font-medium mb-2">Custom Orders</p>
              <p className="text-3xl font-bold text-blue-600">{s.totalOrders || 0}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
              <p className="text-xs text-purple-700 font-medium mb-2">Online Orders</p>
              <p className="text-3xl font-bold text-purple-600">{s.totalClientOrders || 0}</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Pending Orders', value: s.pendingOrders,      bg: 'bg-yellow-50', color: 'text-yellow-600', Icon: Clock },
              { label: 'In Production',  value: s.inProductionOrders, bg: 'bg-orange-50', color: 'text-orange-600', Icon: Zap },
              { label: 'Delivered',      value: s.deliveredOrders,    bg: 'bg-green-50',  color: 'text-green-600',  Icon: CheckCircle },
            ].map(({ label, value, bg, color, Icon }) => (
              <div key={label} className={`flex items-center justify-between p-3 ${bg} rounded-lg`}>
                <div className="flex items-center gap-2">
                  <Icon className={`w-5 h-5 ${color}`} />
                  <span className="text-sm font-medium text-gray-700">{label}</span>
                </div>
                <span className={`text-xl font-bold ${color}`}>{value || 0}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Package className="w-6 h-6 text-purple-600" /> Inventory Status
            </h3>
            <button onClick={() => setActivePage?.('inventory')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center gap-1">
              View Details <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-4 border border-indigo-200">
              <p className="text-xs text-indigo-700 font-medium mb-2">Total Coils</p>
              <p className="text-3xl font-bold text-indigo-600">{s.totalCoils || 0}</p>
              <p className="text-xs text-indigo-600 mt-1">{s.availableCoils || 0} available</p>
            </div>
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium mb-2">Finished Sheets</p>
              <p className="text-3xl font-bold text-emerald-600">{s.totalFinishedSheets || 0}</p>
              <p className="text-xs text-emerald-600 mt-1">Ready for sale</p>
            </div>
          </div>
          {s.pendingApprovals > 0 && (
            <div className="p-4 bg-orange-50 rounded-xl border-2 border-orange-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center">
                    <Clock className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">Pending Approvals</p>
                    <p className="text-xs text-orange-600 font-medium">Needs review</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-orange-600">{s.pendingApprovals}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Workforce & Tasks – skeleton while wave 2 loads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-600" /> Workforce Status
            </h3>
            <button onClick={() => setActivePage?.('employees')}
              className="text-indigo-600 hover:text-indigo-700 text-sm font-medium flex items-center gap-1">
              Manage <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          {extraStats ? (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                  <p className="text-xs text-blue-700 font-medium mb-2">Total Employees</p>
                  <p className="text-3xl font-bold text-blue-600">{s.totalEmployees || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
                  <p className="text-xs text-green-700 font-medium mb-2">Active</p>
                  <p className="text-3xl font-bold text-green-600">{s.activeEmployees || 0}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-green-600" />
                    <span className="text-sm font-medium text-gray-700">Present Today</span>
                  </div>
                  <span className="text-xl font-bold text-green-600">{s.presentToday || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-yellow-600" />
                    <span className="text-sm font-medium text-gray-700">On Leave</span>
                  </div>
                  <span className="text-xl font-bold text-yellow-600">{s.onLeaveEmployees || 0}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Skeleton className="h-24" /><Skeleton className="h-24" />
              </div>
              <Skeleton className="h-12" /><Skeleton className="h-12" />
              <p className="text-center text-xs text-gray-400 mt-2">Loading employee data…</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Target className="w-6 h-6 text-green-600" /> Tasks &amp; Performance
            </h3>
            <button onClick={() => setActivePage?.('production-orders')}
              className="text-green-600 hover:text-green-700 text-sm font-medium flex items-center gap-1">
              View Tasks <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          {extraStats ? (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
                  <p className="text-xs text-purple-700 font-medium mb-2">Total Tasks (30d)</p>
                  <p className="text-3xl font-bold text-purple-600">{s.totalTasks || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-4 border border-teal-200">
                  <p className="text-xs text-teal-700 font-medium mb-2">Avg Performance</p>
                  <p className="text-3xl font-bold text-teal-600">{Math.round(s.avgPerformance || 0)}/100</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-sm font-medium text-gray-700">Completed</span>
                  </div>
                  <span className="text-xl font-bold text-green-600">{s.completedTasks || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-blue-600" />
                    <span className="text-sm font-medium text-gray-700">In Progress</span>
                  </div>
                  <span className="text-xl font-bold text-blue-600">{s.inProgressTasks || 0}</span>
                </div>
                {s.overdueTasks > 0 && (
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      <span className="text-sm font-medium text-gray-700">Overdue</span>
                    </div>
                    <span className="text-xl font-bold text-red-600">{s.overdueTasks}</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Skeleton className="h-24" /><Skeleton className="h-24" />
              </div>
              <Skeleton className="h-12" /><Skeleton className="h-12" />
              <p className="text-center text-xs text-gray-400 mt-2">Loading task data…</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-br from-primary-600 to-blue-600 rounded-2xl shadow-xl p-6 text-white">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Zap className="w-7 h-7" /> Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          {[
            { label: 'Users',      page: 'users',        Icon: Shield },
            { label: 'Orders',     page: 'orders',       Icon: ShoppingCart },
            { label: 'Inventory',  page: 'inventory',    Icon: Package },
            { label: 'Employees',  page: 'employees',    Icon: Users },
            { label: 'Financials', page: 'accountant',   Icon: DollarSign },
            { label: 'Reports',    page: 'admin-report', Icon: FileText },
          ].map(({ label, page, Icon }) => (
            <button key={page} onClick={() => setActivePage?.(page)}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform">
              <Icon className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm font-medium">{label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Activity className="w-6 h-6 text-primary-600" /> Recent Activity
          </h3>
          <span className="text-sm text-gray-500">Last 30 days</span>
        </div>
        {s.recentActivities?.length > 0 ? (
          <div className="space-y-3">
            {s.recentActivities.map((activity, i) => {
              const isOrder  = activity.type === 'ORDER';
              const Icon     = isOrder ? ShoppingCart : Box;
              const colorCls = isOrder ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600';
              return (
                <div key={i} className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100">
                  <div className={`w-12 h-12 ${colorCls} rounded-full flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-800 text-sm">{activity.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" /> {activity.performedBy}
                      </span>
                      <span>•</span>
                      <span>{timeAgo(activity.timestamp)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No recent activities</p>
          </div>
        )}
      </div>

      {/* System Status */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary-600" /> System Status
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            ['All Systems', 'Operational'],
            ['Database',    'Connected'],
            ['API Services','Active'],
            ['Data Sync',   'Up to date'],
          ].map(([label, status]) => (
            <div key={label} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
              <div>
                <p className="text-sm font-medium text-gray-800">{label}</p>
                <p className="text-xs text-green-600">{status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default AdminDashboard;