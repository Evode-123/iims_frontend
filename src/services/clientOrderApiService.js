const API_BASE_URL = 'http://localhost:8080/api';

class ClientOrderApiService {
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

  // Check stock availability and get price
  async checkStock(token, quantity) {
    return this.request(`/client-orders/check-stock?quantity=${quantity}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ✅ NEW: Create order with PayPack payment
  async createOrderWithPayment(token, orderData) {
    console.log('Creating order with payment:', orderData);
    return this.request('/client-orders/with-payment', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(orderData),
    });
  }

  // Legacy: Create a new client order (kept for compatibility)
  async createOrder(token, orderData) {
    return this.request('/client-orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(orderData),
    });
  }

  // ✅ NEW: Confirm payment after customer completes mobile money payment
  async confirmPayment(token, paypackRef) {
    console.log('Confirming payment for ref:', paypackRef);
    return this.request(`/client-orders/confirm-payment/${paypackRef}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ✅ NEW: Check payment status
  async checkPaymentStatus(token, paypackRef) {
    console.log('Checking payment status for ref:', paypackRef);
    return this.request(`/client-orders/payment-status/${paypackRef}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get client's own orders
  async getMyOrders(token) {
    return this.request('/client-orders/my-orders', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Track specific order
  async trackOrder(token, orderNumber) {
    return this.request(`/client-orders/track/${orderNumber}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get client dashboard
  async getDashboard(token) {
    return this.request('/client-orders/dashboard', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Cancel order
  async cancelOrder(token, orderId, reason) {
    return this.request(`/client-orders/${orderId}/cancel?reason=${encodeURIComponent(reason || '')}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get client order price
  async getClientOrderPrice(token) {
    return this.request('/system-settings/client-order-price', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== ADMIN/STAFF ENDPOINTS ====================

  // Get all client orders (Admin, Stock Manager, Receptionist)
  async getAllClientOrders(token) {
    return this.request('/client-orders', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get new online orders (PAID status) for receptionist to process
  async getNewOnlineOrders(token) {
    return this.request('/client-orders/new-orders', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get orders by status
  async getOrdersByStatus(token, status) {
    return this.request(`/client-orders/status/${status}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Update order status (Stock Manager/Receptionist)
  async updateOrderStatus(token, orderId, status) {
    return this.request(`/client-orders/${orderId}/status?status=${status}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}

const clientOrderApiService = new ClientOrderApiService();
export default clientOrderApiService;