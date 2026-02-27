import React, { useState, useEffect, useCallback } from 'react';
import { 
  Loader, Clock, Layers, FileText, DollarSign
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { USER_ROLES } from '../../utils/constants';
import inventoryApiService from '../../services/inventoryApiService';
import StockEntryManagement from './StockEntryManagement';
import ProductionManagement from './ProductionManagement';
import PriceSettings from './PriceSettings';

const InventoryManagementPage = () => {
  const { token, user } = useAuth();
  const [activeTab, setActiveTab] = useState('stock-entries');
  const [loading, setLoading] = useState(true);
  const { updatePendingApprovals } = useNotifications();
  const [stats, setStats] = useState({
    totalEntries: 0,
    totalCoils: 0,
    availableCoils: 0,
    inUseCoils: 0,
    depletedCoils: 0,
    pendingApprovals: 0,
    totalFinishedProducts: 0,
    totalProductionRecords: 0
  });

  const isStockManager = user?.role === USER_ROLES.STOCK_MGT || user?.role === USER_ROLES.ADMIN;
  const isAdmin = user?.role === USER_ROLES.ADMIN;

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const statisticsData = await inventoryApiService.getInventoryStatistics(token);
      
      const newStats = {
        totalEntries: statisticsData.totalStockEntries || 0,
        totalCoils: statisticsData.totalCoils || 0,
        availableCoils: statisticsData.availableCoils || 0,
        inUseCoils: statisticsData.inUseCoils || 0,
        depletedCoils: statisticsData.depletedCoils || 0,
        pendingApprovals: statisticsData.pendingApprovals || 0,
        totalFinishedProducts: statisticsData.totalFinishedProducts || 0,
        totalProductionRecords: statisticsData.totalProductionRecords || 0
      };

      setStats(newStats);

      if (isStockManager) {
        updatePendingApprovals(newStats.pendingApprovals);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  }, [token, isStockManager, updatePendingApprovals]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleUpdate = useCallback(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading inventory data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Inventory Management</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {isAdmin ? 'Manage inventory, production approvals, and pricing' : 'Manage stock entries and production approvals'}
          </p>
        </div>
      </div>

      {/* Pending Approvals Notification */}
      {isStockManager && stats.pendingApprovals > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4 text-white" />
          </div>
          <p className="text-orange-800 text-sm flex-1">
            <strong>{stats.pendingApprovals}</strong> production record{stats.pendingApprovals !== 1 ? 's' : ''} waiting for approval.
          </p>
          <button
            onClick={() => setActiveTab('production')}
            className="px-3 py-1.5 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors text-xs font-medium flex-shrink-0"
          >
            Review
          </button>
        </div>
      )}

      {/* Combined Stats Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Raw Materials row */}
        <div className="px-4 pt-3 pb-2">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Raw Materials</p>
          <div className="grid grid-cols-5 gap-2 text-center">
            <div>
              <p className="text-[10px] text-gray-500 leading-tight mb-0.5">Entries</p>
              <p className="text-lg font-bold text-blue-600 leading-none">{stats.totalEntries}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 leading-tight mb-0.5">Total Coils</p>
              <p className="text-lg font-bold text-purple-600 leading-none">{stats.totalCoils}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 leading-tight mb-0.5">Available</p>
              <p className="text-lg font-bold text-green-600 leading-none">{stats.availableCoils}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 leading-tight mb-0.5">In Use</p>
              <p className="text-lg font-bold text-yellow-500 leading-none">{stats.inUseCoils}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 leading-tight mb-0.5">Depleted</p>
              <p className="text-lg font-bold text-red-500 leading-none">{stats.depletedCoils}</p>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-4 border-t border-dashed border-gray-200" />

        {/* Finished Products row */}
        <div className="px-4 pt-2 pb-3">
          <p className="text-[10px] font-semibold text-emerald-600 uppercase tracking-widest mb-2">Finished Products</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[10px] text-gray-500 leading-tight mb-0.5">Total Sheets</p>
              <p className="text-lg font-bold text-emerald-600 leading-none">{stats.totalFinishedProducts}</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 leading-tight mb-0.5">Productions</p>
              <p className="text-lg font-bold text-emerald-600 leading-none">{stats.totalProductionRecords}</p>
            </div>
            <div>
              <p className="text-[10px] text-orange-600 leading-tight mb-0.5">Pending Approval</p>
              <p className="text-lg font-bold text-orange-500 leading-none">{stats.pendingApprovals}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1">
        <div className={`grid ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'} gap-1`}>
          <button
            onClick={() => setActiveTab('stock-entries')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium ${
              activeTab === 'stock-entries'
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span className="hidden sm:inline">Stock Entries</span>
            <span className="sm:hidden">Entries</span>
          </button>
          
          <button
            onClick={() => setActiveTab('production')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium relative ${
              activeTab === 'production'
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span className="hidden sm:inline">Production Approvals</span>
            <span className="sm:hidden">Production</span>
            {stats.pendingApprovals > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {stats.pendingApprovals > 9 ? '9+' : stats.pendingApprovals}
              </span>
            )}
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveTab('price-settings')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium ${
                activeTab === 'price-settings'
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <DollarSign className="w-5 h-5" />
              <span className="hidden sm:inline">Price Settings</span>
              <span className="sm:hidden">Pricing</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'stock-entries' && <StockEntryManagement onUpdate={handleUpdate} />}
        {activeTab === 'production' && <ProductionManagement onUpdate={handleUpdate} />}
        {activeTab === 'price-settings' && isAdmin && <PriceSettings />}
      </div>
    </div>
  );
};

export default InventoryManagementPage;