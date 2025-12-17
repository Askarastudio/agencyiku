import { useState, useEffect } from 'react';
import { financeApi } from '../services/financeApi';
import './CashManagement.css';

const CashManagement = ({ onTransactionChange, canEdit }) => {
  const [activeTab, setActiveTab] = useState('kas_besar'); // 'kas_besar' or 'kas_kecil'
  const [transactions, setTransactions] = useState([]);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    type: 'cash_in',
    amount: '',
    description: '',
    notes: ''
  });

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load balance
      const balanceResponse = await financeApi.getBalance(activeTab);
      setBalance(balanceResponse.data);

      // Load transactions
      const transactionsResponse = await financeApi.getTransactions({
        category: activeTab,
        limit: 20
      });
      setTransactions(transactionsResponse.data);
    } catch (error) {
      console.error('Error loading cash data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const transactionData = {
        ...formData,
        category: activeTab,
        amount: parseFloat(formData.amount)
      };

      await financeApi.createTransaction(transactionData);
      
      // Reset form
      setFormData({
        type: 'cash_in',
        amount: '',
        description: '',
        notes: ''
      });
      setShowForm(false);
      
      // Reload data
      loadData();
      onTransactionChange();
    } catch (error) {
      console.error('Error creating transaction:', error);
      alert('Error creating transaction: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTransactionTypeLabel = (type) => {
    const labels = {
      cash_in: 'Cash In',
      cash_out: 'Cash Out',
      expense: 'Expense'
    };
    return labels[type] || type;
  };

  const getStatusBadge = (transaction) => {
    const { status, approvalStatus } = transaction;
    
    if (status === 'pending' && approvalStatus === 'pending') {
      return <span className="status-badge pending">Pending Approval</span>;
    }
    if (status === 'completed') {
      return <span className="status-badge completed">Completed</span>;
    }
    if (status === 'cancelled') {
      return <span className="status-badge cancelled">Cancelled</span>;
    }
    return <span className="status-badge">{status}</span>;
  };

  return (
    <div className="cash-management">
      {/* Tab Navigation */}
      <div className="cash-tabs">
        <button
          className={activeTab === 'kas_besar' ? 'tab-button active' : 'tab-button'}
          onClick={() => setActiveTab('kas_besar')}
        >
          Kas Besar
        </button>
        <button
          className={activeTab === 'kas_kecil' ? 'tab-button active' : 'tab-button'}
          onClick={() => setActiveTab('kas_kecil')}
        >
          Kas Kecil
        </button>
      </div>

      {/* Balance Display */}
      {balance && (
        <div className="balance-display">
          <div className="balance-card">
            <h3>{activeTab === 'kas_besar' ? 'Kas Besar' : 'Kas Kecil'} Balance</h3>
            <div className="balance-amount">
              {formatCurrency(balance.balance)}
            </div>
            <div className="balance-breakdown">
              <div className="balance-item">
                <span>Total In:</span>
                <span>{formatCurrency(balance.totalIn)}</span>
              </div>
              <div className="balance-item">
                <span>Total Out:</span>
                <span>{formatCurrency(balance.totalOut)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {canEdit && (
        <div className="cash-actions">
          <button
            onClick={() => setShowForm(!showForm)}
            className="primary-button"
          >
            {showForm ? 'Cancel' : 'Add Transaction'}
          </button>
        </div>
      )}

      {/* Transaction Form */}
      {showForm && canEdit && (
        <div className="transaction-form">
          <h3>Add {activeTab === 'kas_besar' ? 'Kas Besar' : 'Kas Kecil'} Transaction</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Type</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  required
                >
                  <option value="cash_in">Cash In</option>
                  <option value="cash_out">Cash Out</option>
                  <option value="expense">Expense</option>
                </select>
              </div>
              
              <div className="form-group">
                <label>Amount (IDR)</label>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  min="0"
                  step="1000"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Description</label>
              <input
                type="text"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Enter transaction description"
                required
              />
            </div>

            <div className="form-group">
              <label>Notes (Optional)</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="Additional notes"
                rows="3"
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="primary-button">
                Create Transaction
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="secondary-button"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transactions List */}
      <div className="transactions-section">
        <h3>Recent Transactions</h3>
        
        {loading ? (
          <div className="loading">Loading transactions...</div>
        ) : transactions.length === 0 ? (
          <div className="no-transactions">
            No transactions found for {activeTab === 'kas_besar' ? 'Kas Besar' : 'Kas Kecil'}
          </div>
        ) : (
          <div className="transactions-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(transaction => (
                  <tr key={transaction._id}>
                    <td>{formatDate(transaction.createdAt)}</td>
                    <td>
                      <span className={`type-badge ${transaction.type}`}>
                        {getTransactionTypeLabel(transaction.type)}
                      </span>
                    </td>
                    <td>
                      <div className="transaction-description">
                        {transaction.description}
                        {transaction.metadata?.notes && (
                          <div className="transaction-notes">
                            {transaction.metadata.notes}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={transaction.direction === 'in' ? 'amount-in' : 'amount-out'}>
                        {transaction.direction === 'in' ? '+' : '-'}{formatCurrency(transaction.amount)}
                      </span>
                    </td>
                    <td>{getStatusBadge(transaction)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CashManagement;