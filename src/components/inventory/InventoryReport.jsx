import React, { useState } from 'react';
import { 
  FileText, TrendingUp
} from 'lucide-react';
import InventoryReportContent from './InventoryReportContent';
import InventoryForecast from './InventoryForecast';

const InventoryReport = () => {
  const [activeTab, setActiveTab] = useState('report');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Reports & Analytics</h1>
          <p className="text-gray-600 mt-1">Comprehensive inventory analysis and forecasting</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('report')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium ${
              activeTab === 'report'
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span className="hidden sm:inline">Inventory Report</span>
            <span className="sm:hidden">Report</span>
          </button>
          <button
            onClick={() => setActiveTab('forecast')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium ${
              activeTab === 'forecast'
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            <span className="hidden sm:inline">Forecast & Predictions</span>
            <span className="sm:hidden">Forecast</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'report' && <InventoryReportContent />}
        {activeTab === 'forecast' && <InventoryForecast />}
      </div>
    </div>
  );
};

export default InventoryReport;