import api from './api';

// Get all SHU records with filtering and pagination
export const getSHUs = async (params = {}) => {
  try {
    const response = await api.get('/shu', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get single SHU record
export const getSHU = async (id) => {
  try {
    const response = await api.get(`/shu/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Calculate SHU for a period
export const calculateSHU = async (data) => {
  try {
    const response = await api.post('/shu/calculate', data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Create new SHU record manually
export const createSHU = async (data) => {
  try {
    const response = await api.post('/shu', data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Update SHU record
export const updateSHU = async (id, data) => {
  try {
    const response = await api.put(`/shu/${id}`, data);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Delete SHU record
export const deleteSHU = async (id) => {
  try {
    const response = await api.delete(`/shu/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Approve SHU
export const approveSHU = async (id) => {
  try {
    const response = await api.post(`/shu/${id}/approve`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Distribute SHU
export const distributeSHU = async (id) => {
  try {
    const response = await api.post(`/shu/${id}/distribute`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Recalculate SHU distributions
export const recalculateSHU = async (id) => {
  try {
    const response = await api.post(`/shu/${id}/recalculate`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get SHU summary for year
export const getSHUSummary = async (year, periodType = 'monthly') => {
  try {
    const response = await api.get(`/shu/summary/${year}`, {
      params: { periodType }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get SHU records by period
export const getSHUByPeriod = async (year, month = null, periodType = 'monthly') => {
  try {
    const url = month ? `/shu/period/${year}/${month}` : `/shu/period/${year}`;
    const response = await api.get(url, {
      params: { periodType }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get talent SHU history
export const getTalentSHUHistory = async (talentId, limit = 12) => {
  try {
    const response = await api.get(`/shu/talent/${talentId}/history`, {
      params: { limit }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get SHU projection for period
export const getSHUProjection = async (year, month = null, periodType = 'monthly') => {
  try {
    const url = month ? `/shu/projection/${year}/${month}` : `/shu/projection/${year}`;
    const response = await api.get(url, {
      params: { periodType }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Get detailed SHU report
export const getSHUReport = async (id) => {
  try {
    const response = await api.get(`/shu/${id}/report`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};