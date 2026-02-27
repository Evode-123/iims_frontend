import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, Package, CheckCircle, Clock, 
  DollarSign, TrendingUp, Loader, RefreshCw,
  ArrowUpRight, Activity, AlertTriangle, FileText,
  Calendar, MapPin, Truck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clientOrderApiService from '../../services/clientOrderApiService';

const ClientDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    
    setError('');
    
    try {
      const data = await clientOrderApiService.getDashboard(token);
      setDashboard(data);
    } catch (err) {
      setError('Failed to load dashboard: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchDashboard(true);
  };

  // Helper function to format time ago
  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return 'Unknown time';
    
    const now = new Date();
    const orderTime = new Date(timestamp);
    const diffInSeconds = Math.floor((now - orderTime) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 172800) return 'Yesterday';
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Loader className="w-16 h-16 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600 text-lg">Loading your dashboard...</p>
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
            onClick={() => fetchDashboard()}
            className="mt-4 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Calculate percentages
  const totalOrders = dashboard?.totalOrders || 0;
  const completedPercent = totalOrders > 0 ? ((dashboard?.completedOrders || 0) / totalOrders * 100).toFixed(1) : 0;
  const pendingPercent = totalOrders > 0 ? ((dashboard?.pendingOrders || 0) / totalOrders * 100).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user?.firstName || 'Valued Client'}! 👋
          </h1>
          <p className="text-gray-600 mt-1">Here's an overview of your orders and activity</p>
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
      {dashboard?.pendingOrders > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <Clock className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">
                Orders In Progress
              </h3>
              <p className="text-orange-50 mb-4 text-lg">
                You have <strong className="text-white">{dashboard.pendingOrders}</strong> order{dashboard.pendingOrders !== 1 ? 's' : ''} currently being processed.
                Track your deliveries and stay updated on order status.
              </p>
              <button
                onClick={() => setActivePage && setActivePage('my-orders')}
                className="px-6 py-3 bg-white text-orange-600 rounded-lg hover:bg-orange-50 transition-colors font-semibold flex items-center gap-2"
              >
                Track Orders
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Orders */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('my-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-blue-200" />
          </div>
          <p className="text-blue-100 text-sm font-medium mb-1">Total Orders</p>
          <h3 className="text-4xl font-bold mb-2">{dashboard?.totalOrders || 0}</h3>
          <p className="text-sm text-blue-100">
            All-time orders placed
          </p>
        </div>

        {/* Pending Orders */}
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('my-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Clock className="w-8 h-8" />
            </div>
            {dashboard?.pendingOrders > 0 && (
              <AlertTriangle className="w-6 h-6 text-orange-200 animate-pulse" />
            )}
          </div>
          <p className="text-orange-100 text-sm font-medium mb-1">Pending Orders</p>
          <h3 className="text-4xl font-bold mb-2">{dashboard?.pendingOrders || 0}</h3>
          <p className="text-sm text-orange-100">
            {dashboard?.pendingOrders > 0 ? 'Being processed' : 'No pending orders'}
          </p>
        </div>

        {/* Completed Orders */}
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('my-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-emerald-200" />
          </div>
          <p className="text-emerald-100 text-sm font-medium mb-1">Completed</p>
          <h3 className="text-4xl font-bold mb-2">{dashboard?.completedOrders || 0}</h3>
          <p className="text-sm text-emerald-100">
            Successfully delivered
          </p>
        </div>

        {/* Total Spent */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('my-orders')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <DollarSign className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-purple-200" />
          </div>
          <p className="text-purple-100 text-sm font-medium mb-1">Total Spent</p>
          <h3 className="text-3xl font-bold mb-2">
            {dashboard?.totalSpent ? parseFloat(dashboard.totalSpent).toLocaleString() : '0'}
            <span className="text-lg ml-1">RWF</span>
          </h3>
          <p className="text-sm text-purple-100">
            Lifetime spending
          </p>
        </div>
      </div>

      {/* Order Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Statistics */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary-600" />
              Order Statistics
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('my-orders')}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1"
            >
              View All
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Completed Progress */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-gray-700 font-medium">Completed Orders</span>
                </div>
                <span className="text-2xl font-bold text-green-600">{dashboard?.completedOrders || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${completedPercent}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{completedPercent}% of total orders</p>
            </div>

            {/* Pending Progress */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                  <span className="text-gray-700 font-medium">Pending Orders</span>
                </div>
                <span className="text-2xl font-bold text-orange-600">{dashboard?.pendingOrders || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-orange-500 to-orange-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${pendingPercent}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{pendingPercent}% of total orders</p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                <p className="text-xs text-blue-700 font-medium mb-2">Avg. Order Value</p>
                <p className="text-2xl font-bold text-blue-600">
                  {totalOrders > 0 
                    ? (parseFloat(dashboard?.totalSpent || 0) / totalOrders).toLocaleString(undefined, {maximumFractionDigits: 0})
                    : '0'
                  }
                  <span className="text-sm ml-1">RWF</span>
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
                <p className="text-xs text-purple-700 font-medium mb-2">Success Rate</p>
                <p className="text-2xl font-bold text-purple-600">
                  {totalOrders > 0 ? completedPercent : '0'}%
                </p>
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
          <div className="space-y-3">
            <button
              onClick={() => setActivePage && setActivePage('new-order')}
              className="w-full flex items-center gap-4 p-4 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all hover:scale-105 transform"
            >
              <div className="w-14 h-14 bg-white bg-opacity-30 rounded-xl flex items-center justify-center flex-shrink-0">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-lg">Place New Order</p>
                <p className="text-sm text-white text-opacity-90">Order roofing sheets now</p>
              </div>
              <ArrowUpRight className="w-6 h-6" />
            </button>

            <button
              onClick={() => setActivePage && setActivePage('my-orders')}
              className="w-full flex items-center gap-4 p-4 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all hover:scale-105 transform"
            >
              <div className="w-14 h-14 bg-white bg-opacity-30 rounded-xl flex items-center justify-center flex-shrink-0">
                <Package className="w-7 h-7" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-lg">My Orders</p>
                <p className="text-sm text-white text-opacity-90">View order history</p>
              </div>
              <ArrowUpRight className="w-6 h-6" />
            </button>

            <button
              onClick={() => setActivePage && setActivePage('my-orders')}
              className="w-full flex items-center gap-4 p-4 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all hover:scale-105 transform"
            >
              <div className="w-14 h-14 bg-white bg-opacity-30 rounded-xl flex items-center justify-center flex-shrink-0">
                <Truck className="w-7 h-7" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold text-lg">Track Deliveries</p>
                <p className="text-sm text-white text-opacity-90">Monitor order status</p>
              </div>
              <ArrowUpRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      {dashboard?.recentOrders && dashboard.recentOrders.length > 0 ? (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <FileText className="w-6 h-6 text-primary-600" />
              Recent Orders
            </h2>
            <button
              onClick={() => setActivePage && setActivePage('my-orders')}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1"
            >
              View All Orders
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {dashboard.recentOrders.slice(0, 5).map((order) => {
              // Determine status styling
              let statusColor = 'bg-gray-100 text-gray-800';
              let Icon = Package;
              let iconBg = 'bg-gray-100 text-gray-600';
              
              if (order.orderStatus === 'DELIVERED') {
                statusColor = 'bg-green-100 text-green-800';
                Icon = CheckCircle;
                iconBg = 'bg-green-100 text-green-600';
              } else if (order.orderStatus === 'CANCELLED') {
                statusColor = 'bg-red-100 text-red-800';
                Icon = AlertTriangle;
                iconBg = 'bg-red-100 text-red-600';
              } else {
                statusColor = 'bg-orange-100 text-orange-800';
                Icon = Clock;
                iconBg = 'bg-orange-100 text-orange-600';
              }
              
              return (
                <div
                  key={order.id}
                  className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors border border-gray-100"
                >
                  <div className={`w-12 h-12 ${iconBg} rounded-full flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-gray-800">{order.orderNumber}</h4>
                        <div className="flex items-center gap-3 mt-1 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Package className="w-3 h-3" />
                            {order.quantity} sheets
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(order.orderDate).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-800 text-lg">
                          {parseFloat(order.totalAmount).toLocaleString()} RWF
                        </p>
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium mt-1 ${statusColor}`}>
                          {order.orderStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
          <div className="w-24 h-24 bg-gradient-to-br from-primary-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="w-12 h-12 text-primary-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2">No orders yet</h3>
          <p className="text-gray-500 text-lg mb-6">Start your first order to get roofing sheets delivered</p>
          <button
            onClick={() => setActivePage && setActivePage('new-order')}
            className="px-8 py-4 bg-gradient-to-r from-primary-600 to-blue-600 text-white rounded-xl hover:from-primary-700 hover:to-blue-700 transition-all font-semibold text-lg flex items-center gap-2 mx-auto"
          >
            <ShoppingCart className="w-5 h-5" />
            Place Your First Order
          </button>
        </div>
      )}

      {/* System Status */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary-600" />
          Account Status
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Account Status</p>
              <p className="text-xs text-green-600">Active</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Order System</p>
              <p className="text-xs text-green-600">Operational</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Delivery Tracking</p>
              <p className="text-xs text-green-600">Available</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;