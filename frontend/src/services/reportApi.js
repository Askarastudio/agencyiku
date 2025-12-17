/**
 * Report API Service
 * Handles API calls for comprehensive reporting system
 */

import api from './api';

const reportApi = {
  // Get available report types
  getReportTypes: async () => {
    try {
      const response = await api.get('/reports/types');
      return response.data;
    } catch (error) {
      console.error('Error getting report types:', error);
      throw error;
    }
  },

  // Generate financial report
  getFinancialReport: async (startDate, endDate, category = null) => {
    try {
      const params = { startDate, endDate };
      if (category) params.category = category;
      
      const response = await api.get('/reports/financial', { params });
      return response.data;
    } catch (error) {
      console.error('Error generating financial report:', error);
      throw error;
    }
  },

  // Generate attendance and payroll report
  getAttendancePayrollReport: async (startDate, endDate, talentId = null) => {
    try {
      const params = { startDate, endDate };
      if (talentId) params.talentId = talentId;
      
      const response = await api.get('/reports/attendance-payroll', { params });
      return response.data;
    } catch (error) {
      console.error('Error generating attendance/payroll report:', error);
      throw error;
    }
  },

  // Generate performance and revenue report
  getPerformanceRevenueReport: async (startDate, endDate, includeIndividual = true, includeGroup = true) => {
    try {
      const params = { 
        startDate, 
        endDate, 
        includeIndividual: includeIndividual.toString(),
        includeGroup: includeGroup.toString()
      };
      
      const response = await api.get('/reports/performance-revenue', { params });
      return response.data;
    } catch (error) {
      console.error('Error generating performance/revenue report:', error);
      throw error;
    }
  },

  // Generate comprehensive dashboard report
  getDashboardReport: async (startDate, endDate) => {
    try {
      const params = { startDate, endDate };
      
      const response = await api.get('/reports/dashboard', { params });
      return response.data;
    } catch (error) {
      console.error('Error generating dashboard report:', error);
      throw error;
    }
  },

  // Generate SHU report
  getSHUReport: async (shuId) => {
    try {
      const response = await api.get(`/reports/shu/${shuId}`);
      return response.data;
    } catch (error) {
      console.error('Error generating SHU report:', error);
      throw error;
    }
  }
};

export default reportApi;