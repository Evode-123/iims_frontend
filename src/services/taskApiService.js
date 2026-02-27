const API_BASE_URL = 'http://localhost:8080/api';

class TaskApiService {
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

  // ==================== TASK ENDPOINTS ====================

  // Start a task
  async startTask(token, taskId) {
    return this.request(`/tasks/${taskId}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Update task progress
  async updateTaskProgress(token, taskId, quantityCompleted) {
    return this.request(`/tasks/${taskId}/progress?quantityCompleted=${quantityCompleted}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Complete a task
  async completeTask(token, taskId, data) {
    return this.request(`/tasks/${taskId}/complete`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
  }

  // Cancel a task
  async cancelTask(token, taskId, reason) {
    return this.request(`/tasks/${taskId}/cancel?reason=${encodeURIComponent(reason)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get tasks for a specific shift
  async getTasksForShift(token, shift) {
    return this.request(`/tasks/shift/${shift}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get today's active tasks for a shift
  async getTodaysActiveTasksForShift(token, shift) {
    return this.request(`/tasks/shift/${shift}/active`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get overdue tasks
  async getOverdueTasks(token) {
    return this.request('/tasks/overdue', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get tasks by status
  async getTasksByStatus(token, status) {
    return this.request(`/tasks/status/${status}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get tasks by date range
  async getTasksByDateRange(token, startDate, endDate) {
    return this.request(`/tasks/range?startDate=${startDate}&endDate=${endDate}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get task by ID
  async getTaskById(token, taskId) {
    return this.request(`/tasks/${taskId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Get all tasks (for admin/production manager)
  async getAllTasks(token) {
    return this.request('/tasks', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}

const taskApiService = new TaskApiService();
export default taskApiService;