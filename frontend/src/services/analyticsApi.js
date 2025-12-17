import api from './api';

const analyticsApi = {
  // Get talent rankings
  getTalentRankings: async (startDate, endDate, type = 'all') => {
    try {
      const response = await api.get('/analytics/rankings', {
        params: { startDate, endDate, type }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get individual talent performance
  getTalentPerformance: async (talentId, startDate, endDate) => {
    try {
      const response = await api.get(`/analytics/talent/${talentId}/performance`, {
        params: { startDate, endDate }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get group performance
  getGroupPerformance: async (groupId, startDate, endDate) => {
    try {
      const response = await api.get(`/analytics/group/${groupId}/performance`, {
        params: { startDate, endDate }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Compare talent performance
  compareTalentPerformance: async (talentIds, startDate, endDate) => {
    try {
      const response = await api.post('/analytics/compare', {
        talentIds,
        startDate,
        endDate
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get talent performance trends
  getTalentPerformanceTrends: async (talentId, periods) => {
    try {
      const response = await api.get(`/analytics/talent/${talentId}/trends`, {
        params: { periods: JSON.stringify(periods) }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Generate performance report
  generatePerformanceReport: async (startDate, endDate, includeIndividual = true, includeGroup = true) => {
    try {
      const response = await api.get('/analytics/report', {
        params: { startDate, endDate, includeIndividual, includeGroup }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get real-time performance
  getRealtimePerformance: async () => {
    try {
      const response = await api.get('/analytics/realtime');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get performance insights
  getPerformanceInsights: async (startDate, endDate) => {
    try {
      const response = await api.get('/analytics/insights', {
        params: { startDate, endDate }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

export default analyticsApi;