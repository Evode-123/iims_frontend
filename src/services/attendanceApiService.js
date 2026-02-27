const API_BASE_URL = 'http://localhost:8080/api';

class AttendanceApiService {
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

  // ==================== MARK ATTENDANCE ====================

  /**
   * Mark attendance for a single employee
   */
  async markAttendance(token, attendanceData) {
    return this.request('/attendance/mark', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(attendanceData),
    });
  }

  /**
   * Mark attendance for multiple employees at once
   */
  async markBulkAttendance(token, attendanceDataArray) {
    return this.request('/attendance/mark-bulk', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(attendanceDataArray),
    });
  }

  /**
   * Update existing attendance record
   */
  async updateAttendance(token, attendanceId, updateData) {
    return this.request(`/attendance/${attendanceId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(updateData),
    });
  }

  // ==================== LEAVE MANAGEMENT ====================

  /**
   * Approve new leave for an employee (admin only).
   * Will throw if the employee is already on leave — use extendLeave instead.
   */
  async approveLeave(token, leaveData) {
    return this.request('/attendance/approve-leave', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(leaveData),
    });
  }

  /**
   * Extend the leave period for an employee already on leave (admin only).
   * - newEndDate must be after the employee's current leave end date.
   * - Automatically creates attendance records for the extension gap.
   * - Deducts additional days from annual leave balance (ON_LEAVE type only).
   *
   * @param {string} token
   * @param {{ employeeId: number, newEndDate: string, reason: string }} data
   */
  async extendLeave(token, data) {
    return this.request('/attendance/extend-leave', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
  }

  /**
   * Mark an employee as returned from leave (admin only).
   * If returning early, the backend will:
   *   - Delete future leave attendance records (after today)
   *   - Refund unused annual leave days back to the employee's balance
   *   - Set employee status back to ACTIVE
   *
   * @param {string} token
   * @param {number} employeeId
   */
  async returnFromLeave(token, employeeId) {
    return this.request(`/attendance/return-from-leave/${employeeId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== VIEW ATTENDANCE ====================

  /**
   * Get today's attendance
   */
  async getTodaysAttendance(token) {
    return this.request('/attendance/today', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Get employees who haven't been marked present today
   */
  async getPendingToday(token) {
    return this.request('/attendance/pending-today', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Get attendance for a specific date
   */
  async getAttendanceByDate(token, date) {
    return this.request(`/attendance/date/${date}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Get attendance for date range
   */
  async getAttendanceByDateRange(token, startDate, endDate) {
    return this.request(`/attendance/range?startDate=${startDate}&endDate=${endDate}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Get employee's attendance for a specific month
   */
  async getEmployeeAttendanceForMonth(token, employeeId, year, month) {
    return this.request(`/attendance/employee/${employeeId}/month?year=${year}&month=${month}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // ==================== STATISTICS & REPORTS ====================

  /**
   * Get late employees today
   */
  async getLateToday(token) {
    return this.request('/attendance/today/late', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Get absent employees today
   */
  async getAbsentToday(token) {
    return this.request('/attendance/today/absent', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Get employees on leave today
   */
  async getOnLeaveToday(token) {
    return this.request('/attendance/today/on-leave', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /**
   * Get attendance statistics for a date
   */
  async getStatistics(token, date) {
    return this.request(`/attendance/statistics?date=${date}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}

const attendanceApiService = new AttendanceApiService();
export default attendanceApiService;