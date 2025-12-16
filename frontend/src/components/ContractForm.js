import React, { useState, useEffect } from 'react';
import contractApi from '../services/contractApi';
import talentApi from '../services/talentApi';
import './ContractForm.css';

const ContractForm = ({ contract, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    talentId: '',
    startDate: '',
    endDate: '',
    status: 'active',
    terms: {
      commissionRate: {
        diamond: 0.5,
        affiliate: 0.3
      },
      minimumHours: 0,
      bonusStructure: {}
    },
    documents: []
  });
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    fetchTalents();
    
    if (contract) {
      setFormData({
        talentId: contract.talentId?._id || '',
        startDate: contract.startDate ? contract.startDate.split('T')[0] : '',
        endDate: contract.endDate ? contract.endDate.split('T')[0] : '',
        status: contract.status || 'active',
        terms: {
          commissionRate: {
            diamond: contract.terms?.commissionRate?.diamond || 0.5,
            affiliate: contract.terms?.commissionRate?.affiliate || 0.3
          },
          minimumHours: contract.terms?.minimumHours || 0,
          bonusStructure: contract.terms?.bonusStructure || {}
        },
        documents: contract.documents || []
      });
    }
  }, [contract]);

  const fetchTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active', limit: 100 });
      setTalents(response.data);
    } catch (err) {
      console.error('Failed to fetch talents:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    
    if (name.includes('.')) {
      const [parent, child, grandchild] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: grandchild ? {
            ...prev[parent][child],
            [grandchild]: type === 'number' ? parseFloat(value) || 0 : value
          } : type === 'number' ? parseFloat(value) || 0 : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'number' ? parseFloat(value) || 0 : value
      }));
    }

    // Clear validation error for this field
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleDocumentAdd = () => {
    setFormData(prev => ({
      ...prev,
      documents: [...prev.documents, '']
    }));
  };

  const handleDocumentChange = (index, value) => {
    setFormData(prev => ({
      ...prev,
      documents: prev.documents.map((doc, i) => i === index ? value : doc)
    }));
  };

  const handleDocumentRemove = (index) => {
    setFormData(prev => ({
      ...prev,
      documents: prev.documents.filter((_, i) => i !== index)
    }));
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.talentId) {
      errors.talentId = 'Talent is required';
    }

    if (!formData.startDate) {
      errors.startDate = 'Start date is required';
    }

    if (!formData.endDate) {
      errors.endDate = 'End date is required';
    }

    if (formData.startDate && formData.endDate) {
      if (new Date(formData.endDate) <= new Date(formData.startDate)) {
        errors.endDate = 'End date must be after start date';
      }
    }

    if (formData.terms.commissionRate.diamond < 0 || formData.terms.commissionRate.diamond > 1) {
      errors.diamondCommission = 'Diamond commission must be between 0 and 1';
    }

    if (formData.terms.commissionRate.affiliate < 0 || formData.terms.commissionRate.affiliate > 1) {
      errors.affiliateCommission = 'Affiliate commission must be between 0 and 1';
    }

    if (formData.terms.minimumHours < 0) {
      errors.minimumHours = 'Minimum hours cannot be negative';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      let response;
      if (contract) {
        response = await contractApi.updateContract(contract._id, formData);
      } else {
        response = await contractApi.createContract(formData);
      }
      
      onSave(response.data);
    } catch (err) {
      setError(err.error || 'Failed to save contract');
      
      // Handle validation errors from server
      if (err.details && Array.isArray(err.details)) {
        const serverErrors = {};
        err.details.forEach(detail => {
          serverErrors[detail.path] = detail.msg;
        });
        setValidationErrors(serverErrors);
      }
    } finally {
      setLoading(false);
    }
  };

  const calculateContractDuration = () => {
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    }
    return 0;
  };

  const selectedTalent = talents.find(t => t._id === formData.talentId);

  return (
    <div className="contract-form-container">
      <div className="contract-form-header">
        <h2>{contract ? 'Edit Contract' : 'Create New Contract'}</h2>
        <button 
          type="button" 
          className="btn btn-secondary"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit} className="contract-form">
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="talentId">Talent *</label>
              <select
                id="talentId"
                name="talentId"
                value={formData.talentId}
                onChange={handleInputChange}
                className={validationErrors.talentId ? 'error' : ''}
                disabled={!!contract} // Don't allow changing talent for existing contracts
              >
                <option value="">Select Talent</option>
                {talents.map(talent => (
                  <option key={talent._id} value={talent._id}>
                    {talent.name} ({talent.type})
                  </option>
                ))}
              </select>
              {validationErrors.talentId && (
                <span className="error-text">{validationErrors.talentId}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="renewed">Renewed</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="startDate">Start Date *</label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                value={formData.startDate}
                onChange={handleInputChange}
                className={validationErrors.startDate ? 'error' : ''}
              />
              {validationErrors.startDate && (
                <span className="error-text">{validationErrors.startDate}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="endDate">End Date *</label>
              <input
                type="date"
                id="endDate"
                name="endDate"
                value={formData.endDate}
                onChange={handleInputChange}
                className={validationErrors.endDate ? 'error' : ''}
              />
              {validationErrors.endDate && (
                <span className="error-text">{validationErrors.endDate}</span>
              )}
            </div>
          </div>

          {formData.startDate && formData.endDate && (
            <div className="contract-duration">
              <strong>Contract Duration: {calculateContractDuration()} days</strong>
            </div>
          )}
        </div>

        <div className="form-section">
          <h3>Contract Terms</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="terms.commissionRate.diamond">Diamond Commission Rate *</label>
              <input
                type="number"
                id="terms.commissionRate.diamond"
                name="terms.commissionRate.diamond"
                value={formData.terms.commissionRate.diamond}
                onChange={handleInputChange}
                min="0"
                max="1"
                step="0.01"
                className={validationErrors.diamondCommission ? 'error' : ''}
              />
              <small>Enter as decimal (e.g., 0.5 for 50%)</small>
              {validationErrors.diamondCommission && (
                <span className="error-text">{validationErrors.diamondCommission}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="terms.commissionRate.affiliate">Affiliate Commission Rate *</label>
              <input
                type="number"
                id="terms.commissionRate.affiliate"
                name="terms.commissionRate.affiliate"
                value={formData.terms.commissionRate.affiliate}
                onChange={handleInputChange}
                min="0"
                max="1"
                step="0.01"
                className={validationErrors.affiliateCommission ? 'error' : ''}
              />
              <small>Enter as decimal (e.g., 0.3 for 30%)</small>
              {validationErrors.affiliateCommission && (
                <span className="error-text">{validationErrors.affiliateCommission}</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="terms.minimumHours">Minimum Hours per Month</label>
            <input
              type="number"
              id="terms.minimumHours"
              name="terms.minimumHours"
              value={formData.terms.minimumHours}
              onChange={handleInputChange}
              min="0"
              className={validationErrors.minimumHours ? 'error' : ''}
            />
            {validationErrors.minimumHours && (
              <span className="error-text">{validationErrors.minimumHours}</span>
            )}
          </div>
        </div>

        <div className="form-section">
          <h3>Documents</h3>
          
          {formData.documents.map((doc, index) => (
            <div key={index} className="document-row">
              <input
                type="text"
                value={doc}
                onChange={(e) => handleDocumentChange(index, e.target.value)}
                placeholder="Document path or URL"
                className="document-input"
              />
              <button
                type="button"
                onClick={() => handleDocumentRemove(index)}
                className="btn btn-danger btn-sm"
              >
                Remove
              </button>
            </div>
          ))}
          
          <button
            type="button"
            onClick={handleDocumentAdd}
            className="btn btn-secondary btn-sm"
          >
            Add Document
          </button>
        </div>

        {selectedTalent && (
          <div className="form-section">
            <h3>Talent Information</h3>
            <div className="talent-preview">
              <div className="talent-detail">
                <strong>Name:</strong> {selectedTalent.name}
              </div>
              <div className="talent-detail">
                <strong>Type:</strong> {selectedTalent.type}
              </div>
              <div className="talent-detail">
                <strong>Email:</strong> {selectedTalent.email || 'Not provided'}
              </div>
              <div className="talent-detail">
                <strong>Phone:</strong> {selectedTalent.phone || 'Not provided'}
              </div>
              <div className="talent-detail">
                <strong>Current Commission Rates:</strong> 
                Diamond: {(selectedTalent.commissionRate?.diamond * 100 || 50)}%, 
                Affiliate: {(selectedTalent.commissionRate?.affiliate * 100 || 30)}%
              </div>
            </div>
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            onClick={onCancel}
            className="btn btn-secondary"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Saving...' : (contract ? 'Update Contract' : 'Create Contract')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ContractForm;