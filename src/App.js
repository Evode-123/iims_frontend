import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

// Auth Components
import LoginPage from './components/auth/LoginPage';
import SignupPage from './components/auth/SignupPage';
import ChangePasswordPage from './components/auth/ChangePasswordPage';
import CompleteProfilePage from './components/auth/CompleteProfilePage';
import ForgotPasswordPage from './components/auth/ForgotPasswordPage';
import ResetPasswordPage from './components/auth/ResetPasswordPage';

// Layout
import DashboardLayout from './components/layout/DashboardLayout';

// Dashboard Components
import DashboardContent from './components/dashboard/DashboardContent';
import StockManagerDashboard from './components/dashboard/StockManagerDashboard';
import ProductionManagerDashboard from './components/dashboard/ProductionManagerDashboard';
import ReceptionistDashboard from './components/dashboard/ReceptionistDashboard';
import AccountantDashboard from './components/dashboard/AccountantDashboard';
import AdminDashboard from './components/dashboard/AdminDashboard';

// Admin Components
import AdminUserManagement from './components/admin/AdminUserManagement';
import AdminFeedbackManagement from './components/admin/AdminFeedbackManagement';
import AdminComprehensiveReport from './components/admin/AdminComprehensiveReport';
import PredictiveAnalyticsPage from './components/admin/PredictiveAnalyticsPage';

// Settings
import SettingsPage from './components/settings/SettingsPage';

// Inventory Components
import SupplierManagement from './components/inventory/SupplierManagement';
import InventoryManagementPage from './components/inventory/InventoryManagementPage';
import CoilManagement from './components/inventory/CoilManagement';
import ProductionManagement from './components/inventory/ProductionManagement';
import InventoryReport from './components/inventory/InventoryReport';

// Orders & Sales
import OrdersAndSalesManagement from './components/orders/OrdersAndSalesManagement';

// Production
import OrderProductionManagement from './components/production/OrderProductionManagement';
import ProductionPerformanceReport from './components/production/ProductionPerformanceReport';

// Accountant
import ExpenseManagement from './components/expense/ExpenseManagement';
import CashFlowStatementPage from './components/accountant/CashFlowStatementPage';
import ProfitLossStatementPage from './components/accountant/ProfitLossStatementPage';
import FinancialReportPage from './components/accountant/FinancialReportPage';
import AccountsManagementPage from './components/accountant/AccountsManagementPage';
import FinancialStatementsPage from './components/accountant/FinancialStatementsPage';

// Client Components
import ClientDashboard from './components/client/ClientDashboard';
import NewClientOrder from './components/client/NewClientOrder';
import MyOrders from './components/client/MyOrders';
import MyFeedback from './components/client/MyFeedback';

// Receptionist Pages
import OnlineOrders from './components/receptionist/OnlineOrders';
import ReceptionistPerformanceReport from './components/receptionist/ReceptionistPerformanceReport';

// Employee Management
import EmployeeManagement from './components/employee/EmployeeManagement';
import AttendanceManagement from './components/employee/AttendanceManagement';

// Payroll Management
import PayrollManagement from './components/payroll/PayrollManagement';

import { USER_ROLES } from './utils/constants';

const AppContent = () => {
  const { user } = useAuth();
  const [currentPage, setCurrentPage] = useState('login');
  const [activePage, setActivePage] = useState('dashboard');
  const [resetToken, setResetToken] = useState(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
      setResetToken(token);
      setCurrentPage('reset-password');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  if (!user) {
    if (currentPage === 'signup') {
      return <SignupPage onSwitchToLogin={() => setCurrentPage('login')} />;
    }
    if (currentPage === 'forgot-password') {
      return <ForgotPasswordPage onBack={() => setCurrentPage('login')} />;
    }
    if (currentPage === 'reset-password') {
      return (
        <ResetPasswordPage
          token={resetToken}
          onSuccess={() => {
            setCurrentPage('login');
            setResetToken(null);
          }}
        />
      );
    }
    return (
      <LoginPage
        onSwitchToSignup={() => setCurrentPage('signup')}
        onForgotPassword={() => setCurrentPage('forgot-password')}
      />
    );
  }

  if (user.mustChangePassword) {
    return <ChangePasswordPage />;
  }

  if (!user.profileCompleted) {
    return <CompleteProfilePage />;
  }

  const renderPageContent = () => {
    // Determine user type for dashboard routing
    const isAdmin = user?.role === USER_ROLES.ADMIN;
    const isStockManager = user?.role === USER_ROLES.STOCK_MGT;
    const isProductionManager = user?.role === USER_ROLES.PRODUCTION_MGT;
    const isClient = user?.role === USER_ROLES.CLIENT;
    const isReceptionist = user?.role === USER_ROLES.RECEPTIONIST;
    const isAccountant = user?.role === USER_ROLES.ACCOUNTANT;
    
    switch (activePage) {
      case 'dashboard':
        // Route to appropriate dashboard based on role
        if (isAdmin) {
          return <AdminDashboard setActivePage={setActivePage} />;
        } else if (isStockManager) {
          return <StockManagerDashboard setActivePage={setActivePage} />;
        } else if (isProductionManager) {
          return <ProductionManagerDashboard setActivePage={setActivePage} />;
        } else if (isReceptionist) {
          return <ReceptionistDashboard setActivePage={setActivePage} />;
        } else if (isClient) {
          return <ClientDashboard setActivePage={setActivePage} />;
        } else if (isAccountant) {
          return <AccountantDashboard setActivePage={setActivePage} />;
        } else {
          return <DashboardContent />;
        }
      
      // Admin Pages
      case 'users':
        return user.role === USER_ROLES.ADMIN ? <AdminUserManagement /> : <DashboardContent />;
      
      case 'feedback-management':
        return user.role === USER_ROLES.ADMIN ? 
          <AdminFeedbackManagement /> : <DashboardContent />;
      
      // Inventory Pages
      case 'suppliers':
        return <SupplierManagement />;
      
      case 'inventory':
        return <InventoryManagementPage />;
      
      case 'coils':
        return <CoilManagement />;
      
      case 'production':
        return <ProductionManagement />;
      
      case 'reports':
        return <InventoryReport />;
      
      // Orders & Sales
      case 'orders':
        return <OrdersAndSalesManagement />;
      
      case 'production-orders':
        return <OrderProductionManagement />;

      case 'accounts-management':
        return <AccountsManagementPage />;

      case 'financial-statements':
        return <FinancialStatementsPage />;

      case 'financial-report':
        return <FinancialReportPage />;
            
      // Production Reports
      case 'production-report':
        return <ProductionPerformanceReport />;
      
      // Client Pages
      case 'client-dashboard':
        return <ClientDashboard setActivePage={setActivePage} />;
      
      case 'new-order':
        return <NewClientOrder setActivePage={setActivePage} />;
      
      case 'my-orders':
        return <MyOrders />;
      
      case 'my-feedback':
        return <MyFeedback />;
      
      // Receptionist Pages
      case 'online-orders':
        return user.role === USER_ROLES.RECEPTIONIST || user.role === USER_ROLES.ADMIN ?
          <OnlineOrders /> : <DashboardContent />;

      case 'receptionist-reports':
        return user.role === USER_ROLES.RECEPTIONIST || user.role === USER_ROLES.ADMIN ?
          <ReceptionistPerformanceReport /> : <DashboardContent />;
      
      // Employee Management
      case 'employees':
        return <EmployeeManagement />;

      case 'attendance':
        return <AttendanceManagement />;
      
      // Payroll Management
      case 'payroll':
        return <PayrollManagement />;

      case 'expenses':
        return <ExpenseManagement />;
      
      // Settings
      case 'settings':
        return <SettingsPage />;

      // ✅ NEW: Admin Reports Group
      case 'admin-report':
        return <AdminComprehensiveReport />;

      case 'predictive-analytics':
        return <PredictiveAnalyticsPage />;

      default:
        // Default case - route to appropriate dashboard
        if (isAdmin) {
          return <AdminDashboard setActivePage={setActivePage} />;
        } else if (isStockManager) {
          return <StockManagerDashboard setActivePage={setActivePage} />;
        } else if (isProductionManager) {
          return <ProductionManagerDashboard setActivePage={setActivePage} />;
        } else if (isClient) {
          return <ClientDashboard setActivePage={setActivePage} />;
        } else {
          return <DashboardContent />;
        }
    }
  };

  return (
    <DashboardLayout 
      activePage={activePage} 
      setActivePage={setActivePage}
    >
      {renderPageContent()}
    </DashboardLayout>
  );
};

const App = () => {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <NotificationProvider>
      <AppContent />
    </NotificationProvider>
  );
};

export default App;