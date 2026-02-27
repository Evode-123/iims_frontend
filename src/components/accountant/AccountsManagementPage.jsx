import React, { useState } from 'react';
import { DollarSign, TrendingDown } from 'lucide-react';
import AccountantPage from './AccountantPage';
import AccountsPayablePage from './AccountsPayablePage';

const AccountsManagementPage = () => {
  const [activeTab, setActiveTab] = useState('receivable');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Accounts Management</h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-md p-1">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('receivable')}
            className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'receivable'
                ? 'bg-primary-600 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <DollarSign className="w-5 h-5" />
            Accounts Receivable
          </button>
          <button
            onClick={() => setActiveTab('payable')}
            className={`flex-1 px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'payable'
                ? 'bg-primary-600 text-white shadow-lg'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <TrendingDown className="w-5 h-5" />
            Accounts Payable
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="mt-6">
        {activeTab === 'receivable' ? (
          <AccountantPage />
        ) : (
          <AccountsPayablePage />
        )}
      </div>
    </div>
  );
};

export default AccountsManagementPage;