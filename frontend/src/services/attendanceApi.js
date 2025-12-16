import api from './api';

// Attendance API endpoints
export const attendanceApi = {
  // Get all attendance records with optional filters
  getAttendanceRecords: async (params = {}) => {
    const response = await api.get('/attendance', { params });
    return response.data;
  },

  // Get single attendance record by ID
  getAttendanceRecord: async (id) => {
    const response = await api.get(`/attendance/${id}`);
    return response.data;
  },

  // Check in talent
  checkIn: async (talentId, date = null, timestamp = null) => {
    const data = { talentId };
    if (date) data.date = date;
    if (timestamp) data.timestamp = timestamp;
    
    const response = await api.post('/attendance/checkin', data);
    return response.data;
  },

  // Check out talent
  checkOut: async (talentId, date = null, timestamp = null) => {
    const data = { talentId };
    if (date) data.date = date;
    if (timestamp) data.timestamp = timestamp;
    
    const response = await api.post('/attendance/checkout', data);
    return response.data;
  },

  // Mark talent as absent
  markAbsent: async (talentId, date = null, reason = '') => {
    const data = { talentId, reason };
    if (date) data.date = date;
    
    const response = await api.post('/attendance/absent', data);
    return response.data;
  },

  // Get monthly hours report for a talent
  getMonthlyHours: async (talentId, year, month) => {
    const response = await api.get(`/attendance/monthly-hours/${talentId}`, {
      params: { year, month }
    });
    return response.data;
  },

  // Get attendance summary for multiple talents
  getAttendanceSummary: async (talentIds, startDate = null, endDate = null) => {
    const data = { talentIds };
    if (startDate) data.startDate = startDate;
    if (endDate) data.endDate = endDate;
    
    const response = await api.post('/attendance/summary', data);
    return response.data;
  },

  // Get attendance report by date range
  getAttendanceReport: async (startDate, endDate, talentId = null) => {
    const params = { startDate, endDate };
    if (talentId) params.talentId = talentId;
    
    const response = await api.get('/attendance/report', { params });
    return response.data;
  },

  // Update attendance record
  updateAttendanceRecord: async (id, updateData) => {
    const response = await api.put(`/attendance/${id}`, updateData);
    return response.data;
  },

  // Delete attendance record
  deleteAttendanceRecord: async (id) => {
    const response = await api.delete(`/attendance/${id}`);
    return response.data;
  }
};

export default attendanceApi;