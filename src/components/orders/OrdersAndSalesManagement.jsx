import React, { useState } from 'react';
import { ShoppingCart, ShoppingBag, Plus } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import OrdersTab from './OrdersTab';
import SalesTab from './SalesTab';
import CreateOrder from './CreateOrder';

const OrdersAndSalesManagement = ({ initialSubTab }) => {
  const [activeMainTab, setActiveMainTab] = useState('orders');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [showCreateSale, setShowCreateSale] = useState(false);
  const { refreshNotifications } = useNotifications();

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
    refreshNotifications();
  };

  const handleOrderCreated = (order) => {
    setShowCreateOrder(false);
    handleRefresh();
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800">Orders & Sales Management</h1>

        {activeMainTab === 'orders' && (
          <button
            onClick={() => setShowCreateOrder(true)}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5" />
            <span className="font-medium">New Order</span>
          </button>
        )}

        {activeMainTab === 'sales' && (
          <button
            onClick={() => setShowCreateSale(true)}
            className="flex items-center gap-2 px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5" />
            <span className="font-medium">New Sale</span>
          </button>
        )}
      </div>

      {/* Tab Buttons */}
      <div className="grid grid-cols-2 gap-0 bg-white rounded-lg overflow-hidden shadow-sm border border-gray-200">
        <button
          onClick={() => setActiveMainTab('orders')}
          className={`flex items-center justify-center gap-2 px-6 py-3 font-medium transition-all ${
            activeMainTab === 'orders'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <ShoppingCart className="w-5 h-5" />
          <span>Orders</span>
        </button>

        <button
          onClick={() => setActiveMainTab('sales')}
          className={`flex items-center justify-center gap-2 px-6 py-3 font-medium transition-all border-l border-gray-200 ${
            activeMainTab === 'sales'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Sales</span>
        </button>
      </div>

      {/* Content */}
      <div>
        {activeMainTab === 'orders' && (
          <OrdersTab
            key={`orders-${refreshTrigger}`}
            onRefresh={handleRefresh}
            showCreateOrder={false}
            setShowCreateOrder={setShowCreateOrder}
            initialTab={initialSubTab}
          />
        )}
        {activeMainTab === 'sales' && (
          <SalesTab
            key={`sales-${refreshTrigger}`}
            onRefresh={handleRefresh}
            showCreateSale={showCreateSale}
            setShowCreateSale={setShowCreateSale}
          />
        )}
      </div>

      {/* CreateOrder renders its own compact modal */}
      {showCreateOrder && (
        <CreateOrder
          onOrderCreated={handleOrderCreated}
          onCancel={() => setShowCreateOrder(false)}
        />
      )}

    </div>
  );
};

export default OrdersAndSalesManagement;