// DashboardLayout.jsx - Updated Version with Predictive Analytics in Admin Reports Group

import React, { useState } from 'react';
import { 
  LogOut, Bell, BarChart3, LayoutDashboard, Search, Menu, User, Users,
  FileText, Settings, X, Package, ShoppingCart, DollarSign, MessageSquare, 
  Star, Calendar,
  Wallet, Banknote, Receipt,
  ChevronDown, ChevronRight, Activity
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { USER_ROLES } from '../../utils/constants';

const DashboardLayout = ({ children, activePage, setActivePage }) => {
  const { user, logout } = useAuth();
  const { getTotalNotifications, getPageNotifications } = useNotifications();
  
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});

  const isStockManager = user?.role === 'ROLE_STOCK_MGT' || user?.role === 'ROLE_ADMIN';
  const isClient = user?.role === USER_ROLES.CLIENT;

  const menuItems = {
    [USER_ROLES.ADMIN]: [
      { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard', id: 'dashboard' },
      
      // Inventory Management Group
      {
        icon: <Package className="w-5 h-5" />,
        label: 'Inventory Mgt',
        id: 'inventory-group',
        isGroup: true,
        children: [
          { icon: <Package className="w-5 h-5" />, label: 'Inventory', id: 'inventory', badge: 'inventory' },
          { icon: <FileText className="w-5 h-5" />, label: 'Suppliers', id: 'suppliers' },
        ]
      },
      
      {
        icon: <ShoppingCart className="w-5 h-5" />,
        label: 'Order & Production',
        id: 'orders-group',
        isGroup: true,
        children: [
          { icon: <ShoppingCart className="w-4 h-4" />, label: 'Orders & Sales', id: 'orders', badge: 'orders' },
          { icon: <ShoppingCart className="w-5 h-5" />, label: 'Online Orders', id: 'online-orders' },
          { icon: <Package className="w-4 h-4" />, label: 'Production', id: 'production-orders', badge: 'production-orders' },
          { icon: <MessageSquare className='w-4 h-4'/>, label: 'Feedbacks', id: 'feedback-management'}
        ]
      },
      
      // Employee Management Group
      {
        icon: <Users className="w-5 h-5" />,
        label: 'Employee Mgt',
        id: 'employee-group',
        isGroup: true,
        children: [
          { icon: <Users className="w-5 h-5" />, label: 'Employees', id: 'employees' },
          { icon: <Calendar className="w-5 h-5" />, label: 'Attendance', id: 'attendance' },
        ]
      },
      
      // Financial Management Group
      {
        icon: <DollarSign className="w-5 h-5" />,
        label: 'Financial Mgt',
        id: 'financial-group',
        isGroup: true,
        children: [
          { icon: <Banknote className="w-5 h-5" />, label: 'Payroll', id: 'payroll' },
          { icon: <Receipt className="w-5 h-5" />, label: 'Expenses', id: 'expenses' },
          { icon: <Wallet className="w-5 h-5" />, label: 'Account Balances', id: 'accounts-management' },
          { icon: <BarChart3 className="w-5 h-5" />, label: 'Financial Statement', id: 'financial-statements' },
        ]
      },
      
      // ✅ NEW: Admin Reports Group with Predictive Analytics
      {
        icon: <BarChart3 className="w-5 h-5" />,
        label: 'Admin Reports',
        id: 'reports-group',
        isGroup: true,
        children: [
          { icon: <FileText className="w-5 h-5" />, label: 'Admin Report', id: 'admin-report' },
          { icon: <Activity className="w-5 h-5" />, label: 'Predictive Analytics', id: 'predictive-analytics' },
        ]
      },
      
      { icon: <User className="w-5 h-5" />, label: 'Users', id: 'users' },
    ],
    
    [USER_ROLES.STOCK_MGT]: [
      { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard', id: 'dashboard' },
      { icon: <Package className="w-5 h-5" />, label: 'Inventory', id: 'inventory', badge: 'inventory' },
      { icon: <FileText className="w-5 h-5" />, label: 'Suppliers', id: 'suppliers' },
      { icon: <BarChart3 className="w-5 h-5" />, label: 'Reports', id: 'reports' },
      { icon: <Settings className="w-5 h-5" />, label: 'Settings', id: 'settings' },
    ],
    
    [USER_ROLES.PRODUCTION_MGT]: [
      { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard', id: 'dashboard' },
      { icon: <Package className="w-5 h-5" />, label: 'Finished Goods', id: 'production' },
      { icon: <ShoppingCart className="w-5 h-5" />, label: 'Production', id: 'production-orders', badge: 'production-orders' },
      { icon: <BarChart3 className="w-5 h-5" />, label: 'Reports', id: 'production-report' },
      { icon: <Settings className="w-5 h-5" />, label: 'Settings', id: 'settings' },
    ],
    
    [USER_ROLES.RECEPTIONIST]: [
      { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard', id: 'dashboard' },
      { icon: <ShoppingCart className="w-5 h-5" />, label: 'Orders & Sales', id: 'orders', badge: 'orders' },
      { icon: <ShoppingCart className="w-5 h-5" />, label: 'Online Orders', id: 'online-orders' },
      { icon: <Calendar className="w-5 h-5" />, label: 'Attendance', id: 'attendance' },
      { icon: <BarChart3 className="w-5 h-5" />, label: 'Reports', id: 'receptionist-reports' },
      { icon: <Settings className="w-5 h-5" />, label: 'Settings', id: 'settings' },
    ],
    
    [USER_ROLES.ACCOUNTANT]: [
      { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard', id: 'dashboard' },
      { icon: <Wallet className="w-5 h-5" />, label: 'Account Balances', id: 'accounts-management' },
      { icon: <Banknote className="w-5 h-5" />, label: 'Payroll', id: 'payroll' },
      { icon: <Receipt className="w-5 h-5" />, label: 'Expenses', id: 'expenses' },
      { icon: <BarChart3 className="w-5 h-5" />, label: 'Financial Statements', id: 'financial-statements' },
      { icon: <FileText className="w-5 h-5" />, label: 'Financial Report', id: 'financial-report' },
      { icon: <Settings className="w-5 h-5" />, label: 'Settings', id: 'settings' },
    ],
    
    [USER_ROLES.CLIENT]: [
      { icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard', id: 'client-dashboard' },
      { icon: <ShoppingCart className="w-5 h-5" />, label: 'Order Now ', id: 'new-order' },
      { icon: <Package className="w-5 h-5" />, label: 'My Orders', id: 'my-orders', badge: 'my-orders' },
      { icon: <MessageSquare className="w-5 h-5" />, label: 'Feedback', id: 'my-feedback', badge: 'my-feedback' },
      { icon: <Settings className="w-5 h-5" />, label: 'Settings', id: 'settings' },
    ],
  };

  const currentMenuItems = menuItems[user?.role] || menuItems[USER_ROLES.CLIENT];

  const getDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      const firstNameInitial = user.firstName.charAt(0).toUpperCase();
      return `${firstNameInitial}.${user.lastName}`;
    }
    return user?.email || 'User';
  };

  const getInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
    }
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const handleMenuItemClick = (itemId) => {
    setActivePage(itemId);
    setMobileMenuOpen(false);
  };

  const handleNotificationClick = () => {
    if (user?.role === USER_ROLES.PRODUCTION_MGT || user?.role === USER_ROLES.ADMIN) {
      setActivePage('production-orders');
    } else if (user?.role === USER_ROLES.RECEPTIONIST) {
      setActivePage('orders');
    } else if (isStockManager) {
      setActivePage('inventory');
    } else if (isClient) {
      setActivePage('my-orders');
    }
  };

  const toggleGroup = (groupId) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }));
  };

  const isGroupExpanded = (groupId) => {
    return expandedGroups[groupId] || false;
  };

  const getTotalBadgeForGroup = (children) => {
    if (!children) return 0;
    return children.reduce((total, child) => {
      const badge = child.badge ? getPageNotifications(child.badge) : 0;
      return total + badge;
    }, 0);
  };

  const totalNotifications = getTotalNotifications();

  const renderMenuItem = (item, index, isMobile = false) => {
    // If it's a group
    if (item.isGroup) {
      const groupBadge = getTotalBadgeForGroup(item.children);
      const isExpanded = isGroupExpanded(item.id);
      
      return (
        <div key={index}>
          {/* Group Header */}
          <button
            onClick={() => toggleGroup(item.id)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left hover:bg-primary-800 text-gray-300"
          >
            <div className="relative flex-shrink-0">
              {item.icon}
              {!sidebarOpen && !isMobile && groupBadge > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {groupBadge > 9 ? '9+' : groupBadge}
                </span>
              )}
            </div>
            {(sidebarOpen || isMobile) && (
              <div className="flex items-center justify-between flex-1 min-w-0">
                <span className="truncate font-medium">{item.label}</span>
                <div className="flex items-center gap-2">
                  {groupBadge > 0 && (
                    <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full flex-shrink-0">
                      {groupBadge > 9 ? '9+' : groupBadge}
                    </span>
                  )}
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 flex-shrink-0" />
                  )}
                </div>
              </div>
            )}
          </button>
          
          {/* Group Children */}
          {(sidebarOpen || isMobile) && isExpanded && (
            <div className="ml-4 mt-1 space-y-1 border-l-2 border-primary-700 pl-2">
              {item.children.map((child, childIndex) => {
                const badgeCount = child.badge ? getPageNotifications(child.badge) : 0;
                return (
                  <button
                    key={childIndex}
                    onClick={() => isMobile ? handleMenuItemClick(child.id) : setActivePage(child.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all text-left text-sm ${
                      activePage === child.id
                        ? 'bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-lg'
                        : 'hover:bg-primary-800 text-gray-300'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      {child.icon}
                    </div>
                    <div className="flex items-center justify-between flex-1 min-w-0">
                      <span className="truncate">{child.label}</span>
                      {badgeCount > 0 && (
                        <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full flex-shrink-0 ml-2">
                          {badgeCount > 9 ? '9+' : badgeCount}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }
    
    // Regular menu item (not a group)
    const badgeCount = item.badge ? getPageNotifications(item.badge) : 0;
    
    return (
      <button
        key={index}
        onClick={() => isMobile ? handleMenuItemClick(item.id) : setActivePage(item.id)}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left relative ${
          activePage === item.id
            ? 'bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-lg'
            : 'hover:bg-primary-800 text-gray-300'
        }`}
      >
        <div className="relative flex-shrink-0">
          {item.icon}
          {!sidebarOpen && !isMobile && badgeCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {badgeCount > 9 ? '9+' : badgeCount}
            </span>
          )}
        </div>
        {(sidebarOpen || isMobile) && (
          <div className="flex items-center justify-between flex-1 min-w-0">
            <span className="truncate">{item.label}</span>
            {badgeCount > 0 && (
              <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full flex-shrink-0 ml-2">
                {badgeCount > 9 ? '9+' : badgeCount}
              </span>
            )}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="flex h-screen bg-primary-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-gradient-to-b from-primary-900 to-gray-900 text-white transition-all duration-300 flex-col hidden lg:flex`}
      >
        <div className="p-4 border-b border-primary-800">
          {sidebarOpen ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 flex justify-center">
                <div className="bg-white rounded-full px-6 py-2 shadow-lg w-full max-w-[180px]">
                  <img 
                    src="/logo.png" 
                    alt="Madras Material" 
                    className="h-8 w-full object-contain"
                  />
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 hover:bg-primary-800 rounded-lg transition-colors flex-shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="flex justify-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 hover:bg-primary-800 rounded-lg transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {currentMenuItems.map((item, index) => renderMenuItem(item, index, false))}
        </nav>

        <div className="p-1 border-t border-primary-800">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-red-600 transition-colors"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <div
        className={`fixed top-0 left-0 h-full w-64 bg-gradient-to-b from-primary-900 to-gray-900 text-white z-50 transform transition-transform duration-300 lg:hidden flex flex-col ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-primary-800 flex-shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 flex justify-center">
              <div className="bg-white rounded-full px-6 py-2 shadow-lg w-full max-w-[180px]">
                <img 
                  src="/logo.png" 
                  alt="Madras Material" 
                  className="h-8 w-full object-contain"
                />
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 hover:bg-primary-800 rounded-lg transition-colors flex-shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {currentMenuItems.map((item, index) => renderMenuItem(item, index, true))}
        </nav>

        <div className="p-4 border-t border-primary-800 flex-shrink-0">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-red-600 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-3 sm:px-4 md:px-6 py-3 sm:py-4 shadow-sm">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 hover:bg-primary-50 rounded-lg transition-colors lg:hidden touch-manipulation"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
            </button>

            <div className="hidden sm:flex items-center flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-primary-600 w-4 h-4 sm:w-5 sm:h-5" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-1.5 sm:py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 hover:border-primary-400 outline-none transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <button 
                onClick={handleNotificationClick}
                className="relative p-2 hover:bg-primary-50 rounded-lg transition-colors touch-manipulation"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                {totalNotifications > 0 && (
                  <span className="absolute top-0 right-0 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {totalNotifications > 9 ? '9+' : totalNotifications}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-4 border-l border-gray-200">
                <div className="hidden sm:block text-right">
                  <p className="text-xs sm:text-sm font-medium text-gray-800 truncate max-w-[120px] md:max-w-none">
                    {getDisplayName()}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user?.role?.replace('ROLE_', '') || 'User'}
                  </p>
                </div>
                <button 
                  onClick={() => setActivePage('settings')}
                  className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-full flex items-center justify-center hover:from-primary-700 hover:to-primary-800 transition-all shadow-md hover:shadow-lg touch-manipulation flex-shrink-0"
                  title="Go to Settings"
                >
                  <span className="text-white font-semibold text-xs sm:text-sm">{getInitials()}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="sm:hidden mt-3">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-primary-600 w-4 h-4" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 hover:border-primary-400 outline-none transition-colors"
              />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-3 sm:p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;