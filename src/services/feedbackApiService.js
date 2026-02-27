const API_BASE_URL = 'http://localhost:8080/api';

class FeedbackApiService {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      const contentType = response.headers.get('content-type');
      let data;
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        if (typeof data === 'object' && data.message) {
          throw new Error(data.message);
        }
        if (typeof data === 'string' && data.trim()) {
          throw new Error(data);
        }
        throw new Error(`Request failed with status ${response.status}`);
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // ==================== CLIENT ENDPOINTS ====================

  // Submit feedback
  async submitFeedback(token, feedbackData) {
    return this.request('/feedback', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(feedbackData),
    });
  }

  // Get my feedback
  async getMyFeedback(token) {
    return this.request('/feedback/my-feedback', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get feedback for specific order
  async getFeedbackForOrder(token, orderId) {
    try {
      return await this.request(`/feedback/order/${orderId}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (error) {
      // Handle 204 No Content response
      if (error.message.includes('204')) {
        return null;
      }
      throw error;
    }
  }

  // Mark feedback response as seen
  async markResponseAsSeen(token, feedbackId) {
    return this.request(`/feedback/${feedbackId}/mark-seen`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    });
  }

  // Get unread response count
  async getUnreadCount(token) {
    const data = await this.request('/feedback/unread-count', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    return data.unreadCount;
  }

  // ==================== ADMIN ENDPOINTS ====================

  // Get all feedback
  async getAllFeedback(token) {
    return this.request('/feedback', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get feedback by sentiment
  async getFeedbackBySentiment(token, sentiment) {
    return this.request(`/feedback/sentiment/${sentiment}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get negative feedback needing response
  async getNegativeFeedbackNeedingResponse(token) {
    return this.request('/feedback/needs-response', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Respond to feedback
  // @param responseText - The response message as a plain string
  async respondToFeedback(token, feedbackId, responseText) {
    return this.request(`/feedback/${feedbackId}/respond`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ response: responseText }),
    });
  }

  // Get feedback summary
  async getFeedbackSummary(token) {
    return this.request('/feedback/summary', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}

const feedbackApiService = new FeedbackApiService();
export default feedbackApiService;