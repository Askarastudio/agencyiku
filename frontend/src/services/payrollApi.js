import api from './api';

// Get all payrolls with filtering and pagination
export const getPayrolls = async (params = {}) => {
  try {
    const response = await api.get('/payroll', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get single payroll by ID
export const getPayroll = async (id) => {
  try {
    const response = await api.get(`/payroll/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Create new payroll manually
export const createPayroll = async (payrollData) => {
  try {
    const response = await api.post('/payroll', payrollData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Calculate payroll for talent and period
export const calculatePayroll = async (talentId, year, month) => {
  try {
    const response = await api.post('/payroll/calculate', {
      talentId,
      year,
      month
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Bulk calculate payrolls for all active talents
export const bulkCalculatePayroll = async (year, month) => {
  try {
    const response = await api.post('/payroll/bulk-calculate', {
      year,
      month
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Update payroll
export const updatePayroll = async (id, payrollData) => {
  try {
    const response = await api.put(`/payroll/${id}`, payrollData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Delete payroll
export const deletePayroll = async (id) => {
  try {
    const response = await api.delete(`/payroll/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Approve payroll
export const approvePayroll = async (id) => {
  try {
    const response = await api.post(`/payroll/${id}/approve`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Mark payroll as paid
export const markPayrollAsPaid = async (id) => {
  try {
    const response = await api.post(`/payroll/${id}/pay`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Add adjustment to payroll
export const addPayrollAdjustment = async (id, adjustmentData) => {
  try {
    const response = await api.post(`/payroll/${id}/adjustments`, adjustmentData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get payroll summary for period
export const getPayrollSummary = async (year, month) => {
  try {
    const response = await api.get(`/payroll/summary/${year}/${month}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get payrolls by status
export const getPayrollsByStatus = async (status) => {
  try {
    const response = await api.get(`/payroll/status/${status}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get payrolls for specific period
export const getPayrollsForPeriod = async (year, month) => {
  try {
    const response = await api.get(`/payroll/period/${year}/${month}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Generate payslip
export const generatePayslip = async (id) => {
  try {
    const response = await api.get(`/payroll/${id}/payslip`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get talent payroll history
export const getTalentPayrollHistory = async (talentId, limit = 12) => {
  try {
    const response = await api.get(`/payroll/talent/${talentId}/history`, {
      params: { limit }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};