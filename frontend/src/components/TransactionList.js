import { useState, useEffect } from 'react';
import { financeApi } from '../services/financeApi';
import './TransactionList.css';

const TransactionList = ({ 
  onEditTransaction, 
  onTransactionAction, 
  canEdit, 
  showCreateButton, 
  onCreateTransaction 
}) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    type: '',
    category: '',
    status: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 20
  });
  const [pagination, setPagination] = useState(null);
  const [pendingApprovals, setPendingApprovals] = useState([]);

  useEffect(() => {
    loadTransactions();
  }, [filters]);

  useEffect(() => {
    if (canEdit) {
      loadPendingApprovals();
    }
  }, [canEdit]);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const response = await financeApi.getTransactions(filters);
      setTransactions(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingApprovals = async () => {
    try {
      const response = await financeApi.getPendingApprovals();
      setPendingApprovals(response.data);
    } catch (error) {
      console.error('Error loading pending approvals:', error);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value,
      page: 1 // Reset to first page when filtering
    }));
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({
      ...prev,
      page: newPage
    }));
  };

  const handleApproveTransaction = async (transactionId) => {
    try {
      await financeApi.approveTransaction(transactionId);
      loadTransactions();
      loadPendingApprovals();
      onTransactionAction();
    } catch (error) {
      console.error('Error approving transaction:', error);
      alert('Error approving transaction: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleRejectTransaction = async (transactionId) => {
    try {
      await financeApi.rejectTransaction(transactionId);
      loadTransactions();
      loadPendingApprovals();
      onTransactionAction();
    } catch (error) {
      console.error('Error rejecting transaction:', error);
      alert('Error rejecting transaction: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleCompleteTransaction = async (transactionId) => {
    try {
      await financeApi.completeTransaction(transactionId);
      loadTransactions();
      onTransactionAction();
    } catch (error) {
      console.error('Error completing transaction:', error);
      alert('Error completing transaction: ' + (error.response?.data?.error || error.message));
    }
  };

  const clearFilters = () => {
    setFilters({
      type: '',
      category: '',
      status: '',
      startDate: '',
      endDate: '',
      page: 1,
      limit: 20
    });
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
      diamond_gift: 'Diamond Gift',
      affiliate_sale: 'Affiliate Sale',
      salary: 'Salary',
      shu: 'SHU',
      expense: 'Expense',
      bank_transfer: 'Bank Transfer',
      cash_in: 'Cash In',
      cash_out: 'Cash Out'
    };
    return labels[type] || type;
  };

  const getCategoryLabel = (category) => {
    const labels = {
      kas_besar: 'Kas Besar',
      kas_kecil: 'Kas Kecil',
      bank: 'Bank'
    };
    return labels[category] || category;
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
    if (status === 'failed') {
      return <span className="status-badge failed">Failed</span>;
    }
    return <span className="status-badge">{status}</span>;
  };

  const renderTransactionActions = (transaction) => {
    if (!canEdit) return null;

    const actions = [];

    // Approval actions
    if (transaction.status === 'pending' && transaction.approvalStatus === 'pending') {
      actions.push(
        <button
          key="approve"
          onClick={() => handleApproveTransaction(transaction._id)}
          className="action-button approve"
          title="Approve"
        >
          ✓
        </button>
      );
      actions.push(
        <button
          key="reject"
          onClick={() => handleRejectTransaction(transaction._id)}
          className="action-button reject"
          title="Reject"
        >
          ✗
        </button>
      );
    }

    // Complete action
    if (transaction.status === 'pending' && transaction.approvalStatus !== 'pending') {
      actions.push(
        <button
          key="complete"
          onClick={() => handleCompleteTransaction(transaction._id)}
          className="action-button complete"
          title="Complete"
        >
          ✓
        </button>
      );
    }

    // Edit action
    if (transaction.status === 'pending' && onEditTransaction) {
      actions.push(
        <button
          key="edit"
          onClick={() => onEditTransaction(transaction)}
          className="action-button edit"
          title="Edit"
        >
          ✎
        </button>
      );
    }

    return actions.length > 0 ? (
      <div className="transaction-actions">
        {actions}
      </div>
    ) : null;
  };

  return (
    <div className="transaction-list">
      {/* Header */}
      <div className="list-header">
        <h2>All Transactions</h2>
        {showCreateButton && canEdit && (
          <button onClick={onCreateTransaction} className="primary-button">
            Add Transaction
          </button>
        )}
      </div>

      {/* Pending Approvals Alert */}
      {canEdit && pendingApprovals.length > 0 && (
        <div className="pending-alert">
          <span>⚠️ {pendingApprovals.length} transaction(s) pending approval</span>
        </div>
      )}

      {/* Filters */}
      <div className="filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Type</label>
            <select name="type" value={filters.type} onChange={handleFilterChange}>
              <option value="">All Types</option>
              <option value="diamond_gift">Diamond Gift</option>
              <option value="affiliate_sale">Affiliate Sale</option>
              <option value="salary">Salary</option>
              <option value="shu">SHU</option>
              <option value="expense">Expense</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash_in">Cash In</option>
              <option value="cash_out">Cash Out</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Category</label>
            <select name="category" value={filters.category} onChange={handleFilterChange}>
              <option value="">All Categories</option>
              <option value="kas_besar">Kas Besar</option>
              <option value="kas_kecil">Kas Kecil</option>
              <option value="bank">Bank</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Status</label>
            <select name="status" value={filters.status} onChange={handleFilterChange}>
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="filter-row">
          <div className="filter-group">
            <label>Start Date</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="filter-group">
            <label>End Date</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="filter-actions">
            <button onClick={clearFilters} className="secondary-button">
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      {loading ? (
        <div className="loading">Loading transactions...</div>
      ) : transactions.length === 0 ? (
        <div className="no-transactions">
          No transactions found matching the current filters.
        </div>
      ) : (
        <>
          <div className="transactions-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Talent</th>
                  <th>Amount</th>
                  <th>Status</th>
                  {canEdit && <th>Actions</th>}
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
                      <span className={`category-badge ${transaction.category}`}>
                        {getCategoryLabel(transaction.category)}
                      </span>
                    </td>
                    <td>
                      <div className="transaction-description">
                        {transaction.description}
                        {transaction.referenceNumber && (
                          <div className="reference-number">
                            Ref: {transaction.referenceNumber}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      {transaction.talentId ? (
                        <span className="talent-name">
                          {transaction.talentId.name}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      <span className={transaction.direction === 'in' ? 'amount-in' : 'amount-out'}>
                        {transaction.direction === 'in' ? '+' : '-'}{formatCurrency(transaction.amount)}
                      </span>
                    </td>
                    <td>{getStatusBadge(transaction)}</td>
                    {canEdit && (
                      <td>{renderTransactionActions(transaction)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="pagination">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="pagination-button"
              >
                Previous
              </button>
              
              <span className="pagination-info">
                Page {pagination.page} of {pagination.pages} 
                ({pagination.total} total transactions)
              </span>
              
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.pages}
                className="pagination-button"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TransactionList;