import React from 'react';
import { FileText, User, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DashboardContent = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Welcome to TDMS</h1>
        <p className="text-sm sm:text-base text-gray-600 mt-2">Transport Data Management System Dashboard</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-xs sm:text-sm">Total Trips</p>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mt-1">248</h3>
            </div>
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-primary-600" />
            </div>
          </div>
          <p className="text-primary-600 text-xs sm:text-sm mt-3 sm:mt-4 font-medium">↑ 12% from last month</p>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-xs sm:text-sm">Active Users</p>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mt-1">56</h3>
            </div>
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg flex items-center justify-center flex-shrink-0">
              <User className="w-5 h-5 sm:w-6 sm:h-6 text-primary-600" />
            </div>
          </div>
          <p className="text-primary-600 text-xs sm:text-sm mt-3 sm:mt-4 font-medium">↑ 8% from last month</p>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-xs sm:text-sm">Notifications</p>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mt-1">12</h3>
            </div>
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-yellow-100 to-yellow-200 rounded-lg flex items-center justify-center flex-shrink-0">
              <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-600" />
            </div>
          </div>
          <p className="text-gray-600 text-xs sm:text-sm mt-3 sm:mt-4">3 unread messages</p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3 sm:mb-4">Recent Activity</h2>
        <div className="space-y-3 sm:space-y-4">
          <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm sm:text-base text-gray-800 font-medium">New trip scheduled</p>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">
                Trip to Kigali scheduled for tomorrow at 8:00 AM
              </p>
            </div>
            <span className="text-xs sm:text-sm text-gray-500 flex-shrink-0">2h ago</span>
          </div>

          <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm">
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm sm:text-base text-gray-800 font-medium">New user registered</p>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">John Doe joined as a driver</p>
            </div>
            <span className="text-xs sm:text-sm text-gray-500 flex-shrink-0">5h ago</span>
          </div>

          <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm">
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm sm:text-base text-gray-800 font-medium">System update</p>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">
                New features have been added to the platform
              </p>
            </div>
            <span className="text-xs sm:text-sm text-gray-500 flex-shrink-0">1d ago</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-br from-primary-600 to-primary-700 rounded-xl shadow-lg p-4 sm:p-6 text-white">
        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          <button className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-3 sm:p-4 text-center transition-all hover:scale-105 touch-manipulation">
            <FileText className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-2" />
            <p className="text-xs sm:text-sm font-medium">New Trip</p>
          </button>
          <button className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-3 sm:p-4 text-center transition-all hover:scale-105 touch-manipulation">
            <User className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-2" />
            <p className="text-xs sm:text-sm font-medium">Add User</p>
          </button>
          <button className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-3 sm:p-4 text-center transition-all hover:scale-105 touch-manipulation">
            <Bell className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-2" />
            <p className="text-xs sm:text-sm font-medium">Alerts</p>
          </button>
          <button className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-3 sm:p-4 text-center transition-all hover:scale-105 touch-manipulation">
            <FileText className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-2" />
            <p className="text-xs sm:text-sm font-medium">Reports</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardContent;