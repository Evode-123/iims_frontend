const API_BASE_URL = 'http://localhost:8080/api';

class EmployeeApiService {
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

  // ==================== EMPLOYEE MANAGEMENT ====================

  async createEmployee(token, employeeData) {
    return this.request('/employees', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(employeeData),
    });
  }

  async getAllEmployees(token) {
    return this.request('/employees/all', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getActiveEmployees(token) {
    return this.request('/employees/active', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getEmployeeById(token, id) {
    return this.request(`/employees/${id}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getEmployeesByDepartment(token, department) {
    return this.request(`/employees/department/${department}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getEmployeesByShift(token, shift) {
    return this.request(`/employees/shift/${shift}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async updateEmployee(token, id, updateData) {
    return this.request(`/employees/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(updateData),
    });
  }

  async updateEmployeeStatus(token, id, status, reason = '') {
    return this.request(`/employees/${id}/status?status=${status}&reason=${encodeURIComponent(reason)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async deleteEmployee(token, id) {
    return this.request(`/employees/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async approveLeave(token, employeeId, leaveData) {
    return this.request(`/employees/${employeeId}/approve-leave`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(leaveData),
    });
  }
}

const employeeApiService = new EmployeeApiService();
export default employeeApiService;