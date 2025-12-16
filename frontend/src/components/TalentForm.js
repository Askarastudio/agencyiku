import { useState, useEffect } from 'react';
import { talentApi } from '../services/talentApi';
import './TalentForm.css';

const TalentForm = ({ talent, onSave, onCancel, mode = 'create' }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    type: 'individual',
    status: 'active',
    joinDate: new Date().toISOString().split('T')[0],
    parentGroup: '',
    groupMembers: [],
    commissionRate: {
      diamond: 0.5,
      affiliate: 0.3
    },
    bankAccount: {
      accountNumber: '',
      bankName: '',
      accountHolder: ''
    }
  });

  const [availableGroups, setAvailableGroups] = useState([]);
  const [availableIndividuals, setAvailableIndividuals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    // Load existing talent data if editing
    if (mode === 'edit' && talent) {
      setFormData({
        name: talent.name || '',
        email: talent.email || '',
        phone: talent.phone || '',
        type: talent.type || 'individual',
        status: talent.status || 'active',
        joinDate: talent.joinDate ? new Date(talent.joinDate).toISOString().split('T')[0] : '',
        parentGroup: talent.parentGroup?._id || '',
        groupMembers: talent.groupMembers?.map(member => member._id) || [],
        commissionRate: {
          diamond: talent.commissionRate?.diamond || 0.5,
          affiliate: talent.commissionRate?.affiliate || 0.3
        },
        bankAccount: {
          accountNumber: talent.bankAccount?.accountNumber || '',
          bankName: talent.bankAccount?.bankName || '',
          accountHolder: talent.bankAccount?.accountHolder || ''
        }
      });
    }

    // Load available groups and individuals
    loadAvailableOptions();
  }, [talent, mode]);

  const loadAvailableOptions = async () => {
    try {
      // Load groups for parent group selection
      const groupsResponse = await talentApi.getTalentsByType('group');
      setAvailableGroups(groupsResponse.data);

      // Load ungrouped individuals for group member selection
      const individualsResponse = await talentApi.getUngroupedIndividuals();
      setAvailableIndividuals(individualsResponse.data);
    } catch (error) {
      console.error('Error loading options:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value, type: inputType } = e.target;
    
    if (name.includes('.')) {
      // Handle nested objects
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: inputType === 'number' ? parseFloat(value) : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: inputType === 'number' ? parseFloat(value) : value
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

  const handleGroupMembersChange = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
    setFormData(prev => ({
      ...prev,
      groupMembers: selectedOptions
    }));
  };

  const validateForm = () => {
    const errors = {};

    // Name validation
    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    } else if (formData.name.length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    // Email validation (optional but must be valid if provided)
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Phone validation (optional but must be valid if provided)
    if (formData.phone && !/^(\+62|62|0)[0-9]{9,13}$/.test(formData.phone)) {
      errors.phone = 'Please enter a valid Indonesian phone number';
    }

    // Type-specific validations
    if (formData.type === 'individual' && formData.groupMembers.length > 0) {
      errors.groupMembers = 'Individual talents cannot have group members';
    }

    if (formData.type === 'group' && formData.parentGroup) {
      errors.parentGroup = 'Group talents cannot have a parent group';
    }

    // Commission rate validation
    if (formData.commissionRate.diamond < 0 || formData.commissionRate.diamond > 1) {
      errors['commissionRate.diamond'] = 'Diamond commission rate must be between 0 and 1';
    }

    if (formData.commissionRate.affiliate < 0 || formData.commissionRate.affiliate > 1) {
      errors['commissionRate.affiliate'] = 'Affiliate commission rate must be between 0 and 1';
    }

    // Bank account validation (all or none)
    const bankFields = [formData.bankAccount.accountNumber, formData.bankAccount.bankName, formData.bankAccount.accountHolder];
    const filledBankFields = bankFields.filter(field => field.trim()).length;
    
    if (filledBankFields > 0 && filledBankFields < 3) {
      errors.bankAccount = 'Please fill all bank account fields or leave them empty';
    }

    if (formData.bankAccount.accountNumber && !/^[0-9]{10,20}$/.test(formData.bankAccount.accountNumber)) {
      errors['bankAccount.accountNumber'] = 'Account number must be 10-20 digits';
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
      // Clean up empty fields
      const cleanedData = { ...formData };
      
      // Remove empty email and phone
      if (!cleanedData.email.trim()) delete cleanedData.email;
      if (!cleanedData.phone.trim()) delete cleanedData.phone;
      
      // Remove empty parent group
      if (!cleanedData.parentGroup) delete cleanedData.parentGroup;
      
      // Remove empty bank account fields
      if (!cleanedData.bankAccount.accountNumber.trim()) {
        cleanedData.bankAccount = {};
      }

      let result;
      if (mode === 'edit') {
        result = await talentApi.updateTalent(talent._id, cleanedData);
      } else {
        result = await talentApi.createTalent(cleanedData);
      }

      if (onSave) {
        onSave(result.data);
      }
    } catch (error) {
      console.error('Error saving talent:', error);
      setError(error.response?.data?.error || 'Failed to save talent');
      
      // Handle validation errors from server
      if (error.response?.data?.details) {
        const serverErrors = {};
        error.response.data.details.forEach(detail => {
          serverErrors[detail.param] = detail.msg;
        });
        setValidationErrors(serverErrors);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="talent-form">
      <div className="form-header">
        <h2>{mode === 'edit' ? 'Edit Talent' : 'Create New Talent'}</h2>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="form">
        {/* Basic Information */}
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={validationErrors.name ? 'error' : ''}
                disabled={loading}
                required
              />
              {validationErrors.name && (
                <span className="field-error">{validationErrors.name}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="type">Type *</label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                disabled={loading}
                required
              >
                <option value="individual">Individual</option>
                <option value="group">Group</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={validationErrors.email ? 'error' : ''}
                disabled={loading}
              />
              {validationErrors.email && (
                <span className="field-error">{validationErrors.email}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className={validationErrors.phone ? 'error' : ''}
                placeholder="e.g., 081234567890"
                disabled={loading}
              />
              {validationErrors.phone && (
                <span className="field-error">{validationErrors.phone}</span>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={loading}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="joinDate">Join Date</label>
              <input
                type="date"
                id="joinDate"
                name="joinDate"
                value={formData.joinDate}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          </div>
        </div>

        {/* Group Relationships */}
        <div className="form-section">
          <h3>Group Relationships</h3>
          
          {formData.type === 'individual' && (
            <div className="form-group">
              <label htmlFor="parentGroup">Parent Group</label>
              <select
                id="parentGroup"
                name="parentGroup"
                value={formData.parentGroup}
                onChange={handleChange}
                className={validationErrors.parentGroup ? 'error' : ''}
                disabled={loading}
              >
                <option value="">No Group</option>
                {availableGroups.map(group => (
                  <option key={group._id} value={group._id}>
                    {group.name}
                  </option>
                ))}
              </select>
              {validationErrors.parentGroup && (
                <span className="field-error">{validationErrors.parentGroup}</span>
              )}
            </div>
          )}

          {formData.type === 'group' && (
            <div className="form-group">
              <label htmlFor="groupMembers">Group Members</label>
              <select
                id="groupMembers"
                name="groupMembers"
                multiple
                value={formData.groupMembers}
                onChange={handleGroupMembersChange}
                className={validationErrors.groupMembers ? 'error' : ''}
                disabled={loading}
                size="5"
              >
                {availableIndividuals.map(individual => (
                  <option key={individual._id} value={individual._id}>
                    {individual.name}
                  </option>
                ))}
              </select>
              <small>Hold Ctrl/Cmd to select multiple members</small>
              {validationErrors.groupMembers && (
                <span className="field-error">{validationErrors.groupMembers}</span>
              )}
            </div>
          )}
        </div>

        {/* Commission Rates */}
        <div className="form-section">
          <h3>Commission Rates</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="commissionRate.diamond">Diamond Commission Rate</label>
              <input
                type="number"
                id="commissionRate.diamond"
                name="commissionRate.diamond"
                value={formData.commissionRate.diamond}
                onChange={handleChange}
                min="0"
                max="1"
                step="0.01"
                className={validationErrors['commissionRate.diamond'] ? 'error' : ''}
                disabled={loading}
              />
              <small>Rate between 0 and 1 (e.g., 0.5 for 50%)</small>
              {validationErrors['commissionRate.diamond'] && (
                <span className="field-error">{validationErrors['commissionRate.diamond']}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="commissionRate.affiliate">Affiliate Commission Rate</label>
              <input
                type="number"
                id="commissionRate.affiliate"
                name="commissionRate.affiliate"
                value={formData.commissionRate.affiliate}
                onChange={handleChange}
                min="0"
                max="1"
                step="0.01"
                className={validationErrors['commissionRate.affiliate'] ? 'error' : ''}
                disabled={loading}
              />
              <small>Rate between 0 and 1 (e.g., 0.3 for 30%)</small>
              {validationErrors['commissionRate.affiliate'] && (
                <span className="field-error">{validationErrors['commissionRate.affiliate']}</span>
              )}
            </div>
          </div>
        </div>

        {/* Bank Account */}
        <div className="form-section">
          <h3>Bank Account (Optional)</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="bankAccount.bankName">Bank Name</label>
              <input
                type="text"
                id="bankAccount.bankName"
                name="bankAccount.bankName"
                value={formData.bankAccount.bankName}
                onChange={handleChange}
                placeholder="e.g., Bank BCA"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="bankAccount.accountNumber">Account Number</label>
              <input
                type="text"
                id="bankAccount.accountNumber"
                name="bankAccount.accountNumber"
                value={formData.bankAccount.accountNumber}
                onChange={handleChange}
                className={validationErrors['bankAccount.accountNumber'] ? 'error' : ''}
                placeholder="1234567890"
                disabled={loading}
              />
              {validationErrors['bankAccount.accountNumber'] && (
                <span className="field-error">{validationErrors['bankAccount.accountNumber']}</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="bankAccount.accountHolder">Account Holder Name</label>
            <input
              type="text"
              id="bankAccount.accountHolder"
              name="bankAccount.accountHolder"
              value={formData.bankAccount.accountHolder}
              onChange={handleChange}
              placeholder="Account holder name"
              disabled={loading}
            />
          </div>

          {validationErrors.bankAccount && (
            <div className="field-error">{validationErrors.bankAccount}</div>
          )}
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={onCancel}
            className="cancel-button"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="submit-button"
            disabled={loading}
          >
            {loading ? 'Saving...' : (mode === 'edit' ? 'Update Talent' : 'Create Talent')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TalentForm;