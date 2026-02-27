import { INVENTORY_API_BASE_URL } from '../utils/constants';

class InventoryApiService {
  async request(endpoint, options = {}) {
    const url = `${INVENTORY_API_BASE_URL}${endpoint}`;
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
        
        switch (response.status) {
          case 400:
            throw new Error('Invalid request. Please check your input and try again.');
          case 401:
            throw new Error('Authentication failed. Please login again.');
          case 403:
            throw new Error('You do not have permission to perform this action.');
          case 404:
            throw new Error('The requested resource was not found.');
          case 500:
            throw new Error('Server error. Please try again later.');
          default:
            throw new Error(`An error occurred (${response.status}). Please try again.`);
        }
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // ==================== STATISTICS ENDPOINT ====================

  async getInventoryStatistics(token) {
    return this.request('/statistics', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // ==================== STOCK ENTRY ENDPOINTS ====================

  async createStockEntry(token, entryData) {
    return this.request('/stock-entries', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(entryData),
    });
  }

  async getAllStockEntries(token) {
    return this.request('/stock-entries', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getStockEntryById(token, id) {
    return this.request(`/stock-entries/${id}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getStockEntriesBySupplier(token, supplierId) {
    return this.request(`/stock-entries/supplier/${supplierId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async deleteStockEntry(token, id) {
    return this.request(`/stock-entries/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // ==================== SUPPLIER ENDPOINTS ====================

  async createSupplier(token, supplierData) {
    return this.request('/suppliers', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(supplierData),
    });
  }

  async getAllSuppliers(token) {
    return this.request('/suppliers', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getSupplierById(token, id) {
    return this.request(`/suppliers/${id}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async updateSupplier(token, id, supplierData) {
    return this.request(`/suppliers/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(supplierData),
    });
  }

  async deleteSupplier(token, id) {
    return this.request(`/suppliers/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // ==================== COIL ENDPOINTS ====================

  async getAllCoils(token) {
    return this.request('/coils', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getCoilById(token, id) {
    return this.request(`/coils/${id}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getCoilsByStatus(token, status) {
    return this.request(`/coils/status/${status}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getCoilsByColor(token, color) {
    return this.request(`/coils/color/${color}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async updateCoilRemainingLength(token, id, remainingLength) {
    return this.request(`/coils/${id}/remaining-length?remainingLength=${remainingLength}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async deleteCoil(token, id) {
    return this.request(`/coils/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // Add this method to your inventoryApiService.js

    async getInventoryReport(token, startDate, endDate) {
    let url = '/report';
    const params = new URLSearchParams();
    
    if (startDate) {
        params.append('startDate', startDate);
    }
    if (endDate) {
        params.append('endDate', endDate);
    }
    
    if (params.toString()) {
        url += '?' + params.toString();
    }
    
    return this.request(url, {
        method: 'GET',
        headers: {
        Authorization: `Bearer ${token}`,
        },
    });
    }

  async getProductionCapacity(token) {
    return this.request('/production-capacity', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getProductionPerformanceReport(token, startDate, endDate) {
    let url = '/production-performance-report';
    const params = new URLSearchParams();
    
    if (startDate) {
      params.append('startDate', startDate);
    }
    if (endDate) {
      params.append('endDate', endDate);
    }
    
    if (params.toString()) {
      url += '?' + params.toString();
    }
    
    return this.request(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getInventoryForecast(token, daysAhead = 30) {
    return this.request(`/forecast?daysAhead=${daysAhead}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // ==================== ROOFING SHEET ENDPOINTS ====================

  async createRoofingSheet(token, sheetData) {
    return this.request('/roofing-sheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(sheetData),
    });
  }

  async getAllRoofingSheets(token) {
    return this.request('/roofing-sheets', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getRoofingSheetById(token, id) {
    return this.request(`/roofing-sheets/${id}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getApprovedRoofingSheets(token) {
    return this.request('/roofing-sheets/approved', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getPendingApprovals(token) {
    return this.request('/roofing-sheets/pending-approvals', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async approveProduction(token, id, approvalData) {
    return this.request(`/roofing-sheets/${id}/approve`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(approvalData),
    });
  }

  async getProductionStockInfo(token) {
    return this.request('/production-stock-info', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async deleteRoofingSheet(token, id) {
    return this.request(`/roofing-sheets/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
}

const inventoryApiService = new InventoryApiService();
export default inventoryApiService;