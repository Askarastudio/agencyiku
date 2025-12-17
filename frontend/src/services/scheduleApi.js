import api from './api';

export const scheduleApi = {
  // Get all schedules with optional filters
  getSchedules: (params = {}) => {
    return api.get('/schedules', { params });
  },

  // Get single schedule by ID
  getSchedule: (id) => {
    return api.get(`/schedules/${id}`);
  },

  // Create new schedule
  createSchedule: (scheduleData) => {
    return api.post('/schedules', scheduleData);
  },

  // Update schedule
  updateSchedule: (id, scheduleData) => {
    return api.put(`/schedules/${id}`, scheduleData);
  },

  // Delete (cancel) schedule
  deleteSchedule: (id) => {
    return api.delete(`/schedules/${id}`);
  },

  // Check for schedule conflicts
  checkConflicts: (conflictData) => {
    return api.post('/schedules/check-conflicts', conflictData);
  },

  // Get calendar view data
  getCalendarData: (params) => {
    return api.get('/schedules/calendar', { params });
  },

  // Get schedules by talent
  getSchedulesByTalent: (talentId, params = {}) => {
    return api.get(`/schedules/talent/${talentId}`, { params });
  },

  // Get upcoming schedules
  getUpcomingSchedules: (params = {}) => {
    return api.get('/schedules/upcoming', { params });
  },

  // Update schedule status
  updateScheduleStatus: (id, status) => {
    return api.patch(`/schedules/${id}/status`, { status });
  }
};