import api from './api';

// Finance API endpoints
export const financeApi = {
  // Transaction management
  getTransactions: async (params = {}) => {
    const response = await api.get('/finance/transactions', { params });
    return response.data;
  },

  getTransaction: async (id) => {
    const response = await api.get(`/finance/transactions/${id}`);
    return response.data;
  },

  createTransaction: async (transactionData) => {
    const response = await api.post('/finance/transactions', transactionData);
    return response.data;
  },

  updateTransaction: async (id, transactionData) => {
    const response = await api.put(`/finance/transactions/${id}`, transactionData);
    return response.data;
  },

  deleteTransaction: async (id) => {
    const response = await api.delete(`/finance/transactions/${id}`);
    return response.data;
  },

  // Balance management
  getBalance: async (category, bankAccount = null) => {
    const params = bankAccount ? { bankAccount } : {};
    const response = await api.get(`/finance/balance/${category}`, { params });
    return response.data;
  },

  getAllBalances: async () => {
    const response = await api.get('/finance/balances');
    return response.data;
  },

  // Approval management
  getPendingApprovals: async () => {
    const response = await api.get('/finance/approvals');
    return response.data;
  },

  approveTransaction: async (id) => {
    const response = await api.post(`/finance/transactions/${id}/approve`);
    return response.data;
  },

  rejectTransaction: async (id) => {
    const response = await api.post(`/finance/transactions/${id}/reject`);
    return response.data;
  },

  completeTransaction: async (id) => {
    const response = await api.post(`/finance/transactions/${id}/complete`);
    return response.data;
  },

  // Reporting
  getFinancialReport: async (startDate, endDate, category = null) => {
    const params = { startDate, endDate };
    if (category) params.category = category;
    const response = await api.get('/finance/report', { params });
    return response.data;
  },

  getTalentRevenue: async (talentId, startDate = null, endDate = null) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    const response = await api.get(`/finance/talent/${talentId}/revenue`, { params });
    return response.data;
  },

  // Bank management
  createBankTransfer: async (transferData) => {
    const response = await api.post('/finance/bank-transfer', transferData);
    return response.data;
  },

  getBankReconciliation: async (bankAccount, startDate = null, endDate = null) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    const response = await api.get(`/finance/reconciliation/${bankAccount}`, { params });
    return response.data;
  }
};

export default financeApi;