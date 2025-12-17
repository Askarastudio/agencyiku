import api from './api';

// Product CRUD API functions
export const getProducts = async (params = {}) => {
  try {
    const response = await api.get('/products', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getProduct = async (productId) => {
  try {
    const response = await api.get(`/products/${productId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getProductByProductId = async (productId) => {
  try {
    const response = await api.get(`/products/by-product-id/${productId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const createProduct = async (productData) => {
  try {
    const response = await api.post('/products', productData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateProduct = async (productId, productData) => {
  try {
    const response = await api.put(`/products/${productId}`, productData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const deleteProduct = async (productId) => {
  try {
    const response = await api.delete(`/products/${productId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Special product API functions
export const getActiveProducts = async () => {
  try {
    const response = await api.get('/products/active');
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getProductsByCategory = async (category) => {
  try {
    const response = await api.get(`/products/category/${category}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getTopPerformingProducts = async (limit = 10) => {
  try {
    const response = await api.get('/products/top-performing', { params: { limit } });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getProductStats = async (productId, params = {}) => {
  try {
    const response = await api.get(`/products/${productId}/stats`, { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};