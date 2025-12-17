import { useState, useEffect } from 'react';
import CashManagement from './CashManagement';
import BankManagement from './BankManagement';
import TransactionList from './TransactionList';
import TransactionForm from './TransactionForm';
import FinancialReport from './FinancialReport';
import { financeApi } from '../services/financeApi';
import { useAuth } from '../context/AuthContext';
import './FinanceManagement.css';

const FinanceManagement = () => {
  const [currentView, setCurrentView] = useState('overview'); // 'overview', 'cash', 'bank', 'transactions', 'reports'
  const [currentSubView, setCurrentSubView] = useState('list'); // 'list', 'create', 'edit'
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [balances, setBalances] = useState(null);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const { user } = useAuth();
  const canEdit = ['admin', 'finance'].includes(user?.role);
  const canView = ['admin', 'finance', 'manager'].includes(user?.role);

  useEffect(() => {
    if (canView) {
      loadBalances();
      loadPendingApprovals();
    }
  }, [refreshTrigger, canView]);

  const loadBalances = async () => {
    try {
      const response = await financeApi.getAllBalances();
      setBalances(response.data);
    } catch (error) {
      console.error('Error loading balances:', error);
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

  const handleViewChange = (view) => {
    setCurrentView(view);
    setCurrentSubView('list');
    setSelectedTransaction(null);
  };

  const handleCreateTransaction = () => {
    setSelectedTransaction(null);
    setCurrentSubView('create');
  };

  const handleEditTransaction = (transaction) => {
    setSelectedTransaction(transaction);
    setCurrentSubView('edit');
  };

  const handleSaveTransaction = () => {
    setCurrentSubView('list');
    setSelectedTransaction(null);
    setRefreshTrigger(prev => prev + 1);
  };

  const handleCancel = () => {
    setCurrentSubView('list');
    setSelectedTransaction(null);
  };

  const handleTransactionAction = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const renderNavigation = () => (
    <div className="finance-navigation">
      <button
        className={currentView === 'overview' ? 'nav-button active' : 'nav-button'}
        onClick={() => handleViewChange('overview')}
      >
        Overview
      </button>
      <button
        className={currentView === 'cash' ? 'nav-button active' : 'nav-button'}
        onClick={() => handleViewChange('cash')}
      >
        Cash Management
      </button>
      <button
        className={currentView === 'bank' ? 'nav-button active' : 'nav-button'}
        onClick={() => handleViewChange('bank')}
      >
        Bank Management
      </button>
      <button
        className={currentView === 'transactions' ? 'nav-button active' : 'nav-button'}
        onClick={() => handleViewChange('transactions')}
      >
        All Transactions
      </button>
      <button
        className={currentView === 'reports' ? 'nav-button active' : 'nav-button'}
        onClick={() => handleViewChange('reports')}
      >
        Reports
      </button>
    </div>
  );

  const renderOverview = () => (
    <div className="finance-overview">
      <h2>Financial Overview</h2>
      
      {/* Balance Cards */}
      {balances && (
        <div className="balance-cards">
          <div className="balance-card kas-besar">
            <h3>Kas Besar</h3>
            <div className="balance-amount">
              {formatCurrency(balances.kas_besar.balance)}
            </div>
            <div className="balance-details">
              <span>In: {formatCurrency(balances.kas_besar.totalIn)}</span>
              <span>Out: {formatCurrency(balances.kas_besar.totalOut)}</span>
            </div>
          </div>
          
          <div className="balance-card kas-kecil">
            <h3>Kas Kecil</h3>
            <div className="balance-amount">
              {formatCurrency(balances.kas_kecil.balance)}
            </div>
            <div className="balance-details">
              <span>In: {formatCurrency(balances.kas_kecil.totalIn)}</span>
              <span>Out: {formatCurrency(balances.kas_kecil.totalOut)}</span>
            </div>
          </div>
          
          <div className="balance-card bank">
            <h3>Bank Total</h3>
            <div className="balance-amount">
              {formatCurrency(balances.bank.total.balance)}
            </div>
            <div className="balance-details">
              <span>Accounts: {balances.bank.accounts.length}</span>
            </div>
          </div>
        </div>
      )}

      {/* Pending Approvals */}
      {canEdit && pendingApprovals.length > 0 && (
        <div className="pending-approvals">
          <h3>Pending Approvals ({pendingApprovals.length})</h3>
          <div className="approval-list">
            {pendingApprovals.slice(0, 5).map(transaction => (
              <div key={transaction._id} className="approval-item">
                <div className="approval-info">
                  <span className="approval-type">{transaction.type}</span>
                  <span className="approval-amount">{formatCurrency(transaction.amount)}</span>
                  <span className="approval-description">{transaction.description}</span>
                </div>
                <div className="approval-actions">
                  <button
                    onClick={() => financeApi.approveTransaction(transaction._id).then(handleTransactionAction)}
                    className="approve-button"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => financeApi.rejectTransaction(transaction._id).then(handleTransactionAction)}
                    className="reject-button"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
          {pendingApprovals.length > 5 && (
            <button
              onClick={() => handleViewChange('transactions')}
              className="view-all-button"
            >
              View All Pending Approvals
            </button>
          )}
        </div>
      )}
    </div>
  );

  const renderCurrentView = () => {
    switch (currentView) {
      case 'cash':
        return (
          <CashManagement
            onTransactionChange={handleTransactionAction}
            canEdit={canEdit}
          />
        );
      
      case 'bank':
        return (
          <BankManagement
            onTransactionChange={handleTransactionAction}
            canEdit={canEdit}
          />
        );
      
      case 'transactions':
        if (currentSubView === 'create') {
          return (
            <TransactionForm
              mode="create"
              onSave={handleSaveTransaction}
              onCancel={handleCancel}
            />
          );
        } else if (currentSubView === 'edit') {
          return (
            <TransactionForm
              transaction={selectedTransaction}
              mode="edit"
              onSave={handleSaveTransaction}
              onCancel={handleCancel}
            />
          );
        } else {
          return (
            <TransactionList
              key={refreshTrigger}
              onEditTransaction={canEdit ? handleEditTransaction : null}
              onTransactionAction={handleTransactionAction}
              canEdit={canEdit}
              showCreateButton={canEdit}
              onCreateTransaction={handleCreateTransaction}
            />
          );
        }
      
      case 'reports':
        return (
          <FinancialReport />
        );
      
      default:
        return renderOverview();
    }
  };

  if (!canView) {
    return (
      <div className="finance-management">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You don't have permission to view financial information.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="finance-management">
      <div className="management-header">
        <h1>Financial Management</h1>
        {renderNavigation()}
      </div>

      <div className="management-content">
        {renderCurrentView()}
      </div>
    </div>
  );
};

export default FinanceManagement;