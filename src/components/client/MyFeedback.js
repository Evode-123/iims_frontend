import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Star, Loader, AlertCircle, Calendar, 
  Package, CheckCircle, Send, X, Plus, Edit, Bell, EyeOff, Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import feedbackApiService from '../../services/feedbackApiService';
import clientOrderApiService from '../../services/clientOrderApiService';

const MyFeedback = () => {
  const { token } = useAuth();
  const { refreshNotifications } = useNotifications();
  const [feedbackList, setFeedbackList] = useState([]);
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Feedback modal state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isGeneralFeedback, setIsGeneralFeedback] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [feedbacks, orders] = await Promise.all([
        feedbackApiService.getMyFeedback(token),
        clientOrderApiService.getMyOrders(token)
      ]);
      
      setFeedbackList(feedbacks);
      
      // Get delivered orders that don't have feedback yet
      const feedbackOrderIds = feedbacks.map(f => f.clientOrderId).filter(Boolean);
      const ordersWithoutFeedback = orders.filter(
        order => order.orderStatus === 'DELIVERED' && !feedbackOrderIds.includes(order.id)
      );
      setDeliveredOrders(ordersWithoutFeedback);
      
      // Refresh notifications after fetching feedback
      await refreshNotifications();
    } catch (err) {
      setError('Failed to load feedback: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    
    if (rating === 0) {
      setError('Please select a rating');
      return;
    }

    // For general feedback, comment is required
    if (isGeneralFeedback && !comment.trim()) {
      setError('Please provide a comment for general feedback');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const feedbackData = {
        rating: rating,
        comment: comment.trim() || null,
        isAnonymous: isAnonymous
      };

      // Only add clientOrderId if it's not general feedback
      if (!isGeneralFeedback && selectedOrder) {
        feedbackData.clientOrderId = selectedOrder.id;
      }

      await feedbackApiService.submitFeedback(token, feedbackData);

      setSuccess('✓ Feedback submitted successfully!');
      setShowFeedbackModal(false);
      setSelectedOrder(null);
      setIsGeneralFeedback(false);
      setRating(0);
      setComment('');
      setIsAnonymous(false);
      await fetchData(); // This will also refresh notifications
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openGeneralFeedbackModal = () => {
    setIsGeneralFeedback(true);
    setSelectedOrder(null);
    setRating(0);
    setComment('');
    setIsAnonymous(false);
    setShowFeedbackModal(true);
  };

  const openOrderFeedbackModal = (order) => {
    setIsGeneralFeedback(false);
    setSelectedOrder(order);
    setRating(0);
    setComment('');
    setIsAnonymous(false);
    setShowFeedbackModal(true);
  };

  // ✅ FIXED: Mark individual feedback as read with proper notification refresh
  const handleMarkAsRead = async (feedbackId) => {
    try {
      // Call backend API to mark as seen
      await feedbackApiService.markResponseAsSeen(token, feedbackId);
      
      // Update local state immediately for UI feedback
      setFeedbackList(prevList =>
        prevList.map(f =>
          f.id === feedbackId
            ? { ...f, responseSeenByClient: true, responseSeenAt: new Date().toISOString() }
            : f
        )
      );
      
      setSuccess('✓ Marked as read');
      
      // ✅ CRITICAL: Refresh notifications count - this will update the notification badge
      await refreshNotifications();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error marking as read:', err);
      setError('Failed to mark as read: ' + err.message);
      setTimeout(() => setError(''), 3000);
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-5 h-5 ${
              star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'POSITIVE':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'NEUTRAL':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'NEGATIVE':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Check if feedback has unread admin response (from database)
  const hasUnreadResponse = (feedback) => {
    return feedback.adminResponse && 
           feedback.adminResponse.trim() !== '' && 
           !feedback.responseSeenByClient;
  };

  // Count total unread responses
  const unreadResponseCount = feedbackList.filter(hasUnreadResponse).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading your feedback...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with General Feedback Button */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">My Feedback</h1>
          <p className="text-gray-600 mt-1">View your feedback and our responses</p>
        </div>
        <button
          onClick={openGeneralFeedbackModal}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 font-medium"
        >
          <Edit className="w-5 h-5" />
          <span className="hidden sm:inline">Give General Feedback</span>
          <span className="sm:inline md:hidden">Feedback</span>
        </button>
      </div>

      {/* Global Notification Banner for Unread Responses */}
      {unreadResponseCount > 0 && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border-2 border-green-200 p-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Bell className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-green-900 mb-1">
                New Responses from Our Team
              </h3>
              <p className="text-sm text-green-800">
                We've responded to <span className="font-medium">{unreadResponseCount}</span> of your feedback submission{unreadResponseCount !== 1 ? 's' : ''}. Check them out below and mark as read!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Success/Error Messages */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span className="flex-1">{success}</span>
          <button onClick={() => setSuccess('')} className="flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Feedback List */}
      {feedbackList.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No feedback yet</p>
          <p className="text-gray-400 text-sm mb-4">
            Share your experience with us by giving general feedback or rating your delivered orders
          </p>
          <button
            onClick={openGeneralFeedbackModal}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors inline-flex items-center gap-2"
          >
            <Edit className="w-5 h-5" />
            Give General Feedback
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {feedbackList.map((feedback) => {
            const hasUnread = hasUnreadResponse(feedback);
            
            return (
              <div
                key={feedback.id}
                className={`bg-white rounded-xl shadow-sm border overflow-hidden transition-all ${
                  hasUnread 
                    ? 'border-green-400 ring-2 ring-green-200' 
                    : 'border-gray-200'
                }`}
              >
                {/* Unread Badge */}
                {hasUnread && (
                  <div className="bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-white">
                      <Bell className="w-4 h-4 animate-pulse" />
                      <span className="text-sm font-semibold">New Response from Our Team!</span>
                    </div>
                  </div>
                )}

                {/* Feedback Header */}
                <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        {feedback.isGeneralFeedback ? (
                          <>
                            <MessageSquare className="w-5 h-5 text-gray-600" />
                            <span className="font-semibold text-gray-800">General Feedback</span>
                          </>
                        ) : (
                          <>
                            <Package className="w-5 h-5 text-gray-600" />
                            <span className="font-semibold text-gray-800">{feedback.orderNumber}</span>
                          </>
                        )}
                        {feedback.isAnonymous && (
                          <span className="flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full border border-purple-200">
                            <EyeOff className="w-3 h-3" />
                            Anonymous
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {renderStars(feedback.rating)}
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getSentimentColor(feedback.sentiment)}`}>
                          {feedback.sentiment}
                        </span>
                      </div>
                    </div>
                    <div className="text-right text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(feedback.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Your Comment */}
                {feedback.comment && (
                  <div className="p-6 bg-gray-50 border-b border-gray-200">
                    <p className="text-sm text-gray-600 mb-2 font-medium">Your Comment:</p>
                    <p className="text-gray-800">{feedback.comment}</p>
                  </div>
                )}

                {/* Admin Response */}
                {feedback.adminResponse ? (
                  <div className={`p-6 border-l-4 ${
                    hasUnread 
                      ? 'bg-green-50 border-green-600' 
                      : 'bg-gray-50 border-gray-300'
                  }`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        hasUnread ? 'bg-green-600' : 'bg-gray-400'
                      }`}>
                        <CheckCircle className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <p className={`font-semibold ${
                            hasUnread ? 'text-green-900' : 'text-gray-900'
                          }`}>
                            Our Response
                            {hasUnread && (
                              <span className="ml-2 px-2 py-0.5 bg-green-200 text-green-800 text-xs rounded-full">
                                NEW
                              </span>
                            )}
                          </p>
                          <p className={`text-sm ${
                            hasUnread ? 'text-green-700' : 'text-gray-600'
                          }`}>
                            {new Date(feedback.respondedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <p className={hasUnread ? 'text-green-800' : 'text-gray-800'}>
                          {feedback.adminResponse}
                        </p>
                        {feedback.respondedBy && (
                          <p className={`text-sm mt-2 ${
                            hasUnread ? 'text-green-600' : 'text-gray-600'
                          }`}>
                            - {feedback.respondedBy}
                          </p>
                        )}
                        
                        {/* Mark as Read Button */}
                        {hasUnread && (
                          <div className="mt-4 pt-4 border-t border-green-200">
                            <button
                              onClick={() => handleMarkAsRead(feedback.id)}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2 font-medium text-sm"
                            >
                              <Check className="w-4 h-4" />
                              Mark as Read
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 bg-yellow-50">
                    <div className="flex items-center gap-2 text-yellow-800">
                      <Loader className="w-5 h-5 animate-pulse" />
                      <span className="text-sm">
                        We're reviewing your feedback. We'll respond soon!
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delivered Orders Without Feedback - BELOW FEEDBACK LIST */}
      {deliveredOrders.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200 p-6">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                Rate Your Delivered Orders
              </h3>
              <p className="text-blue-800 text-sm">
                You have {deliveredOrders.length} delivered order{deliveredOrders.length !== 1 ? 's' : ''} waiting for your feedback
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {deliveredOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-lg p-4 border border-blue-200">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Package className="w-5 h-5 text-gray-600" />
                      <span className="font-semibold text-gray-800">{order.orderNumber}</span>
                    </div>
                    <div className="text-sm text-gray-600">
                      {order.quantity} sheets • {parseFloat(order.totalAmount).toLocaleString()} RWF
                      <span className="mx-2">•</span>
                      Delivered: {new Date(order.orderDate).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    onClick={() => openOrderFeedbackModal(order)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
                  >
                    <Plus className="w-4 h-4" />
                    Rate Order
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b border-gray-200 rounded-t-2xl flex items-center justify-between z-10">
              <h2 className="text-2xl font-bold text-gray-800">
                {isGeneralFeedback ? 'Share Your Feedback' : 'Rate Your Order'}
              </h2>
              <button 
                onClick={() => {
                  setShowFeedbackModal(false);
                  setSelectedOrder(null);
                  setIsGeneralFeedback(false);
                  setRating(0);
                  setComment('');
                  setIsAnonymous(false);
                  setError('');
                }} 
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                disabled={submitting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className={`mb-6 p-4 rounded-lg border ${
                isGeneralFeedback 
                  ? 'bg-purple-50 border-purple-200' 
                  : 'bg-blue-50 border-blue-200'
              }`}>
                {isGeneralFeedback ? (
                  <>
                    <div className="flex items-center gap-2 mb-2">
                      <MessageSquare className="w-5 h-5 text-purple-700" />
                      <p className="font-semibold text-purple-900">General Feedback</p>
                    </div>
                    <p className="text-sm text-purple-800">
                      Share your overall experience with our service, not tied to a specific order
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-blue-700 mb-1">Order Number</p>
                    <p className="font-semibold text-blue-900">{selectedOrder?.orderNumber}</p>
                    <div className="text-sm text-blue-800 mt-2">
                      <p>Quantity: <span className="font-medium">{selectedOrder?.quantity} sheets</span></p>
                      <p>Total: <span className="font-medium">{parseFloat(selectedOrder?.totalAmount || 0).toLocaleString()} RWF</span></p>
                    </div>
                  </>
                )}
              </div>

              <form onSubmit={handleSubmitFeedback} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                    How would you rate {isGeneralFeedback ? 'our service' : 'this order'}? *
                  </label>
                  <div className="flex gap-2 justify-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoveredRating(star)}
                        onMouseLeave={() => setHoveredRating(0)}
                        className="focus:outline-none transition-transform hover:scale-110"
                        disabled={submitting}
                      >
                        <Star
                          className={`w-12 h-12 ${
                            star <= (hoveredRating || rating)
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-center text-sm font-medium text-gray-700 mt-3">
                    {rating === 0 && 'Select a rating'}
                    {rating === 1 && '⭐ Poor'}
                    {rating === 2 && '⭐⭐ Fair'}
                    {rating === 3 && '⭐⭐⭐ Good'}
                    {rating === 4 && '⭐⭐⭐⭐ Very Good'}
                    {rating === 5 && '⭐⭐⭐⭐⭐ Excellent'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tell us more {isGeneralFeedback ? '*' : '(Optional)'}
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
                    rows="4"
                    placeholder={isGeneralFeedback 
                      ? "Share your overall experience with our service..."
                      : "Share your experience with this order..."
                    }
                    disabled={submitting}
                    maxLength={500}
                    required={isGeneralFeedback}
                  />
                  <p className="text-xs text-gray-500 mt-1 text-right">{comment.length}/500</p>
                </div>

                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setIsAnonymous(!isAnonymous)}
                      className={`flex-shrink-0 w-12 h-6 rounded-full transition-colors relative ${
                        isAnonymous ? 'bg-purple-600' : 'bg-gray-300'
                      }`}
                      disabled={submitting}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                          isAnonymous ? 'transform translate-x-6' : ''
                        }`}
                      />
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <EyeOff className="w-4 h-4 text-purple-700" />
                        <p className="font-medium text-purple-900">Submit Anonymously</p>
                      </div>
                      <p className="text-sm text-purple-800">
                        Your identity will be hidden from staff. We'll still be able to respond to your feedback.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowFeedbackModal(false);
                      setSelectedOrder(null);
                      setIsGeneralFeedback(false);
                      setRating(0);
                      setComment('');
                      setIsAnonymous(false);
                      setError('');
                    }}
                    disabled={submitting}
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || rating === 0 || (isGeneralFeedback && !comment.trim())}
                    className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-semibold"
                  >
                    {submitting ? (
                      <>
                        <Loader className="w-5 h-5 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Submit Feedback
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyFeedback;