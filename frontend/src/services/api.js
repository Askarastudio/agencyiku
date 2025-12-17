import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 30000, // Increased timeout for reports
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

// Helper function to delay execution
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Request interceptor to add auth token and request logging
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add request timestamp for logging
    config.metadata = { startTime: new Date() };
    
    // Log request in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`, {
        params: config.params,
        data: config.data
      });
    }
    
    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling and logging
api.interceptors.response.use(
  (response) => {
    // Log response in development
    if (process.env.NODE_ENV === 'development') {
      const duration = new Date() - response.config.metadata?.startTime;
      console.log(`[API Response] ${response.status} ${response.config.method?.toUpperCase()} ${response.config.url} (${duration}ms)`);
    }
    
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // Log error
    console.error('[API Error]', {
      status: error.response?.status,
      message: error.message,
      url: error.config?.url,
      method: error.config?.method
    });
    
    // Handle specific error cases
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Avoid redirect loop
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
    
    // Retry logic for network errors or 5xx errors
    if (
      (!error.response || error.response.status >= 500) &&
      originalRequest &&
      !originalRequest._retry &&
      originalRequest._retryCount < MAX_RETRIES
    ) {
      originalRequest._retry = true;
      originalRequest._retryCount = (originalRequest._retryCount || 0) + 1;
      
      console.log(`[API Retry] Attempt ${originalRequest._retryCount}/${MAX_RETRIES} for ${originalRequest.url}`);
      
      await delay(RETRY_DELAY * originalRequest._retryCount);
      return api(originalRequest);
    }
    
    // Enhanced error object
    const enhancedError = {
      ...error,
      isNetworkError: !error.response,
      isServerError: error.response?.status >= 500,
      isClientError: error.response?.status >= 400 && error.response?.status < 500,
      message: error.response?.data?.error || error.message || 'An unexpected error occurred',
      details: error.response?.data?.details || null,
      timestamp: new Date().toISOString()
    };
    
    return Promise.reject(enhancedError);
  }
);

// API helper functions with enhanced error handling
export const apiHelpers = {
  // Safe API call wrapper
  safeCall: async (apiCall, fallbackValue = null) => {
    try {
      const response = await apiCall();
      return { success: true, data: response.data, error: null };
    } catch (error) {
      console.error('[API Safe Call Error]', error);
      return { 
        success: false, 
        data: fallbackValue, 
        error: error.message || 'API call failed' 
      };
    }
  },
  
  // Batch API calls
  batchCalls: async (apiCalls) => {
    try {
      const results = await Promise.allSettled(apiCalls);
      return results.map((result, index) => ({
        index,
        success: result.status === 'fulfilled',
        data: result.status === 'fulfilled' ? result.value.data : null,
        error: result.status === 'rejected' ? result.reason.message : null
      }));
    } catch (error) {
      console.error('[API Batch Calls Error]', error);
      throw error;
    }
  },
  
  // Upload with progress
  uploadWithProgress: (url, formData, onProgress) => {
    return api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        if (onProgress) {
          onProgress(percentCompleted);
        }
      },
    });
  }
};

export default api;
export { apiHelpers };