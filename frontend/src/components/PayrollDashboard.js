import React, { useState, useEffect } from 'react';
import { 
  getPayrolls, 
  getPayrollSummary, 
  calculatePayroll, 
  bulkCalculatePayroll,
  approvePayroll,
  markPayrollAsPaid,
  deletePayroll
} from '../services/payrollApi';
import { getTalents } from '../services/talentApi';
import './PayrollDashboard.css';

const PayrollDashboard = () => {
  const [payrolls, setPayrolls] = useState([]);
  const [talents, setTalents] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Filters and pagination
  const [filters, setFilters] = useState({
    status: '',
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    talentId: '',
    page: 1,
    limit: 10
  });
  
  // Modal states
  const [showCalculateModal, setShowCalculateModal] = useState(false);
  const [showBulkModal, setBulkModal] = useState(false);
  const [selectedTalent, setSelectedTalent] = useState('');
  const [calculationPeriod, setCalculationPeriod] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1
  });

  useEffect(() => {
    fetchPayrolls();
    fetchTalents();
    fetchSummary();
  }, [filters]);

  const fetchPayrolls = async () => {
    try {
      setLoading(true);
      const response = await getPayrolls(filters);
      setPayrolls(response.data);
      setError('');
    } catch (err) {
      setError(err.error || 'Failed to fetch payrolls');
    } finally {
      setLoading(false);
    }
  };

  const fetchTalents = async () => {
    try {
      const response = await getTalents({ status: 'active' });
      setTalents(response.data);
    } catch (err) {
      console.error('Failed to fetch talents:', err);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await getPayrollSummary(filters.year, filters.month);
      setSummary(response.data.summary);
    } catch (err) {
      console.error('Failed to fetch summary:', err);
    }
  };

  const handleCalculatePayroll = async () => {
    if (!selectedTalent) {
      setError('Please select a talent');
      return;
    }

    try {
      setLoading(true);
      await calculatePayroll(selectedTalent, calculationPeriod.year, calculationPeriod.month);
      setSuccess('Payroll calculated successfully');
      setShowCalculateModal(false);
      setSelectedTalent('');
      fetchPayrolls();
      fetchSummary();
    } catch (err) {
      setError(err.error || 'Failed to calculate payroll');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkCalculate = async () => {
    try {
      setLoading(true);
      const response = await bulkCalculatePayroll(calculationPeriod.year, calculationPeriod.month);
      setSuccess(`Bulk calculation completed: ${response.data.summary.successful} successful, ${response.data.summary.errors} errors`);
      setBulkModal(false);
      fetchPayrolls();
      fetchSummary();
    } catch (err) {
      setError(err.error || 'Failed to bulk calculate payrolls');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (payrollId) => {
    try {
      await approvePayroll(payrollId);
      setSuccess('Payroll approved successfully');
      fetchPayrolls();
      fetchSummary();
    } catch (err) {
      setError(err.error || 'Failed to approve payroll');
    }
  };

  const handleMarkAsPaid = async (payrollId) => {
    try {
      await markPayrollAsPaid(payrollId);
      setSuccess('Payroll marked as paid successfully');
      fetchPayrolls();
      fetchSummary();
    } catch (err) {
      setError(err.error || 'Failed to mark payroll as paid');
    }
  };

  const handleDelete = async (payrollId) => {
    if (!window.confirm('Are you sure you want to delete this payroll?')) {
      return;
    }

    try {
      await deletePayroll(payrollId);
      setSuccess('Payroll deleted successfully');
      fetchPayrolls();
      fetchSummary();
    } catch (err) {
      setError(err.error || 'Failed to delete payroll');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      draft: 'status-draft',
      approved: 'status-approved',
      paid: 'status-paid'
    };
    return <span className={`status-badge ${statusClasses[status]}`}>{status.toUpperCase()}</span>;
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="payroll-dashboard">
      <div className="dashboard-header">
        <h1>Payroll Management</h1>
        <div className="header-actions">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCalculateModal(true)}
          >
            Calculate Payroll
          </button>
          <button 
            className="btn btn-secondary"
            onClick={() => setBulkModal(true)}
          >
            Bulk Calculate
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Summary Cards */}
      {summary && (
        <div className="summary-cards">
          <div className="summary-card">
            <h3>Draft</h3>
            <p className="count">{summary.draft.count}</p>
            <p className="amount">{formatCurrency(summary.draft.totalNet)}</p>
          </div>
          <div className="summary-card">
            <h3>Approved</h3>
            <p className="count">{summary.approved.count}</p>
            <p className="amount">{formatCurrency(summary.approved.totalNet)}</p>
          </div>
          <div className="summary-card">
            <h3>Paid</h3>
            <p className="count">{summary.paid.count}</p>
            <p className="amount">{formatCurrency(summary.paid.totalNet)}</p>
          </div>
          <div className="summary-card total">
            <h3>Total</h3>
            <p className="count">{summary.total.count}</p>
            <p className="amount">{formatCurrency(summary.total.totalNet)}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters">
        <div className="filter-group">
          <label>Status:</label>
          <select 
            value={filters.status} 
            onChange={(e) => setFilters({...filters, status: e.target.value, page: 1})}
          >
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        
        <div className="filter-group">
          <label>Year:</label>
          <select 
            value={filters.year} 
            onChange={(e) => setFilters({...filters, year: parseInt(e.target.value), page: 1})}
          >
            {[2024, 2023, 2022, 2021, 2020].map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label>Month:</label>
          <select 
            value={filters.month} 
            onChange={(e) => setFilters({...filters, month: parseInt(e.target.value), page: 1})}
          >
            {months.map((month, index) => (
              <option key={index + 1} value={index + 1}>{month}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label>Talent:</label>
          <select 
            value={filters.talentId} 
            onChange={(e) => setFilters({...filters, talentId: e.target.value, page: 1})}
          >
            <option value="">All Talents</option>
            {talents.map(talent => (
              <option key={talent._id} value={talent._id}>{talent.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="payroll-table-container">
        {loading ? (
          <div className="loading">Loading payrolls...</div>
        ) : (
          <table className="payroll-table">
            <thead>
              <tr>
                <th>Talent</th>
                <th>Period</th>
                <th>Gross Salary</th>
                <th>Net Salary</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payrolls.length === 0 ? (
                <tr>
                  <td colSpan="6" className="no-data">No payrolls found</td>
                </tr>
              ) : (
                payrolls.map(payroll => (
                  <tr key={payroll._id}>
                    <td>
                      <div className="talent-info">
                        <span className="talent-name">{payroll.talentId?.name}</span>
                        <span className="talent-type">{payroll.talentId?.type}</span>
                      </div>
                    </td>
                    <td>{months[payroll.period.month - 1]} {payroll.period.year}</td>
                    <td>{formatCurrency(payroll.totalGross)}</td>
                    <td>{formatCurrency(payroll.totalNet)}</td>
                    <td>{getStatusBadge(payroll.status)}</td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="btn btn-sm btn-info"
                          onClick={() => window.open(`/payroll/${payroll._id}/payslip`, '_blank')}
                        >
                          View Slip
                        </button>
                        
                        {payroll.status === 'draft' && (
                          <>
                            <button 
                              className="btn btn-sm btn-success"
                              onClick={() => handleApprove(payroll._id)}
                            >
                              Approve
                            </button>
                            <button 
                              className="btn btn-sm btn-danger"
                              onClick={() => handleDelete(payroll._id)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                        
                        {payroll.status === 'approved' && (
                          <button 
                            className="btn btn-sm btn-primary"
                            onClick={() => handleMarkAsPaid(payroll._id)}
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Calculate Payroll Modal */}
      {showCalculateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Calculate Payroll</h2>
              <button 
                className="close-btn"
                onClick={() => setShowCalculateModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Talent:</label>
                <select 
                  value={selectedTalent} 
                  onChange={(e) => setSelectedTalent(e.target.value)}
                >
                  <option value="">Select Talent</option>
                  {talents.map(talent => (
                    <option key={talent._id} value={talent._id}>{talent.name}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Year:</label>
                  <select 
                    value={calculationPeriod.year} 
                    onChange={(e) => setCalculationPeriod({
                      ...calculationPeriod, 
                      year: parseInt(e.target.value)
                    })}
                  >
                    {[2024, 2023, 2022, 2021, 2020].map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Month:</label>
                  <select 
                    value={calculationPeriod.month} 
                    onChange={(e) => setCalculationPeriod({
                      ...calculationPeriod, 
                      month: parseInt(e.target.value)
                    })}
                  >
                    {months.map((month, index) => (
                      <option key={index + 1} value={index + 1}>{month}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowCalculateModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleCalculatePayroll}
                disabled={loading}
              >
                {loading ? 'Calculating...' : 'Calculate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Calculate Modal */}
      {showBulkModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Bulk Calculate Payrolls</h2>
              <button 
                className="close-btn"
                onClick={() => setBulkModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>This will calculate payrolls for all active talents for the selected period.</p>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Year:</label>
                  <select 
                    value={calculationPeriod.year} 
                    onChange={(e) => setCalculationPeriod({
                      ...calculationPeriod, 
                      year: parseInt(e.target.value)
                    })}
                  >
                    {[2024, 2023, 2022, 2021, 2020].map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Month:</label>
                  <select 
                    value={calculationPeriod.month} 
                    onChange={(e) => setCalculationPeriod({
                      ...calculationPeriod, 
                      month: parseInt(e.target.value)
                    })}
                  >
                    {months.map((month, index) => (
                      <option key={index + 1} value={index + 1}>{month}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => setBulkModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleBulkCalculate}
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Bulk Calculate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayrollDashboard;