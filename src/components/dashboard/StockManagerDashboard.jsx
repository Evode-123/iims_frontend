import React, { useState, useEffect } from 'react';
import { 
  Package, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, 
  Clock, FileText, Users, Truck, BarChart3, Activity, 
  ArrowUpRight, ArrowDownRight, Loader, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';

const StockManagerDashboard = ({ setActivePage }) => {
  const { user } = useAuth();
  const { token } = useAuth();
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
      const data = await inventoryApiService.getInventoryStatistics(token);
      setStats(data);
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

  // Helper function to format time ago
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

  // Calculate percentages and trends
  const totalCoils = stats?.totalCoils || 0;
  const availablePercent = totalCoils > 0 ? ((stats?.availableCoils || 0) / totalCoils * 100).toFixed(1) : 0;
  const inUsePercent = totalCoils > 0 ? ((stats?.inUseCoils || 0) / totalCoils * 100).toFixed(1) : 0;
  const depletedPercent = totalCoils > 0 ? ((stats?.depletedCoils || 0) / totalCoils * 100).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user?.firstName || 'Stock Manager'}! 👋
          </h1>
          <p className="text-gray-600 mt-1">Here's what's happening with your inventory today</p>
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

      {/* Alert Banner - Pending Approvals */}
      {stats?.pendingApprovals > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <Clock className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">
                Action Required!
              </h3>
              <p className="text-orange-50 mb-4 text-lg">
                You have <strong className="text-white">{stats.pendingApprovals}</strong> production record{stats.pendingApprovals !== 1 ? 's' : ''} waiting for your approval.
                Please review and verify the finished goods inventory.
              </p>
              <button
                onClick={() => setActivePage && setActivePage('inventory')}
                className="px-6 py-3 bg-white text-orange-600 rounded-lg hover:bg-orange-50 transition-colors font-semibold flex items-center gap-2"
              >
                Review Pending Approvals
                <ArrowUpRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Raw Materials */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('inventory')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Package className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-blue-200" />
          </div>
          <p className="text-blue-100 text-sm font-medium mb-1">Total Coils</p>
          <h3 className="text-4xl font-bold mb-2">{stats?.totalCoils || 0}</h3>
          <div className="flex items-center gap-2 text-sm text-blue-100">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            {stats?.availableCoils || 0} available
          </div>
        </div>

        {/* Stock Entries */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('inventory')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Truck className="w-8 h-8" />
            </div>
            <FileText className="w-6 h-6 text-purple-200" />
          </div>
          <p className="text-purple-100 text-sm font-medium mb-1">Stock Entries</p>
          <h3 className="text-4xl font-bold mb-2">{stats?.totalStockEntries || 0}</h3>
          <p className="text-sm text-purple-100">
            Total deliveries recorded
          </p>
        </div>

        {/* Finished Products */}
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('inventory')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-8 h-8" />
            </div>
            <TrendingUp className="w-6 h-6 text-emerald-200" />
          </div>
          <p className="text-emerald-100 text-sm font-medium mb-1">Finished Sheets</p>
          <h3 className="text-4xl font-bold mb-2">{stats?.totalFinishedProducts || 0}</h3>
          <p className="text-sm text-emerald-100">
            {stats?.totalProductionRecords || 0} production records
          </p>
        </div>

        {/* Pending Approvals */}
        <div className={`bg-gradient-to-br ${stats?.pendingApprovals > 0 ? 'from-orange-500 to-red-500' : 'from-gray-400 to-gray-500'} rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer`}
             onClick={() => setActivePage && setActivePage('inventory')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Clock className="w-8 h-8" />
            </div>
            {stats?.pendingApprovals > 0 ? (
              <AlertTriangle className="w-6 h-6 text-orange-200 animate-pulse" />
            ) : (
              <CheckCircle className="w-6 h-6 text-gray-200" />
            )}
          </div>
          <p className="text-white text-opacity-90 text-sm font-medium mb-1">Pending Approvals</p>
          <h3 className="text-4xl font-bold mb-2">{stats?.pendingApprovals || 0}</h3>
          <p className="text-sm text-white text-opacity-80">
            {stats?.pendingApprovals > 0 ? 'Needs your attention!' : 'All caught up! 🎉'}
          </p>
        </div>
      </div>

      {/* Secondary Metrics - Suppliers */}
      <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Users className="w-10 h-10" />
            </div>
            <div>
              <p className="text-indigo-100 text-sm font-medium mb-1">Total Suppliers</p>
              <h3 className="text-5xl font-bold">{stats?.totalSuppliers || 0}</h3>
            </div>
          </div>
          <button
            onClick={() => setActivePage && setActivePage('suppliers')}
            className="px-6 py-3 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all flex items-center gap-2"
          >
            <span className="font-medium">Manage Suppliers</span>
            <ArrowUpRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Inventory Health Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Raw Materials Status */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary-600" />
              Raw Materials Status
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('inventory')}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1"
            >
              View Details
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Available */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-gray-700 font-medium">Available Coils</span>
                </div>
                <span className="text-2xl font-bold text-green-600">{stats?.availableCoils || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${availablePercent}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{availablePercent}% of total inventory</p>
            </div>

            {/* In Use */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-gray-700 font-medium">In Use</span>
                </div>
                <span className="text-2xl font-bold text-yellow-600">{stats?.inUseCoils || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-yellow-500 to-yellow-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${inUsePercent}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{inUsePercent}% of total inventory</p>
            </div>

            {/* Depleted */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-gray-700 font-medium">Depleted</span>
                </div>
                <span className="text-2xl font-bold text-red-600">{stats?.depletedCoils || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-red-500 to-red-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${depletedPercent}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{depletedPercent}% of total inventory</p>
            </div>
          </div>

          {/* Material Length Available */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Available Material</p>
                <p className="text-3xl font-bold text-primary-600">
                  {parseFloat(stats?.totalAvailableMaterialLength || 0).toFixed(0)}
                  <span className="text-lg text-gray-500 ml-1">meters</span>
                </p>
              </div>
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                <BarChart3 className="w-8 h-8 text-primary-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Production Overview */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <FileText className="w-6 h-6 text-emerald-600" />
              Production Overview
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('inventory')}
              className="text-emerald-600 hover:text-emerald-700 text-sm font-medium flex items-center gap-1"
            >
              View Details
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium mb-2">Total Sheets</p>
              <p className="text-3xl font-bold text-emerald-600">{stats?.totalFinishedProducts || 0}</p>
              <p className="text-xs text-emerald-600 mt-1">Approved & ready</p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
              <p className="text-xs text-blue-700 font-medium mb-2">Productions</p>
              <p className="text-3xl font-bold text-blue-600">{stats?.totalProductionRecords || 0}</p>
              <p className="text-xs text-blue-600 mt-1">Total records</p>
            </div>
          </div>

          {/* Approval Status */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Approved</p>
                  <p className="text-xs text-gray-500">Ready for delivery</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-green-600">
                {(stats?.totalProductionRecords || 0) - (stats?.pendingApprovals || 0)}
              </span>
            </div>

            <div className="flex items-center justify-between p-4 bg-orange-50 rounded-xl border-2 border-orange-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Pending Review</p>
                  <p className="text-xs text-orange-600 font-medium">Needs your approval</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-orange-600">{stats?.pendingApprovals || 0}</span>
            </div>
          </div>

          {/* Action Button */}
          {stats?.pendingApprovals > 0 && (
            <button
              onClick={() => setActivePage && setActivePage('inventory')}
              className="w-full mt-4 px-4 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-all font-semibold flex items-center justify-center gap-2"
            >
              Review {stats.pendingApprovals} Pending Approval{stats.pendingApprovals !== 1 ? 's' : ''}
              <ArrowUpRight className="w-5 h-5" />
            </button>
          )}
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
            onClick={() => setActivePage && setActivePage('inventory')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <Package className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">View Inventory</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('inventory')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <Truck className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Stock Entries</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('inventory')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <CheckCircle className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Approve Production</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('reports')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <FileText className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">View Reports</p>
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
          <span className="text-sm text-gray-500">Last 2 days</span>
        </div>

        {stats?.recentActivities && stats.recentActivities.length > 0 ? (
          <div className="space-y-3">
            {stats.recentActivities.map((activity, index) => {
              // Determine icon and color based on activity type
              let Icon = FileText;
              let colorClass = 'bg-gray-100 text-gray-600';
              
              if (activity.type === 'STOCK_ENTRY') {
                Icon = Truck;
                colorClass = 'bg-blue-100 text-blue-600';
              } else if (activity.type === 'PRODUCTION_APPROVED') {
                Icon = CheckCircle;
                colorClass = 'bg-green-100 text-green-600';
              } else if (activity.type === 'PRODUCTION_PENDING') {
                Icon = Clock;
                colorClass = 'bg-orange-100 text-orange-600';
              }
              
              // Format timestamp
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
                        <Users className="w-3 h-3" />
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
            <p className="text-gray-500">No recent activities in the last 2 days</p>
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
              <p className="text-sm font-medium text-gray-800">Inventory System</p>
              <p className="text-xs text-green-600">Operational</p>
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
              <p className="text-sm font-medium text-gray-800">Data Sync</p>
              <p className="text-xs text-green-600">Up to date</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockManagerDashboard;