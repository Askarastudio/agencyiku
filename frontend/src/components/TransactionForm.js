import { useState, useEffect } from 'react';
import { financeApi } from '../services/financeApi';
import { talentApi } from '../services/talentApi';
import './TransactionForm.css';

const TransactionForm = ({ transaction, mode, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    type: 'cash_in',
    category: 'kas_besar',
    amount: '',
    description: '',
    talentId: '',
    bankAccount: '',
    referenceNumber: '',
    metadata: {
      diamondCount: '',
      productId: '',
      productName: '',
      conversionRate: '',
      notes: ''
    }
  });
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadTalents();
    
    if (mode === 'edit' && transaction) {
      setFormData({
        type: transaction.type || 'cash_in',
        category: transaction.category || 'kas_besar',
        amount: transaction.amount?.toString() || '',
        description: transaction.description || '',
        talentId: transaction.talentId?._id || '',
        bankAccount: transaction.bankAccount || '',
        referenceNumber: transaction.referenceNumber || '',
        metadata: {
          diamondCount: transaction.metadata?.diamondCount?.toString() || '',
          productId: transaction.metadata?.productId || '',
          productName: transaction.metadata?.productName || '',
          conversionRate: transaction.metadata?.conversionRate?.toString() || '',
          notes: transaction.metadata?.notes || ''
        }
      });
    }
  }, [mode, transaction]);

  const loadTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active' });
      setTalents(response.data);
    } catch (error) {
      console.error('Error loading talents:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('metadata.')) {
      const metadataField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          [metadataField]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.type) {
      newErrors.type = 'Transaction type is required';
    }

    if (!formData.category) {
      newErrors.category = 'Category is required';
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Amount must be greater than 0';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    // Type-specific validations
    if (['diamond_gift', 'affiliate_sale'].includes(formData.type) && !formData.talentId) {
      newErrors.talentId = 'Talent is required for this transaction type';
    }

    if (formData.type === 'bank_transfer' && formData.category !== 'bank') {
      newErrors.category = 'Bank transfers must use bank category';
    }

    if (formData.category === 'bank' && !formData.bankAccount.trim()) {
      newErrors.bankAccount = 'Bank account is required for bank transactions';
    }

    if (formData.type === 'diamond_gift') {
      if (!formData.metadata.diamondCount || parseFloat(formData.metadata.diamondCount) <= 0) {
        newErrors['metadata.diamondCount'] = 'Diamond count is required for diamond gifts';
      }
      if (!formData.metadata.conversionRate || parseFloat(formData.metadata.conversionRate) <= 0) {
        newErrors['metadata.conversionRate'] = 'Conversion rate is required for diamond gifts';
      }
    }

    if (formData.type === 'affiliate_sale' && !formData.metadata.productId.trim()) {
      newErrors['metadata.productId'] = 'Product ID is required for affiliate sales';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        amount: parseFloat(formData.amount)
      };

      // Clean up metadata - remove empty values
      const cleanMetadata = {};
      Object.keys(formData.metadata).forEach(key => {
        const value = formData.metadata[key];
        if (value !== '' && value !== null && value !== undefined) {
          if (key === 'diamondCount' || key === 'conversionRate') {
            cleanMetadata[key] = parseFloat(value);
          } else {
            cleanMetadata[key] = value;
          }
        }
      });
      
      if (Object.keys(cleanMetadata).length > 0) {
        submitData.metadata = cleanMetadata;
      }

      if (mode === 'edit') {
        await financeApi.updateTransaction(transaction._id, submitData);
      } else {
        await financeApi.createTransaction(submitData);
      }

      onSave();
    } catch (error) {
      console.error('Error saving transaction:', error);
      
      if (error.response?.data?.details) {
        // Handle validation errors from server
        const serverErrors = {};
        error.response.data.details.forEach(detail => {
          serverErrors[detail.path] = detail.msg;
        });
        setErrors(serverErrors);
      } else {
        alert('Error saving transaction: ' + (error.response?.data?.error || error.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const getTransactionTypeOptions = () => {
    return [
      { value: 'cash_in', label: 'Cash In' },
      { value: 'cash_out', label: 'Cash Out' },
      { value: 'expense', label: 'Expense' },
      { value: 'diamond_gift', label: 'Diamond Gift' },
      { value: 'affiliate_sale', label: 'Affiliate Sale' },
      { value: 'salary', label: 'Salary' },
      { value: 'shu', label: 'SHU' },
      { value: 'bank_transfer', label: 'Bank Transfer' }
    ];
  };

  const getCategoryOptions = () => {
    return [
      { value: 'kas_besar', label: 'Kas Besar' },
      { value: 'kas_kecil', label: 'Kas Kecil' },
      { value: 'bank', label: 'Bank' }
    ];
  };

  const shouldShowTalentField = () => {
    return ['diamond_gift', 'affiliate_sale', 'salary', 'shu'].includes(formData.type);
  };

  const shouldShowBankField = () => {
    return formData.category === 'bank';
  };

  const shouldShowDiamondFields = () => {
    return formData.type === 'diamond_gift';
  };

  const shouldShowAffiliateFields = () => {
    return formData.type === 'affiliate_sale';
  };

  return (
    <div className="transaction-form">
      <div className="form-header">
        <h2>{mode === 'edit' ? 'Edit Transaction' : 'Create New Transaction'}</h2>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Basic Information */}
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label>Transaction Type *</label>
              <select
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className={errors.type ? 'error' : ''}
                required
              >
                {getTransactionTypeOptions().map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {errors.type && <span className="error-message">{errors.type}</span>}
            </div>

            <div className="form-group">
              <label>Category *</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className={errors.category ? 'error' : ''}
                required
              >
                {getCategoryOptions().map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {errors.category && <span className="error-message">{errors.category}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Amount (IDR) *</label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleInputChange}
                className={errors.amount ? 'error' : ''}
                min="0"
                step="1000"
                required
              />
              {errors.amount && <span className="error-message">{errors.amount}</span>}
            </div>

            <div className="form-group">
              <label>Reference Number</label>
              <input
                type="text"
                name="referenceNumber"
                value={formData.referenceNumber}
                onChange={handleInputChange}
                placeholder="Optional reference number"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Description *</label>
            <input
              type="text"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className={errors.description ? 'error' : ''}
              placeholder="Enter transaction description"
              required
            />
            {errors.description && <span className="error-message">{errors.description}</span>}
          </div>
        </div>

        {/* Conditional Fields */}
        {shouldShowTalentField() && (
          <div className="form-section">
            <h3>Talent Information</h3>
            <div className="form-group">
              <label>Talent {['diamond_gift', 'affiliate_sale'].includes(formData.type) ? '*' : ''}</label>
              <select
                name="talentId"
                value={formData.talentId}
                onChange={handleInputChange}
                className={errors.talentId ? 'error' : ''}
                required={['diamond_gift', 'affiliate_sale'].includes(formData.type)}
              >
                <option value="">Select talent</option>
                {talents.map(talent => (
                  <option key={talent._id} value={talent._id}>
                    {talent.name} ({talent.type})
                  </option>
                ))}
              </select>
              {errors.talentId && <span className="error-message">{errors.talentId}</span>}
            </div>
          </div>
        )}

        {shouldShowBankField() && (
          <div className="form-section">
            <h3>Bank Information</h3>
            <div className="form-group">
              <label>Bank Account *</label>
              <input
                type="text"
                name="bankAccount"
                value={formData.bankAccount}
                onChange={handleInputChange}
                className={errors.bankAccount ? 'error' : ''}
                placeholder="Enter bank account"
                required
              />
              {errors.bankAccount && <span className="error-message">{errors.bankAccount}</span>}
            </div>
          </div>
        )}

        {shouldShowDiamondFields() && (
          <div className="form-section">
            <h3>Diamond Gift Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Diamond Count *</label>
                <input
                  type="number"
                  name="metadata.diamondCount"
                  value={formData.metadata.diamondCount}
                  onChange={handleInputChange}
                  className={errors['metadata.diamondCount'] ? 'error' : ''}
                  min="0"
                  required
                />
                {errors['metadata.diamondCount'] && (
                  <span className="error-message">{errors['metadata.diamondCount']}</span>
                )}
              </div>

              <div className="form-group">
                <label>Conversion Rate (IDR per diamond) *</label>
                <input
                  type="number"
                  name="metadata.conversionRate"
                  value={formData.metadata.conversionRate}
                  onChange={handleInputChange}
                  className={errors['metadata.conversionRate'] ? 'error' : ''}
                  min="0"
                  step="0.01"
                  required
                />
                {errors['metadata.conversionRate'] && (
                  <span className="error-message">{errors['metadata.conversionRate']}</span>
                )}
              </div>
            </div>
          </div>
        )}

        {shouldShowAffiliateFields() && (
          <div className="form-section">
            <h3>Affiliate Sale Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Product ID *</label>
                <input
                  type="text"
                  name="metadata.productId"
                  value={formData.metadata.productId}
                  onChange={handleInputChange}
                  className={errors['metadata.productId'] ? 'error' : ''}
                  placeholder="Enter product ID"
                  required
                />
                {errors['metadata.productId'] && (
                  <span className="error-message">{errors['metadata.productId']}</span>
                )}
              </div>

              <div className="form-group">
                <label>Product Name</label>
                <input
                  type="text"
                  name="metadata.productName"
                  value={formData.metadata.productName}
                  onChange={handleInputChange}
                  placeholder="Enter product name"
                />
              </div>
            </div>
          </div>
        )}

        {/* Additional Notes */}
        <div className="form-section">
          <h3>Additional Information</h3>
          <div className="form-group">
            <label>Notes</label>
            <textarea
              name="metadata.notes"
              value={formData.metadata.notes}
              onChange={handleInputChange}
              placeholder="Additional notes or comments"
              rows="3"
            />
          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading ? 'Saving...' : (mode === 'edit' ? 'Update Transaction' : 'Create Transaction')}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="secondary-button"
            disabled={loading}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default TransactionForm;