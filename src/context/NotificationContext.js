import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { useAuth } from './AuthContext';
import orderApiService from '../services/orderApiService';
import clientOrderApiService from '../services/clientOrderApiService';
import feedbackApiService from '../services/feedbackApiService';
import { USER_ROLES } from '../utils/constants';

const NotificationContext = createContext(null);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState({
    paidOrders: 0,
    finishedOrders: 0,
    pendingApprovals: 0,
    // CLIENT NOTIFICATIONS
    preparingOrders: 0,
    readyForPickupOrders: 0,
    feedbackResponses: 0
  });

  // Track seen notifications in localStorage
  const getSeenKey = (userId) => `seen_notifications_${userId}`;

  const getSeenNotifications = useCallback(() => {
    if (!user?.id) return { orders: [], feedback: [] };
    try {
      const stored = localStorage.getItem(getSeenKey(user.id));
      return stored ? JSON.parse(stored) : { orders: [], feedback: [] };
    } catch {
      return { orders: [], feedback: [] };
    }
  }, [user?.id]);

  const saveSeenNotifications = useCallback((seen) => {
    if (!user?.id) return;
    try {
      localStorage.setItem(getSeenKey(user.id), JSON.stringify(seen));
    } catch (error) {
      console.error('Failed to save seen notifications:', error);
    }
  }, [user?.id]);

  // Check if user is production manager or admin
  const isProductionManager = user?.role === USER_ROLES.PRODUCTION_MGT || user?.role === USER_ROLES.ADMIN;
  // Check if user is receptionist or admin
  const isReceptionist = user?.role === USER_ROLES.RECEPTIONIST || user?.role === USER_ROLES.ADMIN;
  // Check if user is stock manager or admin
  const isStockManager = user?.role === USER_ROLES.STOCK_MGT || user?.role === USER_ROLES.ADMIN;
  // Check if user is client
  const isClient = user?.role === USER_ROLES.CLIENT;

  const fetchNotifications = useCallback(async () => {
    if (!token || !user) return;

    try {
      // Fetch staff notifications
      if (isProductionManager || isReceptionist) {
        const [allOrders] = await Promise.all([
          orderApiService.getAllOrders(token)
        ]);

        // Count paid orders (for production managers)
        const paidOrdersCount = allOrders.filter(order => order.status === 'PAID').length;

        // Count finished orders (for receptionists)
        const finishedOrdersCount = allOrders.filter(order => order.status === 'FINISHED').length;

        setNotifications(prev => ({
          ...prev,
          paidOrders: paidOrdersCount,
          finishedOrders: finishedOrdersCount,
        }));
      }

      // Fetch client notifications
      if (isClient) {
        const [myOrders, myFeedback] = await Promise.all([
          clientOrderApiService.getMyOrders(token),
          feedbackApiService.getMyFeedback(token)
        ]);

        const seenData = getSeenNotifications();

        // Filter out orders that have been seen
        const unseenPreparingOrders = myOrders.filter(order => 
          order.orderStatus === 'PREPARING' && !seenData.orders.includes(order.id)
        );

        const unseenReadyOrders = myOrders.filter(order => 
          order.orderStatus === 'READY_FOR_PICKUP' && !seenData.orders.includes(order.id)
        );

        // ✅ CRITICAL FIX: Count feedback with unread responses based on backend's responseSeenByClient field
        // This relies on the database field (responseSeenByClient), not localStorage
        // When admin responds, responseSeenByClient is set to false in the backend
        // When user clicks "Mark as Read", the backend sets it to true
        const unseenFeedbackWithResponse = myFeedback.filter(feedback => 
          feedback.adminResponse && 
          feedback.adminResponse.trim() !== '' && 
          feedback.responseSeenByClient === false  // ✅ Backend tracks this
        );

        console.log('📊 Feedback Notification Debug:', {
          totalFeedback: myFeedback.length,
          withAdminResponse: myFeedback.filter(f => f.adminResponse).length,
          unseenCount: unseenFeedbackWithResponse.length,
          unseenIds: unseenFeedbackWithResponse.map(f => f.id)
        });

        setNotifications(prev => ({
          ...prev,
          preparingOrders: unseenPreparingOrders.length,
          readyForPickupOrders: unseenReadyOrders.length,
          feedbackResponses: unseenFeedbackWithResponse.length
        }));
      }

    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  }, [token, user, isProductionManager, isReceptionist, isClient, getSeenNotifications]);

  // Fetch notifications on mount and when user/token changes
  useEffect(() => {
    if (user && token) {
      fetchNotifications();
      
      // Poll for updates every 30 seconds
      const interval = setInterval(fetchNotifications, 30000);
      
      return () => clearInterval(interval);
    }
  }, [user, token, fetchNotifications]);

  // Function to manually refresh notifications
  const refreshNotifications = useCallback(() => {
    return fetchNotifications();
  }, [fetchNotifications]);

  // Function to update pending approvals (called from inventory management)
  const updatePendingApprovals = useCallback((count) => {
    setNotifications(prev => ({
      ...prev,
      pendingApprovals: count
    }));
  }, []);

  // Mark order notifications as seen
  const markOrdersAsSeen = useCallback(async (orderIds) => {
    if (!user?.id || !Array.isArray(orderIds) || orderIds.length === 0) return;
    
    const seenData = getSeenNotifications();
    const newSeenOrders = [...new Set([...seenData.orders, ...orderIds])];
    
    saveSeenNotifications({
      ...seenData,
      orders: newSeenOrders
    });

    // Refresh notifications to update counts
    await fetchNotifications();
  }, [user?.id, getSeenNotifications, saveSeenNotifications, fetchNotifications]);

  // ❌ REMOVED: markFeedbackAsSeen from localStorage 
  // ✅ NEW: Feedback "seen" status is now managed entirely by the backend
  // When user clicks "Mark as Read", it calls the API which updates responseSeenByClient in DB
  // The notification count automatically updates when refreshNotifications() is called

  // Calculate total notification count based on user role
  const getTotalNotifications = useCallback(() => {
    let total = 0;
    
    if (isProductionManager) {
      total += notifications.paidOrders;
    }
    
    if (isReceptionist) {
      total += notifications.finishedOrders;
    }
    
    if (isStockManager) {
      total += notifications.pendingApprovals;
    }

    // CLIENT NOTIFICATIONS
    if (isClient) {
      total += notifications.preparingOrders;
      total += notifications.readyForPickupOrders;
      total += notifications.feedbackResponses;
    }
    
    return total;
  }, [notifications, isProductionManager, isReceptionist, isStockManager, isClient]);

  // Get notification count for a specific page
  const getPageNotifications = useCallback((pageId) => {
    switch (pageId) {
      case 'orders':
        if (isReceptionist) {
          return notifications.finishedOrders;
        }
        return 0;
      case 'production-orders':
        if (isProductionManager) {
          return notifications.paidOrders;
        }
        return 0;
      case 'inventory':
        if (isStockManager) {
          return notifications.pendingApprovals;
        }
        return 0;
      // CLIENT PAGES
      case 'my-orders':
        if (isClient) {
          return notifications.preparingOrders + notifications.readyForPickupOrders;
        }
        return 0;
      case 'my-feedback':
        if (isClient) {
          return notifications.feedbackResponses;
        }
        return 0;
      default:
        return 0;
    }
  }, [notifications, isProductionManager, isReceptionist, isStockManager, isClient]);

  const value = {
    notifications,
    refreshNotifications,
    updatePendingApprovals,
    getTotalNotifications,
    getPageNotifications,
    markOrdersAsSeen,
    // markFeedbackAsSeen removed - handled by backend now
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};