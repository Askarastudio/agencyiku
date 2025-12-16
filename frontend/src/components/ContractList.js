import React, { useState, useEffect } from 'react';
import contractApi from '../services/contractApi';
import './ContractList.css';

const ContractList = ({ onSelectContract, onEditContract, onCreateContract }) => {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    search: '',
    expiring: false,
    page: 1,
    limit: 10
  });
  const [pagination, setPagination] = useState({});
  const [selectedContracts, setSelectedContracts] = useState([]);

  useEffect(() => {
    fetchContracts();
  }, [filters]);

  const fetchContracts = async () => {
    try {
      setLoading(true);
      setError('');
      
      const params = { ...filters };
      if (params.expiring) {
        params.expiring = 'true';
      }
      
      const response = await contractApi.getContracts(params);
      setContracts(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError(err.error || 'Failed to fetch contracts');
      console.error('Fetch contracts error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1 // Reset to first page when filtering
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchContracts();
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handleSelectContract = (contractId) => {
    setSelectedContracts(prev => {
      if (prev.includes(contractId)) {
        return prev.filter(id => id !== contractId);
      } else {
        return [...prev, contractId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedContracts.length === contracts.length) {
      setSelectedContracts([]);
    } else {
      setSelectedContracts(contracts.map(contract => contract._id));
    }
  };

  const handleBatchStatusUpdate = async (status) => {
    if (selectedContracts.length === 0) {
      alert('Please select contracts to update');
      return;
    }

    try {
      await contractApi.updateContractStatus(selectedContracts, status);
      setSelectedContracts([]);
      fetchContracts();
      alert(`Successfully updated ${selectedContracts.length} contracts to ${status}`);
    } catch (err) {
      alert(err.error || 'Failed to update contract status');
    }
  };

  const handleRenewContract = async (contractId) => {
    const newEndDate = prompt('Enter new end date (YYYY-MM-DD):');
    if (!newEndDate) return;

    try {
      await contractApi.renewContract(contractId, { newEndDate });
      fetchContracts();
      alert('Contract renewed successfully');
    } catch (err) {
      alert(err.error || 'Failed to renew contract');
    }
  };

  const handleTerminateContract = async (contractId) => {
    if (!window.confirm('Are you sure you want to terminate this contract?')) {
      return;
    }

    try {
      await contractApi.terminateContract(contractId);
      fetchContracts();
      alert('Contract terminated successfully');
    } catch (err) {
      alert(err.error || 'Failed to terminate contract');
    }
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

  const getUrgencyClass = (contract) => {
    if (contract.status !== 'active') return '';
    
    const remainingDays = contract.remainingDays;
    if (remainingDays <= 3) return 'urgency-critical';
    if (remainingDays <= 7) return 'urgency-high';
    if (remainingDays <= 14) return 'urgency-medium';
    return '';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID');
  };

  if (loading) {
    return <div className="loading">Loading contracts...</div>;
  }

  return (
    <div className="contract-list">
      <div className="contract-list-header">
        <h2>Contract Management</h2>
        <button 
          className="btn btn-primary"
          onClick={onCreateContract}
        >
          Create New Contract
        </button>
      </div>

      {/* Filters */}
      <div className="contract-filters">
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search by contract number or talent name..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="search-input"
          />
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>

        <div className="filter-controls">
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="filter-select"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="renewed">Renewed</option>
            <option value="terminated">Terminated</option>
          </select>

          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={filters.expiring}
              onChange={(e) => handleFilterChange('expiring', e.target.checked)}
            />
            Expiring Soon (30 days)
          </label>
        </div>
      </div>

      {/* Batch Actions */}
      {selectedContracts.length > 0 && (
        <div className="batch-actions">
          <span>{selectedContracts.length} contracts selected</span>
          <div className="batch-buttons">
            <button 
              className="btn btn-warning"
              onClick={() => handleBatchStatusUpdate('expired')}
            >
              Mark as Expired
            </button>
            <button 
              className="btn btn-danger"
              onClick={() => handleBatchStatusUpdate('terminated')}
            >
              Terminate
            </button>
          </div>
        </div>
      )}

      {error && <div className="error-message">{error}</div>}

      {/* Contract Table */}
      <div className="contract-table-container">
        <table className="contract-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={selectedContracts.length === contracts.length && contracts.length > 0}
                  onChange={handleSelectAll}
                />
              </th>
              <th>Contract Number</th>
              <th>Talent</th>
              <th>Type</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Remaining Days</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map(contract => (
              <tr 
                key={contract._id} 
                className={`contract-row ${getUrgencyClass(contract)}`}
              >
                <td>
                  <input
                    type="checkbox"
                    checked={selectedContracts.includes(contract._id)}
                    onChange={() => handleSelectContract(contract._id)}
                  />
                </td>
                <td>
                  <button
                    className="contract-number-link"
                    onClick={() => onSelectContract(contract)}
                  >
                    {contract.contractNumber}
                  </button>
                </td>
                <td>
                  <div className="talent-info">
                    <div className="talent-name">{contract.talentId?.name}</div>
                    <div className="talent-email">{contract.talentId?.email}</div>
                  </div>
                </td>
                <td>
                  <span className={`talent-type ${contract.talentId?.type}`}>
                    {contract.talentId?.type}
                  </span>
                </td>
                <td>{formatDate(contract.startDate)}</td>
                <td>{formatDate(contract.endDate)}</td>
                <td>
                  <span className={`remaining-days ${getUrgencyClass(contract)}`}>
                    {contract.status === 'active' ? contract.remainingDays : '-'}
                  </span>
                </td>
                <td>
                  <span className={`status-badge ${getStatusBadgeClass(contract.status)}`}>
                    {contract.status}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => onEditContract(contract)}
                      title="Edit Contract"
                    >
                      Edit
                    </button>
                    {contract.status === 'active' && (
                      <>
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => handleRenewContract(contract._id)}
                          title="Renew Contract"
                        >
                          Renew
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleTerminateContract(contract._id)}
                          title="Terminate Contract"
                        >
                          Terminate
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {contracts.length === 0 && !loading && (
          <div className="no-contracts">
            <p>No contracts found.</p>
            <button 
              className="btn btn-primary"
              onClick={onCreateContract}
            >
              Create First Contract
            </button>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-secondary"
            disabled={pagination.page <= 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            Previous
          </button>
          
          <span className="pagination-info">
            Page {pagination.page} of {pagination.pages} 
            ({pagination.total} total contracts)
          </span>
          
          <button
            className="btn btn-secondary"
            disabled={pagination.page >= pagination.pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ContractList;