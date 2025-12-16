import api from './api';

// Talent API endpoints
export const talentApi = {
  // Get all talents with optional filters
  getTalents: async (params = {}) => {
    const response = await api.get('/talents', { params });
    return response.data;
  },

  // Get single talent by ID
  getTalent: async (id) => {
    const response = await api.get(`/talents/${id}`);
    return response.data;
  },

  // Create new talent
  createTalent: async (talentData) => {
    const response = await api.post('/talents', talentData);
    return response.data;
  },

  // Update talent
  updateTalent: async (id, talentData) => {
    const response = await api.put(`/talents/${id}`, talentData);
    return response.data;
  },

  // Delete talent (soft delete)
  deleteTalent: async (id) => {
    const response = await api.delete(`/talents/${id}`);
    return response.data;
  },

  // Get talents by type
  getTalentsByType: async (type) => {
    const response = await api.get(`/talents/type/${type}`);
    return response.data;
  },

  // Get ungrouped individual talents
  getUngroupedIndividuals: async () => {
    const response = await api.get('/talents/individuals/ungrouped');
    return response.data;
  },

  // Add member to group
  addGroupMember: async (groupId, memberId) => {
    const response = await api.post(`/talents/${groupId}/members`, { memberId });
    return response.data;
  },

  // Remove member from group
  removeGroupMember: async (groupId, memberId) => {
    const response = await api.delete(`/talents/${groupId}/members/${memberId}`);
    return response.data;
  },

  // Get talent statistics
  getTalentStats: async () => {
    const response = await api.get('/talents/stats');
    return response.data;
  }
};

export default talentApi;