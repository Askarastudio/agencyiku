import React, { useState, useEffect } from 'react';
import ContractList from './ContractList';
import ContractForm from './ContractForm';
import ContractDetail from './ContractDetail';
import contractApi from '../services/contractApi';
import './ContractManagement.css';

const ContractManagement = () => {
  const [currentView, setCurrentView] = useState('list'); // 'list', 'form', 'detail'
  const [selectedContract, setSelectedContract] = useState(null);
  const [contractStats, setContractStats] = useState(null);
  const [notifications, setNotifications] = useState(null);

  useEffect(() => {
    fetchContractStats();
    fetchNotifications();
  }, []);

  const fetchContractStats = async () => {
    try {
      const response = await contractApi.getContractStats();
      setContractStats(response.data);
    } catch (err) {
      console.error('Failed to fetch contract stats:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await contractApi.getNotificationSummary();
      setNotifications(response.data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  const handleSelectContract = (contract) => {
    setSelectedContract(contract);
    setCurrentView('detail');
  };

  const handleEditContract = (contract) => {
    setSelectedContract(contract);
    setCurrentView('form');
  };

  const handleCreateContract = () => {
    setSelectedContract(null);
    setCurrentView('form');
  };

  const handleSaveContract = (savedContract) => {
    setCurrentView('list');
    setSelectedContract(null);
    // Refresh stats after saving
    fetchContractStats();
    fetchNotifications();
  };

  const handleCancelForm = () => {
    setCurrentView('list');
    setSelectedContract(null);
  };

  const handleCloseDetail = () => {
    setCurrentView('list');
    setSelectedContract(null);
  };

  const renderStatsCards = () => {
    if (!contractStats) return null;

    return (
      <div className="stats-cards">
        <div className="stat-card">
          <div className="stat-number">{contractStats.totalContracts}</div>
          <div className="stat-label">Total Contracts</div>
        </div>
        <div className="stat-card active">
          <div className="stat-number">{contractStats.activeContracts}</div>
          <div className="stat-label">Active Contracts</div>
        </div>
        <div className="stat-card expired">
          <div className="stat-number">{contractStats.expiredContracts}</div>
          <div className="stat-label">Expired Contracts</div>
        </div>
        <div className="stat-card renewed">
          <div className="stat-number">{contractStats.renewedContracts}</div>
          <div className="stat-label">Renewed Contracts</div>
        </div>
        <div className="stat-card terminated">
          <div className="stat-number">{contractStats.terminatedContracts}</div>
          <div className="stat-label">Terminated Contracts</div>
        </div>
        {contractStats.expiringContracts > 0 && (
          <div className="stat-card expiring">
            <div className="stat-number">{contractStats.expiringContracts}</div>
            <div className="stat-label">Expiring Soon</div>
          </div>
        )}
      </div>
    );
  };

  const renderNotificationBanner = () => {
    if (!notifications || notifications.totalNotifications === 0) return null;

    return (
      <div className="notification-banner">
        <div className="notification-content">
          <span className="notification-icon">🔔</span>
          <div className="notification-text">
            <strong>Contract Notifications</strong>
            <div className="notification-details">
              {notifications.expiring.total > 0 && (
                <span>
                  {notifications.expiring.total} contracts expiring soon
                  {notifications.expiring.byUrgency.critical && (
                    <span className="critical-count">
                      ({notifications.expiring.byUrgency.critical} critical)
                    </span>
                  )}
                </span>
              )}
              {notifications.expired.total > 0 && (
                <span>
                  {notifications.expired.total} contracts expired
                </span>
              )}
            </div>
          </div>
        </div>
        <button 
          className="notification-action"
          onClick={() => {
            // Could open a notifications modal or filter to show expiring contracts
            console.log('Show notifications');
          }}
        >
          View Details
        </button>
      </div>
    );
  };

  return (
    <div className="contract-management">
      <div className="contract-management-header">
        <div className="header-content">
          <h1>Contract Management</h1>
          <div className="header-actions">
            {currentView !== 'list' && (
              <button 
                className="btn btn-secondary"
                onClick={() => setCurrentView('list')}
              >
                Back to List
              </button>
            )}
          </div>
        </div>
        
        {currentView === 'list' && renderStatsCards()}
        {currentView === 'list' && renderNotificationBanner()}
      </div>

      <div className="contract-management-content">
        {currentView === 'list' && (
          <ContractList
            onSelectContract={handleSelectContract}
            onEditContract={handleEditContract}
            onCreateContract={handleCreateContract}
          />
        )}

        {currentView === 'form' && (
          <ContractForm
            contract={selectedContract}
            onSave={handleSaveContract}
            onCancel={handleCancelForm}
          />
        )}

        {currentView === 'detail' && selectedContract && (
          <ContractDetail
            contractId={selectedContract._id}
            onClose={handleCloseDetail}
            onEdit={handleEditContract}
          />
        )}
      </div>
    </div>
  );
};

export default ContractManagement;