import { useState, useEffect } from 'react';
import { talentApi } from '../services/talentApi';
import './TalentDetail.css';

const TalentDetail = ({ talent, onEdit, onBack }) => {
  const [detailedTalent, setDetailedTalent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (talent?._id) {
      loadTalentDetails();
    }
  }, [talent]);

  const loadTalentDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await talentApi.getTalent(talent._id);
      setDetailedTalent(response.data);
    } catch (error) {
      console.error('Error loading talent details:', error);
      setError(error.response?.data?.error || 'Failed to load talent details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading talent details...</div>;
  }

  if (error) {
    return (
      <div className="talent-detail">
        <div className="detail-header">
          <button onClick={onBack} className="back-button">
            ← Back to List
          </button>
        </div>
        <div className="error-message">{error}</div>
      </div>
    );
  }

  if (!detailedTalent) {
    return (
      <div className="talent-detail">
        <div className="detail-header">
          <button onClick={onBack} className="back-button">
            ← Back to List
          </button>
        </div>
        <div className="no-data">Talent not found</div>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    const statusClasses = {
      active: 'status-badge status-active',
      inactive: 'status-badge status-inactive',
      archived: 'status-badge status-archived'
    };
    return <span className={statusClasses[status]}>{status}</span>;
  };

  const getTypeBadge = (type) => {
    const typeClasses = {
      individual: 'type-badge type-individual',
      group: 'type-badge type-group'
    };
    return <span className={typeClasses[type]}>{type}</span>;
  };

  return (
    <div className="talent-detail">
      {/* Header */}
      <div className="detail-header">
        <div className="header-left">
          <button onClick={onBack} className="back-button">
            ← Back to List
          </button>
          <h1>{detailedTalent.name}</h1>
          {getTypeBadge(detailedTalent.type)}
          {getStatusBadge(detailedTalent.status)}
        </div>
        
        {onEdit && (
          <div className="header-actions">
            <button
              onClick={() => onEdit(detailedTalent)}
              className="edit-button"
            >
              Edit Talent
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="detail-content">
        {/* Basic Information */}
        <div className="detail-section">
          <h2>Basic Information</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Name:</label>
              <span>{detailedTalent.name}</span>
            </div>
            <div className="info-item">
              <label>Type:</label>
              <span>{detailedTalent.type}</span>
            </div>
            <div className="info-item">
              <label>Status:</label>
              <span>{detailedTalent.status}</span>
            </div>
            <div className="info-item">
              <label>Join Date:</label>
              <span>{new Date(detailedTalent.joinDate).toLocaleDateString()}</span>
            </div>
            <div className="info-item">
              <label>Email:</label>
              <span>{detailedTalent.email || 'Not provided'}</span>
            </div>
            <div className="info-item">
              <label>Phone:</label>
              <span>{detailedTalent.phone || 'Not provided'}</span>
            </div>
          </div>
        </div>

        {/* Group Relationships */}
        <div className="detail-section">
          <h2>Group Relationships</h2>
          
          {detailedTalent.type === 'individual' && (
            <div className="info-item">
              <label>Parent Group:</label>
              <span>
                {detailedTalent.parentGroup ? (
                  <span className="group-link">
                    {detailedTalent.parentGroup.name}
                  </span>
                ) : (
                  'No group assigned'
                )}
              </span>
            </div>
          )}

          {detailedTalent.type === 'group' && (
            <div className="group-members">
              <label>Group Members ({detailedTalent.groupMembers?.length || 0}):</label>
              {detailedTalent.groupMembers && detailedTalent.groupMembers.length > 0 ? (
                <div className="members-list">
                  {detailedTalent.groupMembers.map(member => (
                    <div key={member._id} className="member-card">
                      <div className="member-info">
                        <strong>{member.name}</strong>
                        <span className="member-status">{member.status}</span>
                      </div>
                      <div className="member-contact">
                        {member.email && <span>{member.email}</span>}
                        {member.phone && <span>{member.phone}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <span>No members assigned</span>
              )}
            </div>
          )}
        </div>

        {/* Commission Rates */}
        <div className="detail-section">
          <h2>Commission Rates</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Diamond Commission:</label>
              <span>{(detailedTalent.commissionRate?.diamond * 100 || 0).toFixed(1)}%</span>
            </div>
            <div className="info-item">
              <label>Affiliate Commission:</label>
              <span>{(detailedTalent.commissionRate?.affiliate * 100 || 0).toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* Bank Account */}
        <div className="detail-section">
          <h2>Bank Account</h2>
          {detailedTalent.bankAccount?.accountNumber ? (
            <div className="info-grid">
              <div className="info-item">
                <label>Bank Name:</label>
                <span>{detailedTalent.bankAccount.bankName}</span>
              </div>
              <div className="info-item">
                <label>Account Number:</label>
                <span>{detailedTalent.bankAccount.accountNumber}</span>
              </div>
              <div className="info-item">
                <label>Account Holder:</label>
                <span>{detailedTalent.bankAccount.accountHolder}</span>
              </div>
            </div>
          ) : (
            <span>No bank account information provided</span>
          )}
        </div>

        {/* Contract Information */}
        {detailedTalent.contractId && (
          <div className="detail-section">
            <h2>Contract Information</h2>
            <div className="info-grid">
              <div className="info-item">
                <label>Contract Number:</label>
                <span>{detailedTalent.contractId.contractNumber}</span>
              </div>
              <div className="info-item">
                <label>Contract Status:</label>
                <span className={`contract-status ${detailedTalent.contractId.status}`}>
                  {detailedTalent.contractId.status}
                </span>
              </div>
              <div className="info-item">
                <label>Start Date:</label>
                <span>{new Date(detailedTalent.contractId.startDate).toLocaleDateString()}</span>
              </div>
              <div className="info-item">
                <label>End Date:</label>
                <span>{new Date(detailedTalent.contractId.endDate).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="detail-section">
          <h2>System Information</h2>
          <div className="info-grid">
            <div className="info-item">
              <label>Created:</label>
              <span>{new Date(detailedTalent.createdAt).toLocaleString()}</span>
            </div>
            <div className="info-item">
              <label>Last Updated:</label>
              <span>{new Date(detailedTalent.updatedAt).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TalentDetail;