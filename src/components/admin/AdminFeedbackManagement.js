import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Star, Loader, AlertCircle, Send, X, 
  Filter, TrendingUp, TrendingDown, Minus, Eye, CheckCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import feedbackApiService from '../../services/feedbackApiService';

const AdminFeedbackManagement = () => {
  const { token } = useAuth();
  const [feedbackList, setFeedbackList] = useState([]);
  const [filteredFeedback, setFilteredFeedback] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [sentimentFilter, setSentimentFilter] = useState('ALL');
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [responding, setResponding] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [sentimentFilter, feedbackList]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [feedbacks, summaryData] = await Promise.all([
        feedbackApiService.getAllFeedback(token),
        feedbackApiService.getFeedbackSummary(token)
      ]);
      setFeedbackList(feedbacks);
      setSummary(summaryData);
    } catch (err) {
      setError('Failed to load feedback: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...feedbackList];

    if (sentimentFilter !== 'ALL') {
      result = result.filter(f => f.sentiment === sentimentFilter);
    }

    setFilteredFeedback(result);
  };

  const handleRespond = async (e) => {
    e.preventDefault();
    setResponding(true);
    setError('');

    try {
      // ✅ FIX: Pass responseText as a string, not an object
      await feedbackApiService.respondToFeedback(token, selectedFeedback.id, responseText);
      
      setSuccess('Response submitted successfully!');
      setShowResponseModal(false);
      setSelectedFeedback(null);
      setResponseText('');
      fetchData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setResponding(false);
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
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
        return 'bg-green-100 text-green-800';
      case 'NEUTRAL':
        return 'bg-yellow-100 text-yellow-800';
      case 'NEGATIVE':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'POSITIVE':
        return <TrendingUp className="w-4 h-4" />;
      case 'NEUTRAL':
        return <Minus className="w-4 h-4" />;
      case 'NEGATIVE':
        return <TrendingDown className="w-4 h-4" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-12 h-12 text-primary-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Customer Feedback</h1>
        <p className="text-gray-600 mt-1">Manage and respond to customer feedback</p>
      </div>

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

      {/* Summary Stats */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Total Feedback</p>
            <p className="text-3xl font-bold text-gray-800">{summary.totalFeedback}</p>
          </div>
          <div className="bg-green-50 rounded-xl shadow-sm border border-green-200 p-4">
            <p className="text-sm text-green-700 mb-1">Positive</p>
            <p className="text-3xl font-bold text-green-600">{summary.positiveFeedback}</p>
          </div>
          <div className="bg-yellow-50 rounded-xl shadow-sm border border-yellow-200 p-4">
            <p className="text-sm text-yellow-700 mb-1">Neutral</p>
            <p className="text-3xl font-bold text-yellow-600">{summary.neutralFeedback}</p>
          </div>
          <div className="bg-red-50 rounded-xl shadow-sm border border-red-200 p-4">
            <p className="text-sm text-red-700 mb-1">Negative</p>
            <p className="text-3xl font-bold text-red-600">{summary.negativeFeedback}</p>
          </div>
          <div className="bg-orange-50 rounded-xl shadow-sm border border-orange-200 p-4">
            <p className="text-sm text-orange-700 mb-1">Needs Response</p>
            <p className="text-3xl font-bold text-orange-600">{summary.unresolvedNegative}</p>
          </div>
        </div>
      )}

      {/* Average Rating */}
      {summary && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl shadow-sm border-2 border-blue-200 p-6">
          <div className="flex items-center justify-center gap-4">
            <div className="text-center">
              <p className="text-sm text-blue-700 mb-2">Average Rating</p>
              <div className="flex items-center gap-3">
                <p className="text-5xl font-bold text-blue-600">{summary.averageRating.toFixed(1)}</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-6 h-6 ${
                        star <= Math.round(summary.averageRating)
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={sentimentFilter}
            onChange={(e) => setSentimentFilter(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
          >
            <option value="ALL">All Feedback</option>
            <option value="POSITIVE">Positive Only</option>
            <option value="NEUTRAL">Neutral Only</option>
            <option value="NEGATIVE">Negative Only</option>
          </select>
        </div>
        <p className="text-sm text-gray-600 mt-3">
          Showing {filteredFeedback.length} of {feedbackList.length} feedback
        </p>
      </div>

      {/* Feedback List */}
      <div className="space-y-4">
        {filteredFeedback.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No feedback found</p>
          </div>
        ) : (
          filteredFeedback.map((feedback) => (
            <div
              key={feedback.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200 bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-semibold text-gray-800">{feedback.clientName}</span>
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getSentimentColor(feedback.sentiment)}`}>
                        {getSentimentIcon(feedback.sentiment)}
                        {feedback.sentiment}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>Order: {feedback.orderNumber}</span>
                      <span>{new Date(feedback.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {renderStars(feedback.rating)}
                </div>
              </div>

              {/* Customer Comment */}
              {feedback.comment && (
                <div className="p-6 bg-blue-50">
                  <p className="text-sm text-blue-700 font-medium mb-2">Customer Comment:</p>
                  <p className="text-gray-800">{feedback.comment}</p>
                </div>
              )}

              {/* Admin Response or Action */}
              {feedback.adminResponse ? (
                <div className="p-6 bg-green-50 border-t border-gray-200">
                  <p className="text-sm text-green-700 font-medium mb-2">Your Response:</p>
                  <p className="text-gray-800 mb-2">{feedback.adminResponse}</p>
                  <p className="text-sm text-green-600">
                    Responded by {feedback.respondedBy} on{' '}
                    {new Date(feedback.respondedAt).toLocaleString()}
                  </p>
                </div>
              ) : (
                <div className="p-6 bg-yellow-50 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-yellow-800">⚠️ No response yet</p>
                    <button
                      onClick={() => {
                        setSelectedFeedback(feedback);
                        setShowResponseModal(true);
                      }}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Respond
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Response Modal */}
      {showResponseModal && selectedFeedback && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Respond to Feedback</h2>
              <button
                onClick={() => {
                  setShowResponseModal(false);
                  setSelectedFeedback(null);
                  setResponseText('');
                }}
                className="p-2 hover:bg-gray-100 rounded-lg"
                disabled={responding}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Feedback Info */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-semibold text-gray-800">{selectedFeedback.clientName}</p>
                  <p className="text-sm text-gray-600">{selectedFeedback.orderNumber}</p>
                </div>
                {renderStars(selectedFeedback.rating)}
              </div>
              {selectedFeedback.comment && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-sm text-gray-700">{selectedFeedback.comment}</p>
                </div>
              )}
            </div>

            {/* Response Form */}
            <form onSubmit={handleRespond} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Response *
                </label>
                <textarea
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                  rows="6"
                  placeholder="Write your response to the customer..."
                  required
                  disabled={responding}
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowResponseModal(false);
                    setSelectedFeedback(null);
                    setResponseText('');
                  }}
                  disabled={responding}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={responding || !responseText.trim()}
                  className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {responding ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Send Response
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminFeedbackManagement;