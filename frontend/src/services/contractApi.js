import api from './api';

const contractApi = {
  // Get all contracts with optional filters
  getContracts: async (params = {}) => {
    try {
      const response = await api.get('/contracts', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get single contract by ID
  getContract: async (id) => {
    try {
      const response = await api.get(`/contracts/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Create new contract
  createContract: async (contractData) => {
    try {
      const response = await api.post('/contracts', contractData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update contract
  updateContract: async (id, contractData) => {
    try {
      const response = await api.put(`/contracts/${id}`, contractData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete contract
  deleteContract: async (id) => {
    try {
      const response = await api.delete(`/contracts/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Renew contract
  renewContract: async (id, renewalData) => {
    try {
      const response = await api.post(`/contracts/${id}/renew`, renewalData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Terminate contract
  terminateContract: async (id) => {
    try {
      const response = await api.post(`/contracts/${id}/terminate`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get expiring contracts
  getExpiringContracts: async (days = 30) => {
    try {
      const response = await api.get('/contracts/expiring', { 
        params: { days } 
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Search contracts
  searchContracts: async (query) => {
    try {
      const response = await api.get('/contracts/search', { 
        params: { q: query } 
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get contract statistics
  getContractStats: async () => {
    try {
      const response = await api.get('/contracts/stats');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get contracts by talent
  getContractsByTalent: async (talentId) => {
    try {
      const response = await api.get(`/contracts/talent/${talentId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update contract status (batch)
  updateContractStatus: async (contractIds, status) => {
    try {
      const response = await api.patch('/contracts/batch-status', {
        contractIds,
        status
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get contract notifications
  getContractNotifications: async (days = 30) => {
    try {
      const response = await api.get('/contracts/notifications', {
        params: { days }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get notification summary
  getNotificationSummary: async () => {
    try {
      const response = await api.get('/contracts/notifications/summary');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update expired contract statuses
  updateExpiredStatuses: async () => {
    try {
      const response = await api.post('/contracts/update-expired');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

export default contractApi;