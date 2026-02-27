import React, { useState, useRef } from 'react';
import { 
  TrendingUp, TrendingDown, Calendar, AlertTriangle, 
  CheckCircle, Package, BarChart3, Loader, X, Download,
  Clock, ArrowUp, ArrowDown, Minus, Activity
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import html2pdf from 'html2pdf.js';

const InventoryForecast = () => {
  const { token } = useAuth();
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [daysAhead, setDaysAhead] = useState(30);
  
  const reportRef = useRef(null);

  const fetchForecast = async () => {
    setLoading(true);
    setError('');
    try {
      const forecast = await inventoryApiService.getInventoryForecast(token, daysAhead);
      setForecastData(forecast);
    } catch (err) {
      setError('Failed to generate forecast: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = async () => {
    if (!forecastData || !reportRef.current) return;
    
    setGenerating(true);
    
    try {
      const element = reportRef.current;
      
      const opt = {
        margin: [10, 10, 10, 10],
        filename: `Inventory_Forecast_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2,
          useCORS: true,
          logging: false
        },
        jsPDF: { 
          unit: 'mm', 
          format: 'a4', 
          orientation: 'portrait' 
        }
      };

      await html2pdf().set(opt).from(element).save();
    } catch (err) {
      setError('Failed to generate PDF: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'INCREASING':
        return <ArrowUp className="w-4 h-4 text-red-600" />;
      case 'DECREASING':
        return <ArrowDown className="w-4 h-4 text-green-600" />;
      case 'STABLE':
        return <Minus className="w-4 h-4 text-blue-600" />;
      default:
        return null;
    }
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'CRITICAL':
        return 'bg-red-50 border-red-500 text-red-900';
      case 'HIGH':
        return 'bg-orange-50 border-orange-500 text-orange-900';
      case 'MEDIUM':
        return 'bg-yellow-50 border-yellow-500 text-yellow-900';
      case 'LOW':
        return 'bg-blue-50 border-blue-500 text-blue-900';
      default:
        return 'bg-gray-50 border-gray-500 text-gray-900';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Inventory Forecast</h1>
          <p className="text-gray-600 mt-1">AI-powered inventory predictions and recommendations</p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <span className="break-words flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0 touch-manipulation">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Forecast Configuration */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Forecast Settings</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Forecast Period (Days)
            </label>
            <select
              value={daysAhead}
              onChange={(e) => setDaysAhead(parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              disabled={loading}
            >
              <option value="7">7 Days</option>
              <option value="30">30 Days</option>
              <option value="60">60 Days</option>
              <option value="90">90 Days</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-end gap-2">
            <button
              onClick={fetchForecast}
              disabled={loading}
              className="flex-1 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Generating Forecast...
                </>
              ) : (
                <>
                  <BarChart3 className="w-5 h-5" />
                  Generate Forecast
                </>
              )}
            </button>
            
            {forecastData && (
              <button
                onClick={generatePDF}
                disabled={generating}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                title="Download PDF"
              >
                {generating ? (
                  <Loader className="w-5 h-5 animate-spin" />
                ) : (
                  <Download className="w-5 h-5" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Forecast Results */}
      {forecastData && (
        <div ref={reportRef} className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-8">
          {/* Header */}
          <div className="border-b border-gray-200 pb-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  🔮 Inventory Forecast Dashboard
                </h2>
                <p className="text-gray-600">TD Metal Sheet Industries</p>
              </div>
              <div className="text-right text-sm text-gray-600">
                <p>Generated: {formatDateTime(forecastData.forecastGeneratedAt)}</p>
                <p>By: {forecastData.generatedBy}</p>
              </div>
            </div>
            
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-primary-800">
                <span className="font-semibold">Forecast Period:</span>{' '}
                {daysAhead} days ahead
              </p>
            </div>
          </div>

          {/* Material Consumption Forecast */}
          {forecastData.materialForecast && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Package className="w-6 h-6 text-primary-600" />
                📦 Raw Materials Forecast
              </h3>
              
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3 border border-blue-200">
                  <p className="text-xs text-blue-700 font-medium mb-1 whitespace-nowrap">Current Stock</p>
                  <p className="text-2xl lg:text-3xl font-bold text-blue-900 break-words">
                    {parseFloat(forecastData.materialForecast.currentStockLevel).toFixed(0)}m
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-3 border border-purple-200">
                  <p className="text-xs text-purple-700 font-medium mb-1 whitespace-nowrap">Daily Usage</p>
                  <p className="text-2xl lg:text-3xl font-bold text-purple-900 break-words">
                    {parseFloat(forecastData.materialForecast.averageDailyConsumption).toFixed(1)}m/day
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    {getTrendIcon(forecastData.materialForecast.trendDirection)}
                    <span className="text-xs font-medium whitespace-nowrap">
                      {forecastData.materialForecast.consumptionGrowthRate?.toFixed(1)}%
                    </span>
                  </div>
                </div>
                
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-3 border border-orange-200">
                  <p className="text-xs text-orange-700 font-medium mb-1 whitespace-nowrap">Stock Lasts</p>
                  <p className="text-2xl lg:text-3xl font-bold text-orange-900">
                    {forecastData.materialForecast.estimatedDaysUntilStockout}
                    <span className="text-base"> days</span>
                  </p>
                  <p className="text-xs text-orange-700 mt-1 truncate" title={formatDate(forecastData.materialForecast.estimatedStockoutDate)}>
                    Until {formatDate(forecastData.materialForecast.estimatedStockoutDate)}
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-3 border border-green-200">
                  <p className="text-xs text-green-700 font-medium mb-1 whitespace-nowrap">Predicted ({daysAhead}d)</p>
                  <p className="text-2xl lg:text-3xl font-bold text-green-900 break-words">
                    {parseFloat(forecastData.materialForecast.predictedConsumptionNextMonth).toFixed(0)}m
                  </p>
                </div>
              </div>

              <div className="mt-4 bg-gray-50 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-gray-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800">
                      Trend: {forecastData.materialForecast.trendDirection}
                    </p>
                    <p className="text-xs text-gray-600 break-words">
                      Consumption is {forecastData.materialForecast.trendDirection.toLowerCase()} by{' '}
                      {forecastData.materialForecast.consumptionGrowthRate?.toFixed(1)}% compared to previous period
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Production Forecast */}
          {forecastData.productionForecast && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-primary-600" />
                🏭 Production Forecast
              </h3>
              
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-3 border border-indigo-200">
                  <p className="text-xs text-indigo-700 font-medium mb-1 whitespace-nowrap">Current Stock</p>
                  <p className="text-2xl lg:text-3xl font-bold text-indigo-900">
                    {forecastData.productionForecast.currentFinishedGoodsStock}
                    <span className="text-sm"> sh</span>
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl p-3 border border-pink-200">
                  <p className="text-xs text-pink-700 font-medium mb-1 whitespace-nowrap">Daily Production</p>
                  <p className="text-2xl lg:text-3xl font-bold text-pink-900 break-words">
                    {forecastData.productionForecast.averageDailyProduction}
                    <span className="text-sm"> sh/day</span>
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-3 border border-teal-200">
                  <p className="text-xs text-teal-700 font-medium mb-1 whitespace-nowrap">Depletes In</p>
                  <p className="text-2xl lg:text-3xl font-bold text-teal-900">
                    {forecastData.productionForecast.estimatedDaysUntilDepletion}
                    <span className="text-base"> days</span>
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-3 border border-emerald-200">
                  <p className="text-xs text-emerald-700 font-medium mb-1 whitespace-nowrap">Predicted ({daysAhead}d)</p>
                  <p className="text-2xl lg:text-3xl font-bold text-emerald-900 break-words">
                    {forecastData.productionForecast.predictedProductionNextMonth}
                    <span className="text-sm"> sh</span>
                  </p>
                </div>
              </div>

              <div className="mt-4 bg-gray-50 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-gray-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800">
                      Demand Trend: {forecastData.productionForecast.demandTrend}
                    </p>
                    <p className="text-xs text-gray-600 break-words">
                      Current market demand is {forecastData.productionForecast.demandTrend.toLowerCase()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Reorder Recommendations */}
          {forecastData.reorderRecommendations && forecastData.reorderRecommendations.length > 0 && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-orange-600" />
                ⚠️ Reorder Recommendations
              </h3>
              
              <div className="space-y-3">
                {forecastData.reorderRecommendations.map((rec, index) => (
                  <div
                    key={index}
                    className={`border-l-4 rounded-lg p-4 ${getUrgencyColor(rec.urgency)}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                            rec.urgency === 'CRITICAL' ? 'bg-red-600 text-white' :
                            rec.urgency === 'HIGH' ? 'bg-orange-600 text-white' :
                            rec.urgency === 'MEDIUM' ? 'bg-yellow-600 text-white' :
                            'bg-blue-600 text-white'
                          }`}>
                            {rec.urgency}
                          </span>
                          <span className="text-xs font-semibold whitespace-nowrap">
                            {rec.itemType === 'COIL' ? '🪙 Raw Material' : '📋 Production'}
                          </span>
                        </div>
                        <h4 className="text-base lg:text-lg font-bold break-words">{rec.specification}</h4>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                      <div>
                        <p className="text-xs opacity-75 mb-1">Recommended Quantity</p>
                        <p className="text-xl lg:text-2xl font-bold">
                          {rec.recommendedQuantity} {rec.itemType === 'COIL' ? 'coils' : 'sheets'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs opacity-75 mb-1">Order By</p>
                        <p className="text-base lg:text-lg font-bold flex items-center gap-1 flex-wrap">
                          <Calendar className="w-4 h-4 flex-shrink-0" />
                          <span className="whitespace-nowrap">{formatDate(rec.recommendedOrderDate)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="bg-white bg-opacity-50 rounded-lg p-3 mb-3">
                      <p className="text-sm break-words">
                        <span className="font-semibold">Reason:</span> {rec.reason}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button className="px-3 py-2 bg-white rounded-lg hover:bg-opacity-90 transition-colors text-xs font-medium flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle className="w-3 h-3" />
                        Mark as Ordered
                      </button>
                      <button className="px-3 py-2 bg-white rounded-lg hover:bg-opacity-90 transition-colors text-xs font-medium flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-3 h-3" />
                        Set Reminder
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seasonal Insights */}
          {forecastData.seasonalInsights && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Calendar className="w-6 h-6 text-primary-600" />
                🌤️ Seasonal Patterns & Trends
              </h3>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                  <div>
                    <p className="text-xs text-blue-700 font-medium mb-1">Current Season</p>
                    <p className="text-xl lg:text-2xl font-bold text-blue-900">{forecastData.seasonalInsights.currentSeason}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-700 font-medium mb-1 whitespace-nowrap">Seasonality Factor</p>
                    <p className="text-xl lg:text-2xl font-bold text-blue-900">
                      {forecastData.seasonalInsights.seasonalityFactor?.toFixed(2)}x
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-700 font-medium mb-1">vs Average</p>
                    <p className="text-xl lg:text-2xl font-bold text-blue-900">
                      {((forecastData.seasonalInsights.seasonalityFactor - 1) * 100).toFixed(0)}%
                    </p>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-3">
                  <p className="text-sm text-blue-900 break-words">
                    <span className="font-semibold">Pattern:</span> {forecastData.seasonalInsights.seasonalPattern}
                  </p>
                </div>
              </div>

              {/* Monthly Patterns */}
              {forecastData.seasonalInsights.monthlyPatterns && (
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h4 className="text-base lg:text-lg font-semibold text-gray-800 mb-3">Monthly Consumption Trends</h4>
                  <div className="space-y-2">
                    {forecastData.seasonalInsights.monthlyPatterns.slice(0, 12).map((pattern, index) => {
                      const maxConsumption = Math.max(
                        ...forecastData.seasonalInsights.monthlyPatterns.map(p => p.averageConsumption || 0)
                      );
                      const percentage = maxConsumption > 0 ? (pattern.averageConsumption / maxConsumption) * 100 : 0;
                      
                      return (
                        <div key={index} className="flex items-center gap-2">
                          <div className="w-12 sm:w-16 text-xs font-medium text-gray-700 flex-shrink-0">
                            {pattern.month.substring(0, 3)}
                          </div>
                          <div className="flex-1 bg-gray-100 rounded-full h-6 sm:h-8 relative overflow-hidden min-w-0">
                            <div
                              className={`h-full rounded-full flex items-center px-2 text-white text-xs font-bold transition-all ${
                                pattern.trend === 'PEAK' ? 'bg-gradient-to-r from-red-500 to-red-600' :
                                pattern.trend === 'AVERAGE' ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
                                'bg-gradient-to-r from-green-500 to-green-600'
                              }`}
                              style={{ width: `${percentage}%`, minWidth: '40px' }}
                            >
                              <span className="whitespace-nowrap text-[10px] sm:text-xs">
                                {pattern.averageConsumption?.toFixed(0)}m
                              </span>
                            </div>
                          </div>
                          <span className={`px-2 py-1 rounded text-[10px] sm:text-xs font-bold whitespace-nowrap flex-shrink-0 ${
                            pattern.trend === 'PEAK' ? 'bg-red-100 text-red-800' :
                            pattern.trend === 'AVERAGE' ? 'bg-blue-100 text-blue-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {pattern.trend}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-xs sm:text-sm text-yellow-900 break-words">
                      <span className="font-semibold">💡 Insight:</span> Plan for increased procurement during peak months 
                      and consider reduced production during low-demand periods to optimize inventory costs.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="border-t border-gray-200 pt-6 text-center text-sm text-gray-500">
            <p>This is a computer-generated forecast from TD Metal Sheet Industries Inventory Management System</p>
            <p className="mt-2">For inquiries, contact: info@tdmetalsheets.com</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !forecastData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-4">No forecast generated yet</p>
          <p className="text-gray-400 text-sm">
            Select a forecast period and click "Generate Forecast" to view AI-powered predictions
          </p>
        </div>
      )}
    </div>
  );
};

export default InventoryForecast;