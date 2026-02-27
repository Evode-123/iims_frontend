import React, { useState, useEffect } from 'react';
import { 
  DollarSign, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, 
  Clock, FileText, Users, CreditCard, BarChart3, Activity, 
  ArrowUpRight, ArrowDownRight, Loader, RefreshCw, Briefcase,
  Calculator, PieChart, TrendingDown as TrendingDownIcon, Wallet
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';

const AccountantDashboard = ({ setActivePage }) => {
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
      // Get current month date range
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      // Fetch all financial data in parallel
      const [
        receivables,
        payables,
        cashFlowData,
        profitLossData,
        receivablesSummary,
        payablesSummary
      ] = await Promise.all([
        orderApiService.getAllAccountsReceivable(token),
        orderApiService.getAllAccountsPayable(token),
        orderApiService.getCashFlowStatement(token, startOfMonth.toISOString(), endOfMonth.toISOString()),
        orderApiService.getProfitLossStatement(token, startOfMonth.toISOString(), endOfMonth.toISOString()),
        orderApiService.getAccountsReceivableSummary(token),
        orderApiService.getAccountsPayableSummary(token)
      ]);

      // Calculate statistics
      const unpaidReceivables = receivables.filter(ar => 
        ar.status === 'PENDING' || ar.status === 'OVERDUE' || ar.status === 'PARTIAL_PAID'
      );
      const overdueReceivables = receivables.filter(ar => ar.status === 'OVERDUE');
      
      const unpaidPayables = payables.filter(ap => 
        ap.status === 'PENDING' || ap.status === 'OVERDUE' || ap.status === 'PARTIAL_PAID'
      );
      const overduePayables = payables.filter(ap => ap.status === 'OVERDUE');

      const totalReceivablesAmount = unpaidReceivables.reduce((sum, ar) => sum + parseFloat(ar.balanceDue || 0), 0);
      const totalOverdueReceivables = overdueReceivables.reduce((sum, ar) => sum + parseFloat(ar.balanceDue || 0), 0);
      
      const totalPayablesAmount = unpaidPayables.reduce((sum, ap) => sum + parseFloat(ap.balanceDue || 0), 0);
      const totalOverduePayables = overduePayables.reduce((sum, ap) => sum + parseFloat(ap.balanceDue || 0), 0);

      // Get recent activities
      const recentActivities = [];
      
      // Add recent receivable payments
      receivables.slice(0, 5).forEach(ar => {
        if (ar.paymentHistory && ar.paymentHistory.length > 0) {
          const lastPayment = ar.paymentHistory[ar.paymentHistory.length - 1];
          recentActivities.push({
            type: 'RECEIVABLE_PAYMENT',
            title: 'Payment Received',
            description: `${ar.customerName} paid ${formatCurrency(lastPayment.amountPaid)} RWF`,
            performedBy: lastPayment.recordedBy || 'System',
            timestamp: lastPayment.paymentDate
          });
        }
      });

      // Add recent payable payments
      payables.slice(0, 5).forEach(ap => {
        if (ap.paymentHistory && ap.paymentHistory.length > 0) {
          const lastPayment = ap.paymentHistory[ap.paymentHistory.length - 1];
          recentActivities.push({
            type: 'PAYABLE_PAYMENT',
            title: 'Payment Made',
            description: `Paid ${formatCurrency(lastPayment.amountPaid)} RWF to ${ap.vendorName}`,
            performedBy: lastPayment.recordedBy || 'System',
            timestamp: lastPayment.paymentDate
          });
        }
      });

      // Sort by most recent
      recentActivities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      setStats({
        // Receivables
        totalReceivables: totalReceivablesAmount,
        unpaidReceivablesCount: unpaidReceivables.length,
        overdueReceivablesCount: overdueReceivables.length,
        totalOverdueReceivables,
        receivablesSummary,

        // Payables
        totalPayables: totalPayablesAmount,
        unpaidPayablesCount: unpaidPayables.length,
        overduePayablesCount: overduePayables.length,
        totalOverduePayables,
        payablesSummary,

        // Cash Flow
        cashPosition: cashFlowData.endingCashBalance,
        netCashFlow: cashFlowData.netCashFlow,
        totalInflow: cashFlowData.cashInflows.totalCashInflow,
        totalOutflow: cashFlowData.cashOutflows.totalCashOutflow,

        // Profit & Loss
        netProfit: profitLossData.netProfit,
        netProfitMargin: profitLossData.netProfitMargin,
        totalRevenue: profitLossData.revenue.totalRevenue,
        totalExpenses: profitLossData.costOfGoodsSold.totalCOGS + profitLossData.operatingExpenses.totalOperatingExpenses,
        grossProfit: profitLossData.grossProfit,
        grossProfitMargin: profitLossData.grossProfitMargin,

        // Activities
        recentActivities: recentActivities.slice(0, 8),

        // Alert counts
        criticalAlerts: overdueReceivables.length + overduePayables.length
      });

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchDashboardData(true);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-RW', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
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

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {user?.firstName || 'Accountant'}! 👋
          </h1>
          <p className="text-gray-600 mt-1">Here's your financial overview for today</p>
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

      {/* Critical Alerts Banner */}
      {stats?.criticalAlerts > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-8 h-8 animate-pulse" />
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold mb-2">
                Action Required!
              </h3>
              <p className="text-orange-50 mb-4 text-lg">
                You have <strong className="text-white">{stats.criticalAlerts}</strong> overdue account{stats.criticalAlerts !== 1 ? 's' : ''} that need immediate attention.
                {stats.overdueReceivablesCount > 0 && ` ${stats.overdueReceivablesCount} receivable${stats.overdueReceivablesCount !== 1 ? 's' : ''}`}
                {stats.overdueReceivablesCount > 0 && stats.overduePayablesCount > 0 && ' and'}
                {stats.overduePayablesCount > 0 && ` ${stats.overduePayablesCount} payable${stats.overduePayablesCount !== 1 ? 's' : ''}`}.
              </p>
              <div className="flex flex-wrap gap-3">
                {stats.overdueReceivablesCount > 0 && (
                  <button
                    onClick={() => setActivePage && setActivePage('accountant')}
                    className="px-6 py-3 bg-white text-orange-600 rounded-lg hover:bg-orange-50 transition-colors font-semibold flex items-center gap-2"
                  >
                    Review Receivables
                    <ArrowUpRight className="w-5 h-5" />
                  </button>
                )}
                {stats.overduePayablesCount > 0 && (
                  <button
                    onClick={() => setActivePage && setActivePage('accounts-payable')}
                    className="px-6 py-3 bg-white text-orange-600 rounded-lg hover:bg-orange-50 transition-colors font-semibold flex items-center gap-2"
                  >
                    Review Payables
                    <ArrowUpRight className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Key Financial Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Net Profit */}
        <div className={`bg-gradient-to-br ${stats?.netProfit >= 0 ? 'from-emerald-500 to-emerald-600' : 'from-red-500 to-red-600'} rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer`}
             onClick={() => setActivePage && setActivePage('profit-loss')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              {stats?.netProfit >= 0 ? (
                <TrendingUp className="w-8 h-8" />
              ) : (
                <TrendingDown className="w-8 h-8" />
              )}
            </div>
            <Calculator className="w-6 h-6 text-white text-opacity-70" />
          </div>
          <p className="text-white text-opacity-90 text-sm font-medium mb-1">Net Profit (MTD)</p>
          <h3 className="text-4xl font-bold mb-2">
            {stats?.netProfit >= 0 ? '+' : ''}{formatCurrency(stats?.netProfit || 0)}
          </h3>
          <div className="flex items-center gap-2 text-sm text-white text-opacity-80">
            <span>Margin: {(stats?.netProfitMargin || 0).toFixed(1)}%</span>
          </div>
        </div>

        {/* Cash Position */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('cash-flow')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <CreditCard className="w-8 h-8" />
            </div>
            {stats?.netCashFlow >= 0 ? (
              <TrendingUp className="w-6 h-6 text-blue-200" />
            ) : (
              <TrendingDown className="w-6 h-6 text-blue-200" />
            )}
          </div>
          <p className="text-blue-100 text-sm font-medium mb-1">Cash Position</p>
          <h3 className="text-4xl font-bold mb-2">{formatCurrency(stats?.cashPosition || 0)}</h3>
          <div className="flex items-center gap-2 text-sm text-blue-100">
            <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
            {stats?.netCashFlow >= 0 ? '+' : ''}{formatCurrency(stats?.netCashFlow || 0)} this month
          </div>
        </div>

        {/* Accounts Receivable */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('accountant')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Users className="w-8 h-8" />
            </div>
            {stats?.overdueReceivablesCount > 0 ? (
              <AlertTriangle className="w-6 h-6 text-purple-200 animate-pulse" />
            ) : (
              <CheckCircle className="w-6 h-6 text-purple-200" />
            )}
          </div>
          <p className="text-purple-100 text-sm font-medium mb-1">Accounts Receivable</p>
          <h3 className="text-4xl font-bold mb-2">{formatCurrency(stats?.totalReceivables || 0)}</h3>
          <p className="text-sm text-purple-100">
            {stats?.unpaidReceivablesCount || 0} unpaid • {stats?.overdueReceivablesCount || 0} overdue
          </p>
        </div>

        {/* Accounts Payable */}
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-transform cursor-pointer"
             onClick={() => setActivePage && setActivePage('accounts-payable')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <Briefcase className="w-8 h-8" />
            </div>
            {stats?.overduePayablesCount > 0 ? (
              <AlertTriangle className="w-6 h-6 text-amber-200 animate-pulse" />
            ) : (
              <CheckCircle className="w-6 h-6 text-amber-200" />
            )}
          </div>
          <p className="text-amber-100 text-sm font-medium mb-1">Accounts Payable</p>
          <h3 className="text-4xl font-bold mb-2">{formatCurrency(stats?.totalPayables || 0)}</h3>
          <p className="text-sm text-amber-100">
            {stats?.unpaidPayablesCount || 0} unpaid • {stats?.overduePayablesCount || 0} overdue
          </p>
        </div>
      </div>

      {/* Revenue vs Expenses */}
      <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-10 h-10" />
            </div>
            <div>
              <p className="text-indigo-100 text-sm font-medium mb-1">Revenue vs Expenses (MTD)</p>
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-xs text-indigo-200">Revenue</p>
                  <h3 className="text-3xl font-bold">{formatCurrency(stats?.totalRevenue || 0)}</h3>
                </div>
                <div>
                  <p className="text-xs text-indigo-200">Expenses</p>
                  <h3 className="text-3xl font-bold">{formatCurrency(stats?.totalExpenses || 0)}</h3>
                </div>
              </div>
            </div>
          </div>
          <button
            onClick={() => setActivePage && setActivePage('profit-loss')}
            className="px-6 py-3 bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl transition-all flex items-center gap-2"
          >
            <span className="font-medium">View P&L</span>
            <ArrowUpRight className="w-5 h-5" />
          </button>
        </div>
        
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-indigo-100">
            <span>Revenue</span>
            <span>100%</span>
          </div>
          <div className="w-full bg-white bg-opacity-20 rounded-full h-3 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-400 to-emerald-500 h-3 rounded-full" style={{ width: '100%' }}></div>
          </div>
          <div className="flex justify-between text-sm text-indigo-100">
            <span>Expenses</span>
            <span>{stats?.totalRevenue > 0 ? ((stats?.totalExpenses / stats?.totalRevenue) * 100).toFixed(1) : 0}%</span>
          </div>
          <div className="w-full bg-white bg-opacity-20 rounded-full h-3 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-red-400 to-red-500 h-3 rounded-full transition-all duration-500" 
              style={{ width: `${stats?.totalRevenue > 0 ? Math.min(100, (stats?.totalExpenses / stats?.totalRevenue) * 100) : 0}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Financial Health Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cash Flow Summary */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Activity className="w-6 h-6 text-blue-600" />
              Cash Flow (This Month)
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('cash-flow')}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1"
            >
              View Details
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Cash Inflows */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-gray-700 font-medium">Cash Inflows</span>
                </div>
                <span className="text-2xl font-bold text-green-600">+{formatCurrency(stats?.totalInflow || 0)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500" style={{ width: '100%' }}></div>
              </div>
            </div>

            {/* Cash Outflows */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-gray-700 font-medium">Cash Outflows</span>
                </div>
                <span className="text-2xl font-bold text-red-600">-{formatCurrency(stats?.totalOutflow || 0)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-red-500 to-red-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${stats?.totalInflow > 0 ? Math.min(100, (stats?.totalOutflow / stats?.totalInflow) * 100) : 0}%` }}
                ></div>
              </div>
            </div>

            {/* Net Cash Flow */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Net Cash Flow</p>
                  <p className={`text-3xl font-bold ${stats?.netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stats?.netCashFlow >= 0 ? '+' : ''}{formatCurrency(stats?.netCashFlow || 0)}
                  </p>
                </div>
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  {stats?.netCashFlow >= 0 ? (
                    <TrendingUp className="w-8 h-8 text-blue-600" />
                  ) : (
                    <TrendingDown className="w-8 h-8 text-red-600" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Profitability Summary */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <PieChart className="w-6 h-6 text-emerald-600" />
              Profitability (This Month)
            </h3>
            <button 
              onClick={() => setActivePage && setActivePage('profit-loss')}
              className="text-emerald-600 hover:text-emerald-700 text-sm font-medium flex items-center gap-1"
            >
              View Details
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
              <p className="text-xs text-emerald-700 font-medium mb-2">Gross Profit</p>
              <p className="text-3xl font-bold text-emerald-600">{formatCurrency(stats?.grossProfit || 0)}</p>
              <p className="text-xs text-emerald-600 mt-1">Margin: {(stats?.grossProfitMargin || 0).toFixed(1)}%</p>
            </div>
            <div className={`bg-gradient-to-br ${stats?.netProfit >= 0 ? 'from-green-50 to-green-100 border-green-200' : 'from-red-50 to-red-100 border-red-200'} rounded-xl p-4 border`}>
              <p className={`text-xs font-medium mb-2 ${stats?.netProfit >= 0 ? 'text-green-700' : 'text-red-700'}`}>Net Profit</p>
              <p className={`text-3xl font-bold ${stats?.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(stats?.netProfit || 0)}
              </p>
              <p className={`text-xs mt-1 ${stats?.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>Margin: {(stats?.netProfitMargin || 0).toFixed(1)}%</p>
            </div>
          </div>

          {/* Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl border border-green-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Total Revenue</p>
                  <p className="text-xs text-gray-600">All income sources</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-green-600">
                {formatCurrency(stats?.totalRevenue || 0)}
              </span>
            </div>

            <div className="flex items-center justify-between p-4 bg-red-50 rounded-xl border border-red-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                  <TrendingDownIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Total Expenses</p>
                  <p className="text-xs text-gray-600">All costs</p>
                </div>
              </div>
              <span className="text-2xl font-bold text-red-600">
                {formatCurrency(stats?.totalExpenses || 0)}
              </span>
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
            onClick={() => setActivePage && setActivePage('accountant')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <Users className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Receivables</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('accounts-payable')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <Briefcase className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Payables</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('cash-flow')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <CreditCard className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">Cash Flow</p>
          </button>
          <button 
            onClick={() => setActivePage && setActivePage('profit-loss')}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 backdrop-blur-sm rounded-xl p-4 text-center transition-all hover:scale-105 transform"
          >
            <FileText className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm font-medium">P&L Statement</p>
          </button>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary-600" />
            Recent Financial Activity
          </h3>
          <span className="text-sm text-gray-500">Last 24 hours</span>
        </div>

        {stats?.recentActivities && stats.recentActivities.length > 0 ? (
          <div className="space-y-3">
            {stats.recentActivities.map((activity, index) => {
              let Icon = FileText;
              let colorClass = 'bg-gray-100 text-gray-600';
              
              if (activity.type === 'RECEIVABLE_PAYMENT') {
                Icon = DollarSign;
                colorClass = 'bg-green-100 text-green-600';
              } else if (activity.type === 'PAYABLE_PAYMENT') {
                Icon = CreditCard;
                colorClass = 'bg-blue-100 text-blue-600';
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
            <p className="text-gray-500">No recent financial activities in the last 24 hours</p>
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
              <p className="text-sm font-medium text-gray-800">Financial Tracking</p>
              <p className="text-xs text-green-600">Operational</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-sm font-medium text-gray-800">Payment Processing</p>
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

export default AccountantDashboard;