import api from './api';

// Diamond Gift API functions
export const recordDiamondGift = async (diamondGiftData) => {
  try {
    const response = await api.post('/revenue/diamond-gift', diamondGiftData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getDiamondGiftStats = async (params = {}) => {
  try {
    const response = await api.get('/revenue/diamond-gifts/stats', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Affiliate Sale API functions
export const recordAffiliateSale = async (affiliateSaleData) => {
  try {
    const response = await api.post('/revenue/affiliate-sale', affiliateSaleData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getAffiliateSaleStats = async (params = {}) => {
  try {
    const response = await api.get('/revenue/affiliate-sales/stats', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Revenue Reporting API functions
export const getTalentRevenueSummary = async (talentId, params = {}) => {
  try {
    const response = await api.get(`/revenue/talent/${talentId}/summary`, { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getRevenueTrends = async (params = {}) => {
  try {
    const response = await api.get('/revenue/trends', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getRevenueReport = async (params = {}) => {
  try {
    const response = await api.get('/revenue/report', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};