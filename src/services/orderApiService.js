import { API_BASE_URL } from '../utils/constants';

class OrderApiService {
  async request(endpoint, options = {}) {
    const url = `http://localhost:8080/api${endpoint}`;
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

  // Customer endpoints
  async searchCustomer(token, identifier) {
    return this.request(`/customers/search/${encodeURIComponent(identifier)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async createCustomer(token, customerData) {
    return this.request('/customers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(customerData),
    });
  }

  async getAllCustomers(token) {
    return this.request('/customers', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getCustomerById(token, id) {
    return this.request(`/customers/${id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ✅ ADD THIS METHOD - Update customer
  async updateCustomer(token, id, customerData) {
    return this.request(`/customers/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(customerData),
    });
  }

  // Add these methods to your orderApiService.js

    // Get orders by status
    async getOrdersByStatus(token, status) {
    return this.request(`/orders/status/${status}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
    });
    }

    // Get in-progress orders (alias for IN_PRODUCTION)
    async getInProgressOrders(token) {
    return this.request('/orders/in-production', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
    });
    }
  // Order endpoints
  async checkStock(token, params) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/orders/check-stock?${query}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async createOrder(token, orderData) {
    return this.request('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(orderData),
    });
  }

  async getPendingOrders(token) {
    return this.request('/orders/pending', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get PAID orders (ready for production)
  async getPaidOrders(token) {
    return this.request('/orders/paid', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get IN_PRODUCTION orders
  async getInProductionOrders(token) {
    return this.request('/orders/in-production', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Start production on a PAID order
  async startProduction(token, orderId, data) {
    return this.request(`/orders/${orderId}/start-production`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
  }

  async markAsPaid(token, orderId, paymentData) {
    return this.request(`/orders/${orderId}/mark-paid`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(paymentData),
    });
  }

  async editPendingOrder(token, orderId, orderData) {
    return this.request(`/orders/${orderId}/edit`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(orderData),
    });
  }

  async getFinishedOrders(token) {
    return this.request('/orders/finished', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ✅ Mark order production as finished (when production is complete)
  async finishProduction(token, orderId, data) {
    return this.request(`/orders/${orderId}/finish-production`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
  }

  async deliverOrder(token, orderId, deliveryData) {
    return this.request(`/orders/${orderId}/deliver`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(deliveryData),
    });
  }

  async getAllOrders(token) {
    return this.request('/orders', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getOrderById(token, orderId) {
    return this.request(`/orders/${orderId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Sale endpoints
  async getAvailableProducts(token) {
    return this.request('/sales/available-products', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async createSale(token, saleData) {
    return this.request('/sales', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(saleData),
    });
  }

  async getAllSales(token) {
    return this.request('/sales', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getSaleById(token, saleId) {
    return this.request(`/sales/${saleId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== ACCOUNTS RECEIVABLE ENDPOINTS ====================

  async getAllAccountsReceivable(token) {
    return this.request('/accounts-receivable', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getAccountsReceivableById(token, id) {
    return this.request(`/accounts-receivable/${id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getAccountsReceivableByCustomer(token, customerId) {
    return this.request(`/accounts-receivable/customer/${customerId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getUnpaidAccountsByCustomer(token, customerId) {
    return this.request(`/accounts-receivable/customer/${customerId}/unpaid`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getOverdueAccounts(token) {
    return this.request('/accounts-receivable/overdue', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async recordPayment(token, accountsReceivableId, paymentData) {
    return this.request(`/accounts-receivable/${accountsReceivableId}/record-payment`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(paymentData),
    });
  }

  async checkCustomerDebt(token, customerId, newCreditAmount) {
    const query = new URLSearchParams({
      customerId: customerId.toString(),
      newCreditAmount: newCreditAmount.toString()
    }).toString();
    return this.request(`/orders/check-customer-debt?${query}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getAccountsReceivableSummary(token) {
    return this.request('/accounts-receivable/summary', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== ACCOUNTS PAYABLE ENDPOINTS ====================

  async getAllAccountsPayable(token) {
    return this.request('/accounts-payable', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getAccountsPayableById(token, id) {
    return this.request(`/accounts-payable/${id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getAccountsPayableSummary(token) {
    return this.request('/accounts-payable/summary', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getOverduePayables(token) {
    return this.request('/accounts-payable/overdue', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getAllUnpaidPayables(token) {
    return this.request('/accounts-payable/unpaid', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getPayablesBySupplier(token, supplierId) {
    return this.request(`/accounts-payable/supplier/${supplierId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getUnpaidPayablesBySupplier(token, supplierId) {
    return this.request(`/accounts-payable/supplier/${supplierId}/unpaid`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async searchPayablesByVendor(token, vendorName) {
    return this.request(`/accounts-payable/search?vendorName=${encodeURIComponent(vendorName)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async createAccountsPayable(token, payableData) {
    return this.request('/accounts-payable', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payableData),
    });
  }

  async recordPayablePayment(token, payableId, paymentData) {
    return this.request(`/accounts-payable/${payableId}/record-payment`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(paymentData),
    });
  }

  async updateAccountsPayable(token, id, payableData) {
    return this.request(`/accounts-payable/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payableData),
    });
  }

  async deleteAccountsPayable(token, id) {
    return this.request(`/accounts-payable/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== CASH FLOW STATEMENT ENDPOINTS ====================

  async getCashFlowStatement(token, startDate, endDate) {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    return this.request(`/cash-flow/statement?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== PROFIT & LOSS STATEMENT ENDPOINTS ====================

  async getProfitLossStatement(token, startDate, endDate) {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    return this.request(`/profit-loss/statement?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Add this method to orderApiService.js
  async getExpenses(token, startDate, endDate) {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return this.request(`/expenses?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

}

const orderApiService = new OrderApiService();
export default orderApiService;