import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, 
  Clock, FileText, Users, Package, BarChart3, Activity, 
  ArrowUpRight, ArrowDownRight, Loader, RefreshCw, DollarSign,
  ShoppingBag, Home, Truck, Calendar, UserCheck, CreditCard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import attendanceApiService from '../../services/attendanceApiService';

const ReceptionistDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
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
      // Fetch all required data
      const [
        allOrders,
        allSales,
        allClientOrders,
        allCustomers,
        attendanceData
      ] = await Promise.all([
        orderApiService.getAllOrders(token),
        orderApiService.getAllSales(token),
        clientOrderApiService.getAllClientOrders(token),
        orderApiService.getAllCustomers(token),
        attendanceApiService.getTodaysAttendance(token)
      ]);

      // Calculate statistics
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const last30Days = new Date(today);
      last30Days.setDate(last30Days.getDate() - 30);

      // Filter data for today and last 30 days
      const todayOrders = allOrders.filter(o => {
        const orderDate = new Date(o.createdAt);
        return orderDate >= today;
      });
      
      const todaySales = allSales.filter(s => {
        const saleDate = new Date(s.createdAt);
        return saleDate >= today;
      });
      
      const todayOnlineOrders = allClientOrders.filter(o => {
        const orderDate = new Date(o.orderDate);
        return orderDate >= today;
      });

      const last30DaysOrders = allOrders.filter(o => {
        const orderDate = new Date(o.createdAt);
        return orderDate >= last30Days;
      });

      const last30DaysSales = allSales.filter(s => {
        const saleDate = new Date(s.createdAt);
        return saleDate >= last30Days;
      });

      // Order Statistics
      const pendingOrders = allOrders.filter(o => o.status === 'PENDING').length;
      const paidOrders = allOrders.filter(o => o.status === 'PAID').length;
      const inProductionOrders = allOrders.filter(o => o.status === 'IN_PRODUCTION').length;
      const deliveredOrders = allOrders.filter(o => o.status === 'DELIVERED').length;

      // Online Order Statistics
      const paidOnlineOrders = allClientOrders.filter(o => o.orderStatus === 'PAID').length;
      const preparingOnlineOrders = allClientOrders.filter(o => o.orderStatus === 'PREPARING').length;
      const readyOnlineOrders = allClientOrders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length;
      const deliveredOnlineOrders = allClientOrders.filter(o => o.orderStatus === 'DELIVERED').length;

      // Revenue Calculations (matching report logic)
      const todayRevenue = [
        // Custom Orders: count DELIVERED orders
        ...todayOrders.filter(o => o.status === 'DELIVERED').map(o => parseFloat(o.totalAmount || 0)),
        // Walk-in Sales: count all sales
        ...todaySales.map(s => parseFloat(s.totalAmount || 0)),
        // Online Orders: count PAID orders (paymentStatus === 'PAID')
        ...todayOnlineOrders.filter(o => o.paymentStatus === 'PAID').map(o => parseFloat(o.totalAmount || 0))
      ].reduce((sum, val) => sum + val, 0);

      const last30DaysRevenue = [
        // Custom Orders: count DELIVERED orders
        ...last30DaysOrders.filter(o => o.status === 'DELIVERED').map(o => parseFloat(o.totalAmount || 0)),
        // Walk-in Sales: count all sales
        ...last30DaysSales.map(s => parseFloat(s.totalAmount || 0)),
        // Online Orders: count PAID orders from last 30 days
        ...allClientOrders.filter(o => {
          const orderDate = new Date(o.orderDate);
          return orderDate >= last30Days && o.paymentStatus === 'PAID';
        }).map(o => parseFloat(o.totalAmount || 0))
      ].reduce((sum, val) => sum + val, 0);

      // Debug logging
      console.log('Revenue Calculation Debug:', {
        todayOrders: todayOrders.length,
        todayOrdersDelivered: todayOrders.filter(o => o.status === 'DELIVERED').length,
        todayOrdersRevenue: todayOrders.filter(o => o.status === 'DELIVERED').reduce((sum, o) => sum + parseFloat(o.totalAmount || 0), 0),
        todaySales: todaySales.length,
        todaySalesRevenue: todaySales.reduce((sum, s) => sum + parseFloat(s.totalAmount || 0), 0),
        todayOnlineOrders: todayOnlineOrders.length,
        todayOnlineOrdersPaid: todayOnlineOrders.filter(o => o.paymentStatus === 'PAID').length,
        todayOnlineRevenue: todayOnlineOrders.filter(o => o.paymentStatus === 'PAID').reduce((sum, o) => sum + parseFloat(o.totalAmount || 0), 0),
        totalTodayRevenue: todayRevenue,
        totalLast30DaysRevenue: last30DaysRevenue
      });

      // Customer Statistics
      const todayNewCustomers = allCustomers.filter(c => {
        const createdDate = new Date(c.createdAt);
        return createdDate >= today;
      }).length;

      // Attendance Statistics
      const presentToday = attendanceData.filter(a => a.status === 'PRESENT').length;
      const lateToday = attendanceData.filter(a => a.status === 'LATE').length;
      const absentToday = attendanceData.filter(a => a.status === 'ABSENT').length;
      const onLeaveToday = attendanceData.filter(a => a.status === 'ON_LEAVE' || a.status === 'SICK_LEAVE').length;

      // Recent Activities
      const recentActivities = [];
      
      // Add recent orders
      const recentOrders = [...allOrders]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 3);
      
      recentOrders.forEach(order => {
        recentActivities.push({
          type: 'ORDER',
          title: `New Order ${order.orderNumber}`,
          description: `${order.customerName} - ${order.totalQuantity} sheets`,
          timestamp: order.createdAt,
          performedBy: 'Customer'
        });
      });

      // Add recent sales
      const recentSales = [...allSales]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 2);
      
      recentSales.forEach(sale => {
        recentActivities.push({
          type: 'SALE',
          title: `Walk-in Sale ${sale.saleNumber}`,
          description: `${sale.totalQuantity} sheets sold`,
          timestamp: sale.createdAt,
          performedBy: 'Walk-in'
        });
      });

      // Add recent online orders
      const recentOnlineOrders = [...allClientOrders]
        .sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate))
        .slice(0, 2);
      
      recentOnlineOrders.forEach(order => {
        recentActivities.push({
          type: 'ONLINE_ORDER',
          title: `Online Order ${order.orderNumber}`,
          description: `${order.clientName} - ${order.quantity} sheets`,
          timestamp: order.orderDate,
          performedBy: 'Online'
        });
      });

      // Sort by timestamp
      recentActivities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      setStats({
        // Order Stats
        totalOrders: allOrders.length,
        pendingOrders,
        paidOrders,
        inProductionOrders,
        deliveredOrders,
        todayOrders: todayOrders.length,
        
        // Sales Stats
        totalSales: allSales.length,
        todaySales: todaySales.length,
        
        // Online Order Stats
        totalOnlineOrders: allClientOrders.length,
        paidOnlineOrders,
        preparingOnlineOrders,
        readyOnlineOrders,
        deliveredOnlineOrders,
        todayOnlineOrders: todayOnlineOrders.length,
        
        // Revenue Stats
        todayRevenue,
        last30DaysRevenue,
        avgDailyRevenue: last30DaysRevenue / 30,
        
        // Customer Stats
        totalCustomers: allCustomers.length,
        todayNewCustomers,
        
        // Attendance Stats
        totalAttendanceToday: attendanceData.length,
        presentToday,
        lateToday,
        absentToday,
        onLeaveToday,
        attendanceRate: attendanceData.length > 0 ? (presentToday / attendanceData.length * 100).toFixed(1) : 0,
        
        // Activities
        recentActivities: recentActivities.slice(0, 5)
      });

    } catch (err) {
      console.error('Dashboard error:', err);
      setError('Failed to load dashboard data: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchDashboardData(true);
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return 'Unknown time';
    
    const now = new Date();
    const activityTime = new Date(timestamp);
    const diffInSeconds = Math.floor((now - activityTime) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 172800) return 'Yesterday';
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  const formatCurrency = (amount) => {
    const num = parseFloat(amount || 0);
    if (isNaN(num)) return '0';
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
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

  // Calculate percentages
  const onlineOrdersNeedingAction = stats.paidOnlineOrders + stats.preparingOnlineOrders + stats.readyOnlineOrders;

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user?.firstName || 'Receptionist'}! 👋
          </h1>
          <p className="text-gray-600 mt-1">Here's your overview for today</p>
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

      {/* Alert Banner - Pending Actions */}
      {onlineOrdersNeedingAction > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <Package className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">
                Action Required!
              </h3>
              <p className="text-orange-50 mb-4 text-lg">
                You have <strong className="text-white">{onlineOrdersNeedingAction}</strong> online order{onlineOrdersNeedingAction !== 1 ? 's' : ''} that need{onlineOrdersNeedingAction === 1 ? 's' : ''} processing.
                Please review and update their status.
              </p>
              <button
                onClick={() => setActivePage && setActivePage('online-orders')}
                className="px-6 py-3 bg-white text-orange-600 rounded-lg hover:bg-orange-50 transition-colors font-semibold flex items-center gap-2"
              >
                Process Online Orders
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Today's Revenue */}
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <DollarSign className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-green-200" />
          </div>
          <p className="text-green-100 text-sm font-medium mb-1">Today's Revenue</p>
          <h3 className="text-3xl font-bold mb-2">{formatCurrency(stats.todayRevenue)} RWF</h3>
          <p className="text-sm text-green-100">
            {stats.todayOrders + stats.todaySales + stats.todayOnlineOrders} transactions
          </p>
        </div>

        {/* Custom Orders */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <FileText className="w-6 h-6 text-blue-200" />
          </div>
          <p className="text-blue-100 text-sm font-medium mb-1">Custom Orders</p>
          <h3 className="text-4xl font-bold mb-2">{stats.totalOrders}</h3>
          <div className="flex items-center gap-2 text-sm text-blue-100">
            <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></span>
            {stats.pendingOrders} pending payment
          </div>
        </div>

        {/* Walk-in Sales */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-purple-200" />
          </div>
          <p className="text-purple-100 text-sm font-medium mb-1">Walk-in Sales</p>
          <h3 className="text-4xl font-bold mb-2">{stats.totalSales}</h3>
          <p className="text-sm text-purple-100">
            {stats.todaySales} sales today
          </p>
        </div>

        {/* Online Orders */}
        <div className={`bg-gradient-to-br ${onlineOrdersNeedingAction > 0 ? 'from-orange-500 to-red-500' : 'from-gray-400 to-gray-500'} rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer`}
             onClick={() => setActivePage && setActivePage('online-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Package className="w-8 h-8" />
            </div>
            {onlineOrdersNeedingAction > 0 ? (
              <AlertTriangle className="w-6 h-6 text-orange-200 animate-pulse" />
            ) : (
              <CheckCircle className="w-6 h-6 text-gray-200" />
            )}
          </div>
          <p className="text-white text-opacity-90 text-sm font-medium mb-1">Online Orders</p>
          <h3 className="text-4xl font-bold mb-2">{stats.totalOnlineOrders}</h3>
          <p className="text-sm text-white text-opacity-80">
            {onlineOrdersNeedingAction > 0 ? `${onlineOrdersNeedingAction} need action!` : 'All processed! 🎉'}
          </p>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer Management */}
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                <Users className="w-10 h-10" />
              </div>
              <div>
                <p className="text-indigo-100 text-sm font-medium mb-1">Total Customers</p>
                <h3 className="text-5xl font-bold">{stats.totalCustomers}</h3>
                <p className="text-indigo-100 text-sm mt-1">
                  +{stats.todayNewCustomers} new today
                </p>
              </div>
            </div>
            <button
              onClick={() => setActivePage && setActivePage('orders')}
              className="px-6 py-3 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all flex items-center gap-2"
            >
              <span className="font-medium">View</span>
              <ArrowUpRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Attendance */}
        <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                <Calendar className="w-10 h-10" />
              </div>
              <div>
                <p className="text-teal-100 text-sm font-medium mb-1">Attendance Today</p>
                <h3 className="text-5xl font-bold">{stats.attendanceRate}%</h3>
                <p className="text-teal-100 text-sm mt-1">
                  {stats.presentToday}/{stats.totalAttendanceToday} present
                </p>
              </div>
            </div>
            <button
              onClick={() => setActivePage && setActivePage('attendance')}
              className="px-6 py-3 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all flex items-center gap-2"
            >
              <span className="font-medium">Manage</span>
              <ArrowUpRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Order Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Custom Orders Status */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
              Custom Orders Status
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('orders')}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1"
            >
              View All
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-4 border border-yellow-200">
              <p className="text-xs text-yellow-700 font-medium mb-2">Pending</p>
              <p className="text-3xl font-bold text-yellow-600">{stats.pendingOrders}</p>
              <p className="text-xs text-yellow-600 mt-1">Awaiting payment</p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
              <p className="text-xs text-blue-700 font-medium mb-2">Paid</p>
              <p className="text-3xl font-bold text-blue-600">{stats.paidOrders}</p>
              <p className="text-xs text-blue-600 mt-1">Ready for production</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
              <p className="text-xs text-purple-700 font-medium mb-2">In Production</p>
              <p className="text-3xl font-bold text-purple-600">{stats.inProductionOrders}</p>
              <p className="text-xs text-purple-600 mt-1">Being processed</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
              <p className="text-xs text-green-700 font-medium mb-2">Delivered</p>
              <p className="text-3xl font-bold text-green-600">{stats.deliveredOrders}</p>
              <p className="text-xs text-green-600 mt-1">Completed</p>
            </div>
          </div>
        </div>

        {/* Online Orders Status */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Package className="w-6 h-6 text-purple-600" />
              Online Orders Status
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('online-orders')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center gap-1"
            >
              View All
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl border-2 border-green-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Paid</p>
                  <p className="text-xs text-green-600 font-medium">Start preparing</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-green-600">{stats.paidOnlineOrders}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Preparing</p>
                  <p className="text-xs text-blue-600">In process</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-blue-600">{stats.preparingOnlineOrders}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-purple-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                  <Truck className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Ready for Pickup</p>
                  <p className="text-xs text-purple-600">Notify customer</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-purple-600">{stats.readyOnlineOrders}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <Home className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Delivered</p>
                  <p className="text-xs text-gray-500">Completed</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-gray-600">{stats.deliveredOnlineOrders}</span>
            </div>
          </div>

          {onlineOrdersNeedingAction > 0 && (
            <button
              onClick={() => setActivePage && setActivePage('online-orders')}
              className="w-full mt-4 px-4 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-all font-semibold flex items-center justify-center gap-2"
            >
              Process {onlineOrdersNeedingAction} Pending Order{onlineOrdersNeedingAction !== 1 ? 's' : ''}
              <ArrowUpRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Revenue Performance */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-green-600" />
            Revenue Performance
          </h3>
          <button 
            onClick={() => setActivePage && setActivePage('receptionist-reports')}
            className="text-green-600 hover:text-green-700 text-sm font-medium flex items-center gap-1"
          >
            View Reports
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-700">Today's Revenue</p>
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <p className="text-3xl font-bold text-green-600 mb-2">
              {formatCurrency(stats.todayRevenue)} RWF
            </p>
            <p className="text-xs text-green-600">
              {stats.todayOrders + stats.todaySales + stats.todayOnlineOrders} transactions
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-200">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-700">Last 30 Days</p>
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-blue-600 mb-2">
              {formatCurrency(stats.last30DaysRevenue)} RWF
            </p>
            <p className="text-xs text-blue-600">Total revenue</p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-700">Daily Average</p>
              <Activity className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-3xl font-bold text-purple-600 mb-2">
              {formatCurrency(stats.avgDailyRevenue)} RWF
            </p>
            <p className="text-xs text-purple-600">Per day (30 days)</p>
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
            onClick={() => setActivePage && setActivePage('orders')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <ShoppingCart className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Create Order</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('orders')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <ShoppingBag className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">New Sale</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('online-orders')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <Package className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Online Orders</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('attendance')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <Calendar className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Mark Attendance</p>
          </button>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary-600" />
            Recent Activity
          </h3>
          <span className="text-sm text-gray-500">Latest transactions</span>
        </div>

        {stats.recentActivities && stats.recentActivities.length > 0 ? (
          <div className="space-y-3">
            {stats.recentActivities.map((activity, index) => {
              let Icon = FileText;
              let colorClass = 'bg-gray-100 text-gray-600';
              
              if (activity.type === 'ORDER') {
                Icon = ShoppingCart;
                colorClass = 'bg-blue-100 text-blue-600';
              } else if (activity.type === 'SALE') {
                Icon = ShoppingBag;
                colorClass = 'bg-purple-100 text-purple-600';
              } else if (activity.type === 'ONLINE_ORDER') {
                Icon = Package;
                colorClass = 'bg-green-100 text-green-600';
              }
              
              const timeAgo = formatTimeAgo(activity.timestamp);
              
              return (
                <div 
                  key={index} 
                  className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
                >
                  <div className={`w-12 h-12 ${colorClass} rounded-full flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-800 text-sm">{activity.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <UserCheck className="w-3 h-3" />
                        {activity.performedBy}
                      </span>
                      <span>•</span>
                      <span>{timeAgo}</span>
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

      {/* System Health Indicator */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary-600" />
          System Status
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Order Processing</p>
              <p className="text-xs text-green-600">Operational</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Sales System</p>
              <p className="text-xs text-green-600">Active</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Customer Portal</p>
              <p className="text-xs text-green-600">Online</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceptionistDashboard;