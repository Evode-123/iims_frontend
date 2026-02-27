import React, { useState } from 'react';
import { 
  TrendingUp, TrendingDown, AlertTriangle, Users, DollarSign, 
  Package, Activity, Loader, RefreshCw, Calendar, Target,
  Clock, Zap, AlertCircle, CheckCircle, XCircle, Phone,
  Mail, Award, BarChart3, Info, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PredictiveAnalyticsPage = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('churn');
  const [analyticsData, setAnalyticsData] = useState({
    churnRisks: null,
    paymentDefaults: null,
    stockoutRisk: null,
    demandForecast: null
  });
  const [error, setError] = useState('');
  const [forecastDays, setForecastDays] = useState(30);

  const fetchChurnPrediction = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8080/api/analytics/predict-churn', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch churn predictions');
      const data = await response.json();
      setAnalyticsData(prev => ({ ...prev, churnRisks: data }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentDefaults = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8080/api/analytics/predict-defaults', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch default predictions');
      const data = await response.json();
      setAnalyticsData(prev => ({ ...prev, paymentDefaults: data }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchStockoutRisk = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8080/api/analytics/predict-stockout', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch stockout predictions');
      const data = await response.json();
      setAnalyticsData(prev => ({ ...prev, stockoutRisk: data }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDemandForecast = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:8080/api/analytics/forecast-demand?days=${forecastDays}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch demand forecast');
      const data = await response.json();
      setAnalyticsData(prev => ({ ...prev, demandForecast: data }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllAnalytics = async () => {
    await Promise.all([
      fetchChurnPrediction(),
      fetchPaymentDefaults(),
      fetchStockoutRisk(),
      fetchDemandForecast()
    ]);
  };

  const getRiskColor = (level) => {
    switch (level?.toUpperCase()) {
      case 'CRITICAL': return 'text-red-700 bg-red-100';
      case 'HIGH': return 'text-orange-700 bg-orange-100';
      case 'MEDIUM': return 'text-yellow-700 bg-yellow-100';
      case 'LOW': return 'text-green-700 bg-green-100';
      default: return 'text-gray-700 bg-gray-100';
    }
  };

  const getRiskIcon = (level) => {
    switch (level?.toUpperCase()) {
      case 'CRITICAL': return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'HIGH': return <AlertCircle className="w-5 h-5 text-orange-600" />;
      case 'MEDIUM': return <Info className="w-5 h-5 text-yellow-600" />;
      case 'LOW': return <CheckCircle className="w-5 h-5 text-green-600" />;
      default: return <Info className="w-5 h-5 text-gray-600" />;
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const renderChurnAnalysis = () => {
    if (!analyticsData.churnRisks) {
      return (
        <div className="text-center py-12">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">No churn prediction data loaded</p>
          <button
            onClick={fetchChurnPrediction}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
            Load Predictions
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg border border-red-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-red-700 font-medium">At Risk Customers</span>
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-3xl font-bold text-red-800">{analyticsData.churnRisks.length}</p>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-orange-700 font-medium">Critical Risk</span>
              <Target className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-3xl font-bold text-orange-800">
              {analyticsData.churnRisks.filter(r => r.riskLevel === 'CRITICAL').length}
            </p>
          </div>

          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-lg border border-yellow-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-yellow-700 font-medium">High Risk</span>
              <TrendingDown className="w-5 h-5 text-yellow-600" />
            </div>
            <p className="text-3xl font-bold text-yellow-800">
              {analyticsData.churnRisks.filter(r => r.riskLevel === 'HIGH').length}
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-purple-700 font-medium">Revenue at Risk</span>
              <DollarSign className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-purple-800">
              {formatCurrency(analyticsData.churnRisks.reduce((sum, r) => sum + (r.potentialRevenueLoss || 0), 0))}
            </p>
          </div>
        </div>

        {/* Customer Risk List */}
        <div className="space-y-4">
          {analyticsData.churnRisks.map((customer, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold text-gray-800">{customer.customerName}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${getRiskColor(customer.riskLevel)}`}>
                      {customer.riskLevel}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                      Score: {customer.riskScore}/100
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Phone className="w-4 h-4" />
                      {customer.customerPhone}
                    </span>
                    {customer.customerEmail && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-4 h-4" />
                        {customer.customerEmail}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Churn Probability</p>
                  <p className="text-2xl font-bold text-red-600">{(customer.churnProbability * 100).toFixed(1)}%</p>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Total Revenue</p>
                  <p className="text-lg font-bold text-gray-800">{formatCurrency(customer.totalRevenue)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Revenue at Risk</p>
                  <p className="text-lg font-bold text-red-600">{formatCurrency(customer.potentialRevenueLoss)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Days Since Order</p>
                  <p className="text-lg font-bold text-orange-600">{customer.daysSinceLastOrder} days</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Est. Days to Churn</p>
                  <p className="text-lg font-bold text-purple-600">{customer.estimatedDaysUntilChurn} days</p>
                </div>
              </div>

              {/* Reasons */}
              {customer.reasons && customer.reasons.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Risk Factors
                  </h4>
                  <div className="space-y-1">
                    {customer.reasons.map((reason, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                        <ChevronRight className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                        <span>{reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {customer.recommendations && customer.recommendations.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Recommended Actions
                  </h4>
                  <div className="space-y-1">
                    {customer.recommendations.slice(0, 3).map((rec, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                        <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Retention Offers */}
              {customer.retentionOffers && customer.retentionOffers.length > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <h4 className="text-sm font-semibold text-green-800 mb-2">Suggested Retention Offers</h4>
                  <div className="flex flex-wrap gap-2">
                    {customer.retentionOffers.map((offer, idx) => (
                      <span key={idx} className="px-3 py-1 bg-white border border-green-300 rounded-full text-xs text-green-700">
                        {offer}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderPaymentDefaults = () => {
    if (!analyticsData.paymentDefaults) {
      return (
        <div className="text-center py-12">
          <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">No payment default predictions loaded</p>
          <button
            onClick={fetchPaymentDefaults}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
            Load Predictions
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg border border-red-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-red-700 font-medium">At-Risk Invoices</span>
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-3xl font-bold text-red-800">{analyticsData.paymentDefaults.length}</p>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-orange-700 font-medium">Total at Risk</span>
              <DollarSign className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-2xl font-bold text-orange-800">
              {formatCurrency(analyticsData.paymentDefaults.reduce((sum, r) => sum + (r.amountDue || 0), 0))}
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-purple-700 font-medium">Expected Recovery</span>
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-purple-800">
              {formatCurrency(analyticsData.paymentDefaults.reduce((sum, r) => sum + (r.estimatedRecoveryAmount || 0), 0))}
            </p>
          </div>

          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-lg border border-yellow-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-yellow-700 font-medium">Avg Default Risk</span>
              <BarChart3 className="w-5 h-5 text-yellow-600" />
            </div>
            <p className="text-3xl font-bold text-yellow-800">
              {(analyticsData.paymentDefaults.reduce((sum, r) => sum + r.defaultRiskScore, 0) / analyticsData.paymentDefaults.length).toFixed(0)}%
            </p>
          </div>
        </div>

        {/* Invoice Risk List */}
        <div className="space-y-4">
          {analyticsData.paymentDefaults.map((invoice, index) => (
            <div key={index} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold text-gray-800">{invoice.customerName}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${getRiskColor(invoice.riskLevel)}`}>
                      {invoice.riskLevel}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                      Risk: {invoice.defaultRiskScore}/100
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span>Account: {invoice.accountNumber}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {invoice.daysOverdue} days overdue
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Amount Due</p>
                  <p className="text-2xl font-bold text-red-600">{formatCurrency(invoice.amountDue)}</p>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-xs text-gray-600 mb-1">Default Probability</p>
                  <p className="text-lg font-bold text-red-600">{(invoice.defaultProbability * 100).toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Expected Recovery</p>
                  <p className="text-lg font-bold text-green-600">{formatCurrency(invoice.estimatedRecoveryAmount)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Customer Debt</p>
                  <p className="text-lg font-bold text-orange-600">{formatCurrency(invoice.totalCustomerDebt)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 mb-1">Payment History</p>
                  <p className="text-lg font-bold text-purple-600">{invoice.customerPaymentHistory}</p>
                </div>
              </div>

              {/* Actions */}
              {invoice.actions && invoice.actions.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <h4 className="text-sm font-semibold text-blue-800 mb-2">Recommended Actions</h4>
                  <div className="space-y-1">
                    {invoice.actions.slice(0, 3).map((action, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm text-blue-700">
                        <Zap className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <span>{action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderStockoutRisk = () => {
    if (!analyticsData.stockoutRisk) {
      return (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">No stockout risk data loaded</p>
          <button
            onClick={fetchStockoutRisk}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
            Load Predictions
          </button>
        </div>
      );
    }

    const data = analyticsData.stockoutRisk;

    return (
      <div className="space-y-6">
        {/* Risk Overview */}
        <div className="bg-gradient-to-r from-red-600 to-orange-600 text-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-bold mb-2">Stockout Risk Assessment</h3>
              <p className="text-red-100">Current inventory status and predictions</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-red-100">Risk Level</p>
              <p className="text-4xl font-bold">{data.riskLevel}</p>
              <p className="text-sm text-red-100 mt-1">Score: {data.riskScore}/100</p>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-700 font-medium mb-1">Current Stock</p>
            <p className="text-2xl font-bold text-blue-800">{data.currentStockLevel?.toFixed(2)}m</p>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
            <p className="text-sm text-orange-700 font-medium mb-1">Days Until Stockout</p>
            <p className="text-2xl font-bold text-orange-800">{data.daysUntilStockout} days</p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
            <p className="text-sm text-purple-700 font-medium mb-1">Stockout Date</p>
            <p className="text-lg font-bold text-purple-800">{formatDate(data.estimatedStockoutDate)}</p>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg border border-red-200">
            <p className="text-sm text-red-700 font-medium mb-1">Stockout Probability</p>
            <p className="text-2xl font-bold text-red-800">{(data.stockoutProbability * 100).toFixed(1)}%</p>
          </div>
        </div>

        {/* Consumption Patterns */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-bold text-gray-800 mb-4">Consumption Analysis</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Daily Average</p>
              <p className="text-xl font-bold text-gray-800">{data.averageDailyConsumption?.toFixed(2)}m</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Last 7 Days</p>
              <p className="text-xl font-bold text-gray-800">{data.last7DaysConsumption?.toFixed(2)}m</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Trend</p>
              <p className={`text-xl font-bold ${data.consumptionTrend > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {data.consumptionTrend > 0 ? '+' : ''}{data.consumptionTrend?.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        {/* Material-Specific Risks */}
        {data.affectedProducts && data.affectedProducts.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="text-lg font-bold text-gray-800 mb-4">Material-Specific Risks</h4>
            <div className="space-y-3">
              {data.affectedProducts.map((material, idx) => (
                <div key={idx} className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-semibold text-gray-800">
                        {material.color} - {material.width}cm - {material.type} - BG{material.bg}
                      </p>
                      <p className="text-sm text-gray-600">
                        Stock: {material.currentStock?.toFixed(2)}m | {material.daysUntilDepletion} days remaining
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${getRiskColor(material.riskLevel)}`}>
                      {material.riskLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {data.recommendations && data.recommendations.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h4 className="text-lg font-bold text-yellow-800 mb-4">Recommended Actions</h4>
            <div className="space-y-2">
              {data.recommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-yellow-700">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Procurement Recommendations */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-bold text-gray-800 mb-4">Procurement Plan</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-green-700 mb-1">Recommended Order</p>
              <p className="text-xl font-bold text-green-800">{data.recommendedNumberOfCoils} coils</p>
              <p className="text-sm text-green-600">{data.recommendedOrderQuantity?.toFixed(2)}m</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-700 mb-1">Order By</p>
              <p className="text-xl font-bold text-blue-800">{formatDate(data.recommendedOrderDate)}</p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <p className="text-sm text-purple-700 mb-1">Estimated Cost</p>
              <p className="text-xl font-bold text-purple-800">{formatCurrency(data.estimatedProcurementCost)}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderDemandForecast = () => {
    if (!analyticsData.demandForecast) {
      return (
        <div className="text-center py-12">
          <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">No demand forecast loaded</p>
          <div className="flex items-center justify-center gap-4 mb-4">
            <label className="text-sm font-medium text-gray-700">Forecast Days:</label>
            <input
              type="number"
              value={forecastDays}
              onChange={(e) => setForecastDays(Math.max(1, Math.min(90, parseInt(e.target.value) || 30)))}
              className="px-4 py-2 border border-gray-300 rounded-lg w-24"
              min="1"
              max="90"
            />
          </div>
          <button
            onClick={fetchDemandForecast}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
            Load Forecast
          </button>
        </div>
      );
    }

    const data = analyticsData.demandForecast;

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-700 font-medium mb-1">Predicted Orders</p>
            <p className="text-3xl font-bold text-blue-800">{data.predictedTotalOrders}</p>
            <p className="text-xs text-blue-600 mt-1">Over {data.forecastDays} days</p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
            <p className="text-sm text-green-700 font-medium mb-1">Sheets Needed</p>
            <p className="text-3xl font-bold text-green-800">{data.predictedSheetsNeeded}</p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
            <p className="text-sm text-purple-700 font-medium mb-1">Expected Revenue</p>
            <p className="text-2xl font-bold text-purple-800">{formatCurrency(data.predictedRevenue)}</p>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
            <p className="text-sm text-orange-700 font-medium mb-1">Confidence Level</p>
            <p className="text-3xl font-bold text-orange-800">{(data.confidenceLevel * 100).toFixed(0)}%</p>
          </div>
        </div>

        {/* Trend Analysis */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-bold text-gray-800 mb-4">Demand Trend</h4>
          <div className="flex items-center gap-6">
            <div className="flex-1 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Trend Direction</p>
              <p className="text-xl font-bold text-gray-800">{data.demandTrend}</p>
            </div>
            <div className="flex-1 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Growth Rate</p>
              <p className={`text-xl font-bold ${data.growthRate >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {data.growthRate > 0 ? '+' : ''}{data.growthRate?.toFixed(1)}%
              </p>
            </div>
            <div className="flex-1 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Seasonal Pattern</p>
              <p className="text-xl font-bold text-gray-800">{data.seasonalPattern}</p>
            </div>
          </div>
        </div>

        {/* Daily Forecasts */}
        {data.dailyForecasts && data.dailyForecasts.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="text-lg font-bold text-gray-800 mb-4">Daily Forecast</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Day</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Orders</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Sheets</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Revenue</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.dailyForecasts.slice(0, 10).map((day, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-800">{formatDate(day.date)}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{day.dayOfWeek}</td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-gray-800">{day.predictedOrders}</td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-gray-800">{day.predictedSheets}</td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-gray-800">{formatCurrency(day.predictedRevenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Recommendations */}
        {data.productionRecommendations && data.productionRecommendations.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h4 className="text-lg font-bold text-blue-800 mb-4">Production Recommendations</h4>
            <div className="space-y-2">
              {data.productionRecommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-blue-700">
                  <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const tabs = [
    { id: 'churn', label: 'Customer Churn', icon: <Users className="w-4 h-4" />, count: analyticsData.churnRisks?.length },
    { id: 'defaults', label: 'Payment Defaults', icon: <DollarSign className="w-4 h-4" />, count: analyticsData.paymentDefaults?.length },
    { id: 'stockout', label: 'Stockout Risk', icon: <Package className="w-4 h-4" /> },
    { id: 'demand', label: 'Demand Forecast', icon: <TrendingUp className="w-4 h-4" /> }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Predictive Analytics</h1>
          <p className="text-gray-600 mt-1">AI-powered insights for proactive decision making</p>
        </div>
        <button
          onClick={fetchAllAnalytics}
          disabled={loading}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 flex items-center gap-2 shadow-lg"
        >
          {loading ? <Loader className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
          Refresh All
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white border border-gray-200 rounded-lg p-2 shadow-sm">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.icon}
              <span className="font-medium">{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeTab === tab.id ? 'bg-blue-500' : 'bg-gray-200 text-gray-700'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
        {activeTab === 'churn' && renderChurnAnalysis()}
        {activeTab === 'defaults' && renderPaymentDefaults()}
        {activeTab === 'stockout' && renderStockoutRisk()}
        {activeTab === 'demand' && renderDemandForecast()}
      </div>
    </div>
  );
};

export default PredictiveAnalyticsPage;