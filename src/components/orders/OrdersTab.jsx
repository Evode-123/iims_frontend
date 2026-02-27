import React, { useState, useEffect } from 'react';
import { Clock, Cog, CheckCircle, List } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import CreateOrder from './CreateOrder';
import PendingOrders from './PendingOrders';
import InProductionOrders from './InProductionOrders';
import FinishedOrders from './FinishedOrders';
import AllOrders from './AllOrders';

const OrdersTab = ({ onRefresh, showCreateOrder, setShowCreateOrder, initialTab }) => {
  const [activeSubTab, setActiveSubTab] = useState(initialTab || 'all-orders');
  const { notifications } = useNotifications();

  // Update active tab when initialTab prop changes
  useEffect(() => {
    if (initialTab) {
      setActiveSubTab(initialTab);
    }
  }, [initialTab]);

  const handleOrderCreated = (order) => {
    setShowCreateOrder(false);
    setActiveSubTab('pending');
    onRefresh();
  };

  const handleStatusChange = () => {
    onRefresh();
  };

  if (showCreateOrder) {
    return (
      <CreateOrder 
        onOrderCreated={handleOrderCreated}
        onCancel={() => setShowCreateOrder(false)}
      />
    );
  }

  // Get finished orders notification count
  const finishedOrdersCount = notifications.finishedOrders || 0;

  return (
    <div className="space-y-4">
      {/* Sub Tabs - Reduced spacing */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          onClick={() => setActiveSubTab('all-orders')}
          className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all font-medium ${
            activeSubTab === 'all-orders'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <List className="w-4 h-4" />
          <span className="hidden sm:inline">All Orders</span>
          <span className="sm:hidden">All</span>
        </button>

        <button
          onClick={() => setActiveSubTab('pending')}
          className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all font-medium ${
            activeSubTab === 'pending'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span className="hidden sm:inline">Pending</span>
          <span className="sm:hidden">Pending</span>
        </button>
        
        <button
          onClick={() => setActiveSubTab('in-production')}
          className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all font-medium ${
            activeSubTab === 'in-production'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <Cog className="w-4 h-4" />
          <span className="hidden sm:inline">In Production</span>
          <span className="sm:hidden">Production</span>
        </button>
        
        <button
          onClick={() => setActiveSubTab('finished')}
          className={`relative flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all font-medium ${
            activeSubTab === 'finished'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <div className="relative">
            <CheckCircle className="w-4 h-4" />
          </div>
          <span className="hidden sm:inline">Finished</span>
          <span className="sm:hidden">Finished</span>
          {/* Additional badge on text for larger screens */}
          {finishedOrdersCount > 0 && (
            <span className="hidden sm:inline-flex bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full ml-1">
              {finishedOrdersCount > 9 ? '9+' : finishedOrdersCount}
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      <div>
        
        {activeSubTab === 'all-orders' && (
          <AllOrders />
        )}
        {activeSubTab === 'pending' && (
          <PendingOrders onOrderPaid={handleStatusChange} />
        )}
        {activeSubTab === 'in-production' && (
          <InProductionOrders onStatusChange={handleStatusChange} />
        )}
        {activeSubTab === 'finished' && (
          <FinishedOrders onStatusChange={handleStatusChange} />
        )}
      </div>
    </div>
  );
};

export default OrdersTab;