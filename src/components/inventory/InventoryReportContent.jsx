import React, { useState, useRef } from 'react';
import { 
  FileText, Download, TrendingUp, TrendingDown, 
  AlertCircle, Package, Loader, X, CheckCircle,
  BarChart3, Activity, Truck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import html2pdf from 'html2pdf.js';

const InventoryReportContent = () => {
  const { token, user } = useAuth();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  
  const reportRef = useRef(null);
  
  // Default date range: last 30 days
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate: new Date().toISOString().slice(0, 16)
  });

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const report = await inventoryApiService.getInventoryReport(
        token,
        new Date(dateRange.startDate).toISOString(),
        new Date(dateRange.endDate).toISOString()
      );
      setReportData(report);
    } catch (err) {
      setError('Failed to generate report: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    
    setGenerating(true);
    
    try {
      const element = reportRef.current;
      
      const opt = {
        margin: [10, 10, 10, 10],
        filename: `Inventory_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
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

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <span className="break-words flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0 touch-manipulation">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Date Range Selector & Generate Button */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Report Configuration</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="datetime-local"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="datetime-local"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              disabled={loading}
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              onClick={fetchReport}
              disabled={loading}
              className="flex-1 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-5 h-5" />
                  Generate Report
                </>
              )}
            </button>
            
            {reportData && (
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

      {/* Report Content */}
      {reportData && (
        <div ref={reportRef} className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-8">
          {/* Report Header */}
          <div className="border-b border-gray-200 pb-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  Inventory Management Report
                </h2>
                <p className="text-gray-600">TD Metal Sheet Industries</p>
              </div>
              <div className="text-right text-sm text-gray-600">
                <p>Report Generated: {formatDateTime(reportData.reportGeneratedAt)}</p>
                <p>Generated By: {reportData.generatedBy}</p>
              </div>
            </div>
            
            <div className="bg-primary-50 rounded-lg p-4">
              <p className="text-sm text-primary-800">
                <span className="font-semibold">Report Period:</span>{' '}
                {formatDate(reportData.dateRangeStart)} - {formatDate(reportData.dateRangeEnd)}
              </p>
            </div>
          </div>

          {/* Alerts Section */}
          {reportData.alerts && reportData.alerts.length > 0 && (
            <div className="bg-red-50 border-l-4 border-red-600 p-6 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-red-900 mb-3">⚠️ Alerts</h3>
                  <ul className="space-y-2">
                    {reportData.alerts.map((alert, index) => (
                      <li key={index} className="text-red-800">{alert}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Recommendations Section */}
          {reportData.recommendations && reportData.recommendations.length > 0 && (
            <div className="bg-blue-50 border-l-4 border-blue-600 p-6 rounded-lg">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-blue-900 mb-3">💡 Recommendations</h3>
                  <ul className="space-y-2">
                    {reportData.recommendations.map((rec, index) => (
                      <li key={index} className="text-blue-800">{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Current Stock Level */}
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Package className="w-6 h-6 text-primary-600" />
              Current Stock Level
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                <p className="text-xs text-blue-700 font-medium mb-1">Total Coils</p>
                <p className="text-3xl font-bold text-blue-900">{reportData.totalCoils}</p>
              </div>
              
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                <p className="text-xs text-green-700 font-medium mb-1">Available</p>
                <p className="text-3xl font-bold text-green-900">{reportData.availableCoils}</p>
              </div>
              
              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-4 border border-yellow-200">
                <p className="text-xs text-yellow-700 font-medium mb-1">In Use</p>
                <p className="text-3xl font-bold text-yellow-900">{reportData.inUseCoils}</p>
              </div>
              
              <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
                <p className="text-xs text-red-700 font-medium mb-1">Depleted</p>
                <p className="text-3xl font-bold text-red-900">{reportData.depletedCoils}</p>
              </div>
              
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                <p className="text-xs text-purple-700 font-medium mb-1">Total Available</p>
                <p className="text-2xl font-bold text-purple-900">
                  {parseFloat(reportData.totalAvailableMaterialLength).toFixed(0)}m
                </p>
              </div>
            </div>
          </div>

          {/* Stock Movement History */}
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary-600" />
              Stock Movement History
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-2">Stock Entries in Period</p>
                <p className="text-3xl font-bold text-gray-800">{reportData.stockEntriesInPeriod}</p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-2">Total Coils Received</p>
                <p className="text-3xl font-bold text-gray-800">{reportData.totalCoilsReceivedInPeriod}</p>
              </div>
            </div>

            {reportData.recentStockEntries && reportData.recentStockEntries.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-3">Recent Stock Entries</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Entry Number</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Supplier</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Delivery Date</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Coils</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Driver</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {reportData.recentStockEntries.map((entry, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-800">{entry.entryNumber}</td>
                          <td className="px-4 py-3 text-gray-600">{entry.supplierName}</td>
                          <td className="px-4 py-3 text-gray-600">{formatDate(entry.deliveryDate)}</td>
                          <td className="px-4 py-3 text-gray-600">{entry.numberOfCoils}</td>
                          <td className="px-4 py-3 text-gray-600">{entry.driverName || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Low Stock Items */}
          {reportData.lowStockItems && reportData.lowStockItems.length > 0 && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <TrendingDown className="w-6 h-6 text-orange-600" />
                Low Stock Items ({"<"}20% Remaining)
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-orange-50 border-b border-orange-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-orange-800 uppercase">Coil Number</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-orange-800 uppercase">Specification</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-orange-800 uppercase">Remaining</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-orange-800 uppercase">Original</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-orange-800 uppercase">% Left</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {reportData.lowStockItems.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-800">{item.coilNumber}</td>
                        <td className="px-4 py-3 text-gray-600">
                          {item.color} - {item.type} ({item.width}cm, BG{item.bg})
                        </td>
                        <td className="px-4 py-3 text-gray-600">{parseFloat(item.remainingLength).toFixed(2)}m</td>
                        <td className="px-4 py-3 text-gray-600">{parseFloat(item.originalLength).toFixed(2)}m</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            item.percentageRemaining < 10 ? 'bg-red-100 text-red-800' :
                            item.percentageRemaining < 20 ? 'bg-orange-100 text-orange-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {item.percentageRemaining.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Over Stock Items */}
          {reportData.overStockItems && reportData.overStockItems.length > 0 && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-blue-600" />
                Over Stock Items
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-blue-50 border-b border-blue-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-blue-800 uppercase">Specification</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-blue-800 uppercase">Quantity</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-blue-800 uppercase">Total Length</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-blue-800 uppercase">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {reportData.overStockItems.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-800">
                          {item.color} - {item.type} ({item.width}cm, BG{item.bg})
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-800">{item.quantity} coils</td>
                        <td className="px-4 py-3 text-gray-600">{parseFloat(item.totalLength).toFixed(2)}m</td>
                        <td className="px-4 py-3 text-gray-600">{item.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Material Consumption Rate */}
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-primary-600" />
              Material Consumption Rate
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                <p className="text-xs text-indigo-700 font-medium mb-1">Total Consumed</p>
                <p className="text-3xl font-bold text-indigo-900">
                  {parseFloat(reportData.totalMaterialConsumedInPeriod).toFixed(0)}m
                </p>
              </div>
              
              <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200">
                <p className="text-xs text-pink-700 font-medium mb-1">Avg Daily Use</p>
                <p className="text-3xl font-bold text-pink-900">
                  {parseFloat(reportData.averageDailyConsumption).toFixed(1)}m/day
                </p>
              </div>
              
              <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-4 border border-teal-200">
                <p className="text-xs text-teal-700 font-medium mb-1">Production Records</p>
                <p className="text-3xl font-bold text-teal-900">{reportData.productionRecordsInPeriod}</p>
              </div>
            </div>
          </div>

          {/* Production Statistics */}
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <FileText className="w-6 h-6 text-primary-600" />
              Production Statistics
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg p-4 border border-emerald-200">
                <p className="text-xs text-emerald-700 font-medium mb-1">Total Finished Products</p>
                <p className="text-3xl font-bold text-emerald-900">{reportData.totalFinishedProductsInPeriod} sheets</p>
              </div>
              
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                <p className="text-xs text-green-700 font-medium mb-1">Approved Productions</p>
                <p className="text-3xl font-bold text-green-900">{reportData.approvedProductionsInPeriod}</p>
              </div>
              
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
                <p className="text-xs text-orange-700 font-medium mb-1">Pending Approvals</p>
                <p className="text-3xl font-bold text-orange-900">{reportData.pendingApprovals}</p>
              </div>
            </div>
          </div>

          {/* Supplier Performance */}
          {reportData.topSuppliers && reportData.topSuppliers.length > 0 && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Truck className="w-6 h-6 text-primary-600" />
                Top Suppliers (Period)
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Supplier Name</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Deliveries</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Total Coils</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Last Delivery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {reportData.topSuppliers.map((supplier, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-800">{supplier.supplierName}</td>
                        <td className="px-4 py-3 text-gray-600">{supplier.deliveriesInPeriod}</td>
                        <td className="px-4 py-3 text-gray-600">{supplier.totalCoilsSupplied} coils</td>
                        <td className="px-4 py-3 text-gray-600">{formatDate(supplier.lastDeliveryDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Report Footer */}
          <div className="border-t border-gray-200 pt-6 text-center text-sm text-gray-500">
            <p>This is a computer-generated report from TD Metal Sheet Industries Inventory Management System</p>
            <p className="mt-2">For inquiries, contact: info@tdmetalsheets.com</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-4">No report generated yet</p>
          <p className="text-gray-400 text-sm">
            Select a date range and click "Generate Report" to view your inventory analysis
          </p>
        </div>
      )}
    </div>
  );
};

export default InventoryReportContent;