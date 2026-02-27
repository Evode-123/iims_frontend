const API_BASE_URL = 'http://localhost:8080/api';

class PayrollApiService {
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

  // ==================== PAYROLL GENERATION ====================

  async generatePayrollForEmployee(token, employeeId, year, month) {
    return this.request(`/payroll/generate/employee/${employeeId}?year=${year}&month=${month}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async generatePayrollForAllEmployees(token, year, month) {
    return this.request(`/payroll/generate/all?year=${year}&month=${month}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== PAYROLL QUERIES ====================

  async getPayrollsForMonth(token, year, month) {
    return this.request(`/payroll/month?year=${year}&month=${month}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getPendingPayrollsForMonth(token, year, month) {
    return this.request(`/payroll/month/pending?year=${year}&month=${month}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getPayrollById(token, id) {
    return this.request(`/payroll/${id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== PAYMENT PROCESSING ====================

  async processPayment(token, payrollId, paymentMethod) {
    return this.request(`/payroll/${payrollId}/process-payment?paymentMethod=${paymentMethod}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async processBulkPayment(token, payrollIds, paymentMethod) {
    return this.request(`/payroll/process-bulk?paymentMethod=${paymentMethod}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payrollIds),
    });
  }
}

const payrollApiService = new PayrollApiService();
export default payrollApiService;