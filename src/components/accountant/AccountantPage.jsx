import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Clock,
  ShoppingCart,
  Package,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import CreateCreditOrder from './CreateCreditOrder';
import CreateCreditSale from './CreateCreditSale';
import AccountsReceivableList from './AccountsReceivableList';

const AccountantPage = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('receivables'); // Default to receivables
  const [statistics, setStatistics] = useState({
    totalReceivables: 0,
    unpaidCount: 0,
    overdueCount: 0,
    totalOverdue: 0
  });

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      const [receivables, overdue] = await Promise.all([
        orderApiService.getAllAccountsReceivable(token),
        orderApiService.getOverdueAccounts(token)
      ]);

      const unpaid = receivables.filter(ar => 
        ar.status === 'PENDING' || ar.status === 'OVERDUE' || ar.status === 'PARTIAL'
      );

      const totalReceivables = unpaid.reduce((sum, ar) => 
        sum + parseFloat(ar.balanceDue), 0
      );

      const totalOverdue = overdue.reduce((sum, ar) => 
        sum + parseFloat(ar.balanceDue), 0
      );

      setStatistics({
        totalReceivables,
        unpaidCount: unpaid.length,
        overdueCount: overdue.length,
        totalOverdue
      });
    } catch (error) {
      console.error('Error loading statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'create-order':
        return <CreateCreditOrder onSuccess={() => {
          loadStatistics();
          setActiveTab('receivables');
        }} />;
      
      case 'create-sale':
        return <CreateCreditSale onSuccess={() => {
          loadStatistics();
          setActiveTab('receivables');
        }} />;
      
      case 'receivables':
        return <AccountsReceivableList onPaymentRecorded={loadStatistics} />;
      
      default:
        return <AccountsReceivableList onPaymentRecorded={loadStatistics} />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Accounts Receivable</h1>
        </div>
      </div>

      {/* Compact Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border-l-4 border-green-500 p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-xs text-gray-600 mb-1">Total Receivables</p>
              <p className="text-xl font-bold text-gray-900">{statistics.totalReceivables.toLocaleString()} RWF</p>
              <p className="text-xs text-gray-500 mt-1">{statistics.unpaidCount} unpaid</p>
            </div>
            <div className="p-3 rounded-full bg-green-100">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border-l-4 border-red-500 p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-xs text-gray-600 mb-1">Overdue Amount</p>
              <p className="text-xl font-bold text-gray-900">{statistics.totalOverdue.toLocaleString()} RWF</p>
              <p className="text-xs text-gray-500 mt-1">{statistics.overdueCount} overdue</p>
            </div>
            <div className="p-3 rounded-full bg-red-100">
              <Clock className="w-5 h-5 text-red-600" />
            </div>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('create-order')}
          className="bg-white rounded-lg shadow-sm border-l-4 border-blue-500 p-4 hover:shadow-md transition-shadow text-left"
        >
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-xs text-gray-600 mb-1">Credit Orders</p>
              <p className="text-sm font-semibold text-blue-600">Create New</p>
              <p className="text-xs text-gray-500 mt-1">Click to create</p>
            </div>
            <div className="p-3 rounded-full bg-blue-100">
              <ShoppingCart className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('create-sale')}
          className="bg-white rounded-lg shadow-sm border-l-4 border-purple-500 p-4 hover:shadow-md transition-shadow text-left"
        >
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-xs text-gray-600 mb-1">Credit Sales</p>
              <p className="text-sm font-semibold text-purple-600">Create New</p>
              <p className="text-xs text-gray-500 mt-1">Click to create</p>
            </div>
            <div className="p-3 rounded-full bg-purple-100">
              <Package className="w-5 h-5 text-purple-600" />
            </div>
          </div>
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-1">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('receivables')}
            className={`flex-1 px-4 py-2 rounded-md font-medium transition-colors ${
              activeTab === 'receivables'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Receivables
          </button>
          <button
            onClick={() => setActiveTab('create-order')}
            className={`flex-1 px-4 py-2 rounded-md font-medium transition-colors ${
              activeTab === 'create-order'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Credit Order
          </button>
          <button
            onClick={() => setActiveTab('create-sale')}
            className={`flex-1 px-4 py-2 rounded-md font-medium transition-colors ${
              activeTab === 'create-sale'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Credit Sale
          </button>
        </div>
      </div>

      {/* Content */}
      {renderContent()}
    </div>
  );
};

export default AccountantPage;