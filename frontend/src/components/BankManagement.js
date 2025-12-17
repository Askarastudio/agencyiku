import { useState, useEffect } from 'react';
import { financeApi } from '../services/financeApi';
import './BankManagement.css';

const BankManagement = ({ onTransactionChange, canEdit }) => {
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [accountBalance, setAccountBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [showReconciliation, setShowReconciliation] = useState(false);
  const [transferData, setTransferData] = useState({
    amount: '',
    description: '',
    sourceBankAccount: '',
    destinationBankAccount: '',
    referenceNumber: ''
  });
  const [reconciliationData, setReconciliationData] = useState(null);

  useEffect(() => {
    loadBankAccounts();
  }, []);

  useEffect(() => {
    if (selectedAccount) {
      loadAccountData();
    }
  }, [selectedAccount]);

  const loadBankAccounts = async () => {
    try {
      const response = await financeApi.getAllBalances();
      const accounts = response.data.bank.accounts;
      setBankAccounts(accounts);
      
      if (accounts.length > 0 && !selectedAccount) {
        setSelectedAccount(accounts[0].account);
      }
    } catch (error) {
      console.error('Error loading bank accounts:', error);
    }
  };

  const loadAccountData = async () => {
    setLoading(true);
    try {
      // Load account balance
      const balanceResponse = await financeApi.getBalance('bank', selectedAccount);
      setAccountBalance(balanceResponse.data);

      // Load account transactions
      const transactionsResponse = await financeApi.getTransactions({
        category: 'bank',
        bankAccount: selectedAccount,
        limit: 20
      });
      setTransactions(transactionsResponse.data);
    } catch (error) {
      console.error('Error loading account data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await financeApi.createBankTransfer({
        ...transferData,
        amount: parseFloat(transferData.amount)
      });
      
      // Reset form
      setTransferData({
        amount: '',
        description: '',
        sourceBankAccount: '',
        destinationBankAccount: '',
        referenceNumber: ''
      });
      setShowTransferForm(false);
      
      // Reload data
      loadAccountData();
      loadBankAccounts();
      onTransactionChange();
    } catch (error) {
      console.error('Error creating bank transfer:', error);
      alert('Error creating bank transfer: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleReconciliation = async () => {
    if (!selectedAccount) return;
    
    try {
      const response = await financeApi.getBankReconciliation(selectedAccount);
      setReconciliationData(response.data);
      setShowReconciliation(true);
    } catch (error) {
      console.error('Error loading reconciliation data:', error);
      alert('Error loading reconciliation data: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleTransferInputChange = (e) => {
    const { name, value } = e.target;
    setTransferData(prev => ({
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

  const getTransactionTypeLabel = (transaction) => {
    if (transaction.type === 'bank_transfer') {
      return transaction.metadata?.transferType === 'incoming' ? 'Transfer In' : 'Transfer Out';
    }
    return transaction.type;
  };

  const getStatusBadge = (transaction) => {
    const { status } = transaction;
    
    if (status === 'completed') {
      return <span className="status-badge completed">Completed</span>;
    }
    if (status === 'pending') {
      return <span className="status-badge pending">Pending</span>;
    }
    if (status === 'failed') {
      return <span className="status-badge failed">Failed</span>;
    }
    return <span className="status-badge">{status}</span>;
  };

  const availableAccounts = bankAccounts.map(acc => acc.account);

  return (
    <div className="bank-management">
      {/* Account Selection */}
      <div className="account-selection">
        <div className="form-group">
          <label>Select Bank Account</label>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
          >
            <option value="">Select an account</option>
            {availableAccounts.map(account => (
              <option key={account} value={account}>
                {account}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedAccount && (
        <>
          {/* Account Balance */}
          {accountBalance && (
            <div className="account-balance">
              <div className="balance-card">
                <h3>Account: {selectedAccount}</h3>
                <div className="balance-amount">
                  {formatCurrency(accountBalance.balance)}
                </div>
                <div className="balance-breakdown">
                  <div className="balance-item">
                    <span>Total In:</span>
                    <span>{formatCurrency(accountBalance.totalIn)}</span>
                  </div>
                  <div className="balance-item">
                    <span>Total Out:</span>
                    <span>{formatCurrency(accountBalance.totalOut)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {canEdit && (
            <div className="bank-actions">
              <button
                onClick={() => setShowTransferForm(!showTransferForm)}
                className="primary-button"
              >
                {showTransferForm ? 'Cancel Transfer' : 'Bank Transfer'}
              </button>
              <button
                onClick={handleReconciliation}
                className="secondary-button"
              >
                Reconciliation
              </button>
            </div>
          )}

          {/* Bank Transfer Form */}
          {showTransferForm && canEdit && (
            <div className="transfer-form">
              <h3>Bank Transfer</h3>
              <form onSubmit={handleTransferSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Source Account</label>
                    <select
                      name="sourceBankAccount"
                      value={transferData.sourceBankAccount}
                      onChange={handleTransferInputChange}
                      required
                    >
                      <option value="">Select source account</option>
                      {availableAccounts.map(account => (
                        <option key={account} value={account}>
                          {account}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label>Destination Account</label>
                    <select
                      name="destinationBankAccount"
                      value={transferData.destinationBankAccount}
                      onChange={handleTransferInputChange}
                      required
                    >
                      <option value="">Select destination account</option>
                      {availableAccounts.map(account => (
                        <option key={account} value={account}>
                          {account}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Amount (IDR)</label>
                    <input
                      type="number"
                      name="amount"
                      value={transferData.amount}
                      onChange={handleTransferInputChange}
                      min="0"
                      step="1000"
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Reference Number (Optional)</label>
                    <input
                      type="text"
                      name="referenceNumber"
                      value={transferData.referenceNumber}
                      onChange={handleTransferInputChange}
                      placeholder="Enter reference number"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <input
                    type="text"
                    name="description"
                    value={transferData.description}
                    onChange={handleTransferInputChange}
                    placeholder="Enter transfer description"
                    required
                  />
                </div>

                <div className="form-actions">
                  <button type="submit" className="primary-button">
                    Execute Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTransferForm(false)}
                    className="secondary-button"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Reconciliation Modal */}
          {showReconciliation && reconciliationData && (
            <div className="reconciliation-modal">
              <div className="modal-content">
                <div className="modal-header">
                  <h3>Bank Reconciliation - {reconciliationData.bankAccount}</h3>
                  <button
                    onClick={() => setShowReconciliation(false)}
                    className="close-button"
                  >
                    ×
                  </button>
                </div>
                
                <div className="reconciliation-summary">
                  <div className="summary-item">
                    <span>Final Balance:</span>
                    <span>{formatCurrency(reconciliationData.finalBalance)}</span>
                  </div>
                  <div className="summary-item">
                    <span>Total Transactions:</span>
                    <span>{reconciliationData.transactions.length}</span>
                  </div>
                </div>

                <div className="reconciliation-transactions">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Running Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reconciliationData.transactions.map(transaction => (
                        <tr key={transaction._id}>
                          <td>{formatDate(transaction.createdAt)}</td>
                          <td>{transaction.description}</td>
                          <td>
                            <span className={`type-badge ${transaction.transactionType}`}>
                              {transaction.transactionType}
                            </span>
                          </td>
                          <td>
                            <span className={transaction.transactionType === 'credit' ? 'amount-in' : 'amount-out'}>
                              {transaction.transactionType === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
                            </span>
                          </td>
                          <td>{formatCurrency(transaction.runningBalance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Transactions List */}
          <div className="transactions-section">
            <h3>Recent Transactions</h3>
            
            {loading ? (
              <div className="loading">Loading transactions...</div>
            ) : transactions.length === 0 ? (
              <div className="no-transactions">
                No transactions found for this account
              </div>
            ) : (
              <div className="transactions-table">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Description</th>
                      <th>Reference</th>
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
                            {getTransactionTypeLabel(transaction)}
                          </span>
                        </td>
                        <td>{transaction.description}</td>
                        <td>{transaction.referenceNumber || '-'}</td>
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
        </>
      )}
    </div>
  );
};

export default BankManagement;