import React, { useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import CashFlowStatementPage from './CashFlowStatementPage';
import ProfitLossStatementPage from './ProfitLossStatementPage';

const FinancialStatementsPage = () => {
  const [activeTab, setActiveTab] = useState('cash-flow');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financial Statements</h1>
          <p className="text-sm text-gray-500 mt-1">View cash flow and profit & loss statements</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-md p-1">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('cash-flow')}
            className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'cash-flow'
                ? 'bg-primary-600 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            Cash Flow Statement
          </button>
          <button
            onClick={() => setActiveTab('profit-loss')}
            className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'profit-loss'
                ? 'bg-primary-600 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            Profit & Loss Statement
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="mt-6">
        {activeTab === 'cash-flow' ? (
          <CashFlowStatementPage />
        ) : (
          <ProfitLossStatementPage />
        )}
      </div>
    </div>
  );
};

export default FinancialStatementsPage;