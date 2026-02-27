import React, { useState } from 'react';
import { Clock, Settings, ClipboardList, BarChart3 } from 'lucide-react';
import PaidOrdersForProduction from './PaidOrdersForProduction';
import ProductionInProgress from './ProductionInProgress';
import TaskManagement from './TaskManagement';
import TaskStatistics from './TaskStatistics';

const OrderProductionManagement = () => {
  const [activeTab, setActiveTab] = useState('ready');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Production Management</h1>
        <p className="text-gray-600 mt-1">Manage order production workflow and tasks</p>
      </div>

      {/* Full-width Tab Buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-0 bg-white rounded-lg overflow-hidden shadow-sm border border-gray-200">
        <button
          onClick={() => setActiveTab('ready')}
          className={`flex items-center justify-center gap-2 px-4 py-3 font-medium transition-all ${
            activeTab === 'ready'
              ? 'bg-green-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Clock className="w-5 h-5" />
          <span className="hidden sm:inline">Ready for Production</span>
          <span className="sm:hidden">Ready</span>
        </button>
        
        <button
          onClick={() => setActiveTab('in-progress')}
          className={`flex items-center justify-center gap-2 px-4 py-3 font-medium transition-all border-l border-gray-200 ${
            activeTab === 'in-progress'
              ? 'bg-green-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="hidden sm:inline">In Production</span>
          <span className="sm:hidden">In Progress</span>
        </button>

        <button
          onClick={() => setActiveTab('tasks')}
          className={`flex items-center justify-center gap-2 px-4 py-3 font-medium transition-all border-l border-gray-200 ${
            activeTab === 'tasks'
              ? 'bg-green-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <ClipboardList className="w-5 h-5" />
          <span className="hidden sm:inline">Tasks</span>
          <span className="sm:hidden">Tasks</span>
        </button>

        <button
          onClick={() => setActiveTab('statistics')}
          className={`flex items-center justify-center gap-2 px-4 py-3 font-medium transition-all border-l border-gray-200 ${
            activeTab === 'statistics'
              ? 'bg-green-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span className="hidden sm:inline">Statistics</span>
          <span className="sm:hidden">Stats</span>
        </button>
      </div>

      {/* Content */}
      <div>
        {activeTab === 'ready' && (
          <PaidOrdersForProduction 
            key={`ready-${refreshTrigger}`} 
            onStatusChange={handleRefresh} 
          />
        )}
        {activeTab === 'in-progress' && (
          <ProductionInProgress 
            key={`progress-${refreshTrigger}`} 
            onStatusChange={handleRefresh} 
          />
        )}
        {activeTab === 'tasks' && (
          <TaskManagement 
            key={`tasks-${refreshTrigger}`} 
            onTaskComplete={handleRefresh} 
          />
        )}
        {activeTab === 'statistics' && (
          <TaskStatistics 
            key={`statistics-${refreshTrigger}`} 
          />
        )}
      </div>
    </div>
  );
};

export default OrderProductionManagement;