import React, { useState, useEffect } from 'react';
import contractApi from '../services/contractApi';
import './ContractDetail.css';

const ContractDetail = ({ contractId, onClose, onEdit }) => {
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (contractId) {
      fetchContract();
    }
  }, [contractId]);

  const fetchContract = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await contractApi.getContract(contractId);
      setContract(response.data);
    } catch (err) {
      setError(err.error || 'Failed to fetch contract details');
    } finally {
      setLoading(false);
    }
  };

  const handleRenewContract = async () => {
    const newEndDate = prompt('Enter new end date (YYYY-MM-DD):');
    if (!newEndDate) return;

    try {
      await contractApi.renewContract(contractId, { newEndDate });
      fetchContract(); // Refresh contract data
      alert('Contract renewed successfully');
    } catch (err) {
      alert(err.error || 'Failed to renew contract');
    }
  };

  const handleTerminateContract = async () => {
    if (!window.confirm('Are you sure you want to terminate this contract?')) {
      return;
    }

    try {
      await contractApi.terminateContract(contractId);
      fetchContract(); // Refresh contract data
      alert('Contract terminated successfully');
    } catch (err) {
      alert(err.error || 'Failed to terminate contract');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'active': return 'status-active';
      case 'expired': return 'status-expired';
      case 'renewed': return 'status-renewed';
      case 'terminated': return 'status-terminated';
      default: return 'status-default';
    }
  };

  const getUrgencyInfo = (contract) => {
    if (contract.status !== 'active') return null;
    
    const remainingDays = contract.remainingDays;
    if (remainingDays <= 3) {
      return { level: 'critical', message: `Contract expires in ${remainingDays} days!` };
    }
    if (remainingDays <= 7) {
      return { level: 'high', message: `Contract expires in ${remainingDays} days` };
    }
    if (remainingDays <= 14) {
      return { level: 'medium', message: `Contract expires in ${remainingDays} days` };
    }
    return null;
  };

  if (loading) {
    return (
      <div className="contract-detail-overlay">
        <div className="contract-detail-modal">
          <div className="loading">Loading contract details...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="contract-detail-overlay">
        <div className="contract-detail-modal">
          <div className="contract-detail-header">
            <h2>Error</h2>
            <button className="close-btn" onClick={onClose}>×</button>
          </div>
          <div className="error-message">{error}</div>
          <div className="contract-detail-actions">
            <button className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!contract) {
    return null;
  }

  const urgencyInfo = getUrgencyInfo(contract);

  return (
    <div className="contract-detail-overlay">
      <div className="contract-detail-modal">
        <div className="contract-detail-header">
          <div className="header-info">
            <h2>Contract Details</h2>
            <span className={`status-badge ${getStatusBadgeClass(contract.status)}`}>
              {contract.status}
            </span>
          </div>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {urgencyInfo && (
          <div className={`urgency-alert urgency-${urgencyInfo.level}`}>
            <strong>⚠️ {urgencyInfo.message}</strong>
          </div>
        )}

        <div className="contract-detail-content">
          {/* Basic Information */}
          <div className="detail-section">
            <h3>Basic Information</h3>
            <div className="detail-grid">
              <div className="detail-item">
                <label>Contract Number</label>
                <span className="contract-number">{contract.contractNumber}</span>
              </div>
              <div className="detail-item">
                <label>Status</label>
                <span className={`status-badge ${getStatusBadgeClass(contract.status)}`}>
                  {contract.status}
                </span>
              </div>
              <div className="detail-item">
                <label>Start Date</label>
                <span>{formatDate(contract.startDate)}</span>
              </div>
              <div className="detail-item">
                <label>End Date</label>
                <span>{formatDate(contract.endDate)}</span>
              </div>
              <div className="detail-item">
                <label>Duration</label>
                <span>{contract.durationDays} days</span>
              </div>
              {contract.status === 'active' && (
                <div className="detail-item">
                  <label>Remaining Days</label>
                  <span className={urgencyInfo ? `urgency-${urgencyInfo.level}` : ''}>
                    {contract.remainingDays} days
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Talent Information */}
          <div className="detail-section">
            <h3>Talent Information</h3>
            <div className="talent-card">
              <div className="talent-header">
                <h4>{contract.talentId?.name}</h4>
                <span className={`talent-type ${contract.talentId?.type}`}>
                  {contract.talentId?.type}
                </span>
              </div>
              <div className="talent-details">
                <div className="talent-detail">
                  <strong>Email:</strong> {contract.talentId?.email || 'Not provided'}
                </div>
                <div className="talent-detail">
                  <strong>Phone:</strong> {contract.talentId?.phone || 'Not provided'}
                </div>
                <div className="talent-detail">
                  <strong>Status:</strong> {contract.talentId?.status}
                </div>
                {contract.talentId?.bankAccount?.accountNumber && (
                  <div className="talent-detail">
                    <strong>Bank Account:</strong> 
                    {contract.talentId.bankAccount.bankName} - 
                    {contract.talentId.bankAccount.accountNumber} 
                    ({contract.talentId.bankAccount.accountHolder})
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Contract Terms */}
          <div className="detail-section">
            <h3>Contract Terms</h3>
            <div className="terms-grid">
              <div className="term-item">
                <label>Diamond Commission Rate</label>
                <span className="commission-rate">
                  {(contract.terms?.commissionRate?.diamond * 100 || 50)}%
                </span>
              </div>
              <div className="term-item">
                <label>Affiliate Commission Rate</label>
                <span className="commission-rate">
                  {(contract.terms?.commissionRate?.affiliate * 100 || 30)}%
                </span>
              </div>
              <div className="term-item">
                <label>Minimum Hours per Month</label>
                <span>{contract.terms?.minimumHours || 0} hours</span>
              </div>
            </div>
            
            {contract.terms?.bonusStructure && Object.keys(contract.terms.bonusStructure).length > 0 && (
              <div className="bonus-structure">
                <h4>Bonus Structure</h4>
                <pre>{JSON.stringify(contract.terms.bonusStructure, null, 2)}</pre>
              </div>
            )}
          </div>

          {/* Documents */}
          {contract.documents && contract.documents.length > 0 && (
            <div className="detail-section">
              <h3>Documents</h3>
              <div className="documents-list">
                {contract.documents.map((doc, index) => (
                  <div key={index} className="document-item">
                    <span className="document-icon">📄</span>
                    <span className="document-path">{doc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit Information */}
          <div className="detail-section">
            <h3>Audit Information</h3>
            <div className="audit-grid">
              <div className="audit-item">
                <label>Created By</label>
                <span>{contract.createdBy?.username || 'Unknown'}</span>
              </div>
              <div className="audit-item">
                <label>Created At</label>
                <span>{formatDate(contract.createdAt)}</span>
              </div>
              <div className="audit-item">
                <label>Last Updated</label>
                <span>{formatDate(contract.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="contract-detail-actions">
          <button 
            className="btn btn-secondary" 
            onClick={onClose}
          >
            Close
          </button>
          
          <button 
            className="btn btn-primary" 
            onClick={() => onEdit(contract)}
          >
            Edit Contract
          </button>
          
          {contract.status === 'active' && (
            <>
              <button 
                className="btn btn-success" 
                onClick={handleRenewContract}
              >
                Renew Contract
              </button>
              
              <button 
                className="btn btn-danger" 
                onClick={handleTerminateContract}
              >
                Terminate Contract
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContractDetail;