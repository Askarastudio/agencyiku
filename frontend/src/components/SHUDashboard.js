import React, { useState, useEffect } from 'react';
import { 
  getSHUs, 
  calculateSHU, 
  approveSHU, 
  distributeSHU, 
  getSHUSummary,
  getSHUProjection 
} from '../services/shuApi';
import './SHUDashboard.css';

const SHUDashboard = () => {
  const [shus, setSHUs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [projection, setProjection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Filters
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    periodType: 'monthly',
    status: ''
  });
  
  // Modal states
  const [showCalculateModal, setShowCalculateModal] = useState(false);
  const [showProjectionModal, setShowProjectionModal] = useState(false);
  const [selectedSHU, setSelectedSHU] = useState(null);
  
  // Calculation form
  const [calculationForm, setCalculationForm] = useState({
    periodType: 'monthly',
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    distributionRate: 0.6
  });

  useEffect(() => {
    fetchSHUs();
    fetchSummary();
    fetchProjection();
  }, [filters]);

  const fetchSHUs = async () => {
    try {
      setLoading(true);
      const params = {
        year: filters.year,
        periodType: filters.periodType,
        status: filters.status || undefined
      };
      
      if (filters.periodType === 'monthly' && filters.month) {
        params.month = filters.month;
      }
      
      const response = await getSHUs(params);
      setSHUs(response.data || []);
    } catch (err) {
      setError(err.error || 'Failed to fetch SHU records');
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await getSHUSummary(filters.year, filters.periodType);
      setSummary(response.data.summary);
    } catch (err) {
      console.error('Failed to fetch SHU summary:', err);
    }
  };

  const fetchProjection = async () => {
    try {
      const month = filters.periodType === 'monthly' ? filters.month : null;
      const response = await getSHUProjection(filters.year, month, filters.periodType);
      setProjection(response.data);
    } catch (err) {
      console.error('Failed to fetch SHU projection:', err);
    }
  };

  const handleCalculateSHU = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await calculateSHU(calculationForm);
      setSuccess('SHU calculated successfully');
      setShowCalculateModal(false);
      fetchSHUs();
      fetchSummary();
      fetchProjection();
    } catch (err) {
      setError(err.error || 'Failed to calculate SHU');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveSHU = async (id) => {
    if (!window.confirm('Are you sure you want to approve this SHU?')) return;
    
    try {
      setLoading(true);
      await approveSHU(id);
      setSuccess('SHU approved successfully');
      fetchSHUs();
    } catch (err) {
      setError(err.error || 'Failed to approve SHU');
    } finally {
      setLoading(false);
    }
  };

  const handleDistributeSHU = async (id) => {
    if (!window.confirm('Are you sure you want to distribute this SHU? This action cannot be undone.')) return;
    
    try {
      setLoading(true);
      await distributeSHU(id);
      setSuccess('SHU distributed successfully');
      fetchSHUs();
    } catch (err) {
      setError(err.error || 'Failed to distribute SHU');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const formatPercentage = (value) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      calculated: 'status-calculated',
      approved: 'status-approved',
      distributed: 'status-distributed'
    };
    
    return (
      <span className={`status-badge ${statusClasses[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getPeriodString = (shu) => {
    if (shu.period.type === 'yearly') {
      return `Tahun ${shu.period.year}`;
    } else {
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      return `${months[shu.period.month - 1]} ${shu.period.year}`;
    }
  };

  return (
    <div className="shu-dashboard">
      <div className="dashboard-header">
        <h1>SHU Management</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCalculateModal(true)}
        >
          Calculate New SHU
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
          <button onClick={() => setError('')} className="alert-close">×</button>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          {success}
          <button onClick={() => setSuccess('')} className="alert-close">×</button>
        </div>
      )}

      {/* Summary Cards */}
      {summary && (
        <div className="summary-cards">
          <div className="summary-card">
            <h3>Total SHU Records</h3>
            <p className="summary-value">{summary.total.count}</p>
            <p className="summary-label">All Periods</p>
          </div>
          <div className="summary-card">
            <h3>Total Revenue</h3>
            <p className="summary-value">{formatCurrency(summary.total.totalRevenue)}</p>
            <p className="summary-label">Year {filters.year}</p>
          </div>
          <div className="summary-card">
            <h3>Total Distribution</h3>
            <p className="summary-value">{formatCurrency(summary.total.totalDistribution)}</p>
            <p className="summary-label">Distributed Amount</p>
          </div>
          <div className="summary-card">
            <h3>Net Profit</h3>
            <p className="summary-value">{formatCurrency(summary.total.totalNetProfit)}</p>
            <p className="summary-label">After Expenses</p>
          </div>
        </div>
      )}

      {/* Projection Card */}
      {projection && (
        <div className="projection-card">
          <h3>Current Period Projection</h3>
          <div className="projection-content">
            <div className="projection-item">
              <span>Period Progress:</span>
              <span>{projection.periodProgress}%</span>
            </div>
            <div className="projection-item">
              <span>Current Revenue:</span>
              <span>{formatCurrency(projection.current.revenue)}</span>
            </div>
            <div className="projection-item">
              <span>Projected Revenue:</span>
              <span>{formatCurrency(projection.projected.revenue)}</span>
            </div>
            <div className="projection-item">
              <span>Projected Distribution:</span>
              <span>{formatCurrency(projection.projected.distribution)}</span>
            </div>
          </div>
          <button 
            className="btn btn-secondary"
            onClick={() => setShowProjectionModal(true)}
          >
            View Detailed Projection
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="filters">
        <div className="filter-group">
          <label>Period Type:</label>
          <select 
            value={filters.periodType}
            onChange={(e) => setFilters({...filters, periodType: e.target.value})}
          >
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        
        <div className="filter-group">
          <label>Year:</label>
          <select 
            value={filters.year}
            onChange={(e) => setFilters({...filters, year: parseInt(e.target.value)})}
          >
            {Array.from({length: 5}, (_, i) => new Date().getFullYear() - i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        
        {filters.periodType === 'monthly' && (
          <div className="filter-group">
            <label>Month:</label>
            <select 
              value={filters.month}
              onChange={(e) => setFilters({...filters, month: parseInt(e.target.value)})}
            >
              {Array.from({length: 12}, (_, i) => i + 1).map(month => (
                <option key={month} value={month}>
                  {new Date(2024, month - 1).toLocaleString('id-ID', { month: 'long' })}
                </option>
              ))}
            </select>
          </div>
        )}
        
        <div className="filter-group">
          <label>Status:</label>
          <select 
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
          >
            <option value="">All Status</option>
            <option value="calculated">Calculated</option>
            <option value="approved">Approved</option>
            <option value="distributed">Distributed</option>
          </select>
        </div>
      </div>

      {/* SHU List */}
      <div className="shu-list">
        <h2>SHU Records</h2>
        {loading ? (
          <div className="loading">Loading SHU records...</div>
        ) : shus.length === 0 ? (
          <div className="no-data">No SHU records found for the selected period.</div>
        ) : (
          <div className="shu-table">
            <table>
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Revenue</th>
                  <th>Expense</th>
                  <th>Net Profit</th>
                  <th>Distribution</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shus.map(shu => (
                  <tr key={shu._id}>
                    <td>{getPeriodString(shu)}</td>
                    <td>{formatCurrency(shu.totalRevenue)}</td>
                    <td>{formatCurrency(shu.totalExpense)}</td>
                    <td>{formatCurrency(shu.netProfit)}</td>
                    <td>{formatCurrency(shu.totalDistribution)}</td>
                    <td>{getStatusBadge(shu.status)}</td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="btn btn-sm btn-secondary"
                          onClick={() => setSelectedSHU(shu)}
                        >
                          View
                        </button>
                        {shu.status === 'calculated' && (
                          <button 
                            className="btn btn-sm btn-success"
                            onClick={() => handleApproveSHU(shu._id)}
                          >
                            Approve
                          </button>
                        )}
                        {shu.status === 'approved' && (
                          <button 
                            className="btn btn-sm btn-primary"
                            onClick={() => handleDistributeSHU(shu._id)}
                          >
                            Distribute
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Calculate SHU Modal */}
      {showCalculateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Calculate New SHU</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCalculateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCalculateSHU}>
              <div className="form-group">
                <label>Period Type:</label>
                <select 
                  value={calculationForm.periodType}
                  onChange={(e) => setCalculationForm({
                    ...calculationForm, 
                    periodType: e.target.value
                  })}
                  required
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              
              <div className="form-group">
                <label>Year:</label>
                <input 
                  type="number"
                  min="2020"
                  max="2100"
                  value={calculationForm.year}
                  onChange={(e) => setCalculationForm({
                    ...calculationForm, 
                    year: parseInt(e.target.value)
                  })}
                  required
                />
              </div>
              
              {calculationForm.periodType === 'monthly' && (
                <div className="form-group">
                  <label>Month:</label>
                  <select 
                    value={calculationForm.month}
                    onChange={(e) => setCalculationForm({
                      ...calculationForm, 
                      month: parseInt(e.target.value)
                    })}
                    required
                  >
                    {Array.from({length: 12}, (_, i) => i + 1).map(month => (
                      <option key={month} value={month}>
                        {new Date(2024, month - 1).toLocaleString('id-ID', { month: 'long' })}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              
              <div className="form-group">
                <label>Distribution Rate:</label>
                <input 
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  value={calculationForm.distributionRate}
                  onChange={(e) => setCalculationForm({
                    ...calculationForm, 
                    distributionRate: parseFloat(e.target.value)
                  })}
                  required
                />
                <small>Percentage of net profit to distribute (0.6 = 60%)</small>
              </div>
              
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCalculateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Calculating...' : 'Calculate SHU'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHU Detail Modal */}
      {selectedSHU && (
        <div className="modal-overlay">
          <div className="modal modal-large">
            <div className="modal-header">
              <h3>SHU Details - {getPeriodString(selectedSHU)}</h3>
              <button 
                className="modal-close"
                onClick={() => setSelectedSHU(null)}
              >
                ×
              </button>
            </div>
            <div className="shu-details">
              <div className="detail-section">
                <h4>Financial Summary</h4>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span>Total Revenue:</span>
                    <span>{formatCurrency(selectedSHU.totalRevenue)}</span>
                  </div>
                  <div className="detail-item">
                    <span>Total Expense:</span>
                    <span>{formatCurrency(selectedSHU.totalExpense)}</span>
                  </div>
                  <div className="detail-item">
                    <span>Net Profit:</span>
                    <span>{formatCurrency(selectedSHU.netProfit)}</span>
                  </div>
                  <div className="detail-item">
                    <span>Distribution Rate:</span>
                    <span>{formatPercentage(selectedSHU.distributionRate)}</span>
                  </div>
                  <div className="detail-item">
                    <span>Total Distribution:</span>
                    <span>{formatCurrency(selectedSHU.totalDistribution)}</span>
                  </div>
                </div>
              </div>
              
              <div className="detail-section">
                <h4>Talent Distributions</h4>
                <div className="distributions-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Talent</th>
                        <th>Performance Score</th>
                        <th>Percentage</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedSHU.distributions.map((dist, index) => (
                        <tr key={index}>
                          <td>{dist.talentId?.name || 'Unknown'}</td>
                          <td>{dist.performanceScore.toFixed(2)}</td>
                          <td>{formatPercentage(dist.percentage)}</td>
                          <td>{formatCurrency(dist.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Projection Modal */}
      {showProjectionModal && projection && (
        <div className="modal-overlay">
          <div className="modal modal-large">
            <div className="modal-header">
              <h3>SHU Projection Details</h3>
              <button 
                className="modal-close"
                onClick={() => setShowProjectionModal(false)}
              >
                ×
              </button>
            </div>
            <div className="projection-details">
              <div className="detail-section">
                <h4>Period Progress</h4>
                <div className="progress-bar">
                  <div 
                    className="progress-fill"
                    style={{ width: `${projection.periodProgress}%` }}
                  ></div>
                </div>
                <p>{projection.periodProgress}% of period completed</p>
              </div>
              
              <div className="detail-section">
                <h4>Financial Projection</h4>
                <div className="projection-comparison">
                  <div className="comparison-column">
                    <h5>Current (Actual)</h5>
                    <div className="detail-item">
                      <span>Revenue:</span>
                      <span>{formatCurrency(projection.current.revenue)}</span>
                    </div>
                    <div className="detail-item">
                      <span>Expense:</span>
                      <span>{formatCurrency(projection.current.expense)}</span>
                    </div>
                    <div className="detail-item">
                      <span>Net Profit:</span>
                      <span>{formatCurrency(projection.current.netProfit)}</span>
                    </div>
                    <div className="detail-item">
                      <span>Distribution:</span>
                      <span>{formatCurrency(projection.current.distribution)}</span>
                    </div>
                  </div>
                  
                  <div className="comparison-column">
                    <h5>Projected (Full Period)</h5>
                    <div className="detail-item">
                      <span>Revenue:</span>
                      <span>{formatCurrency(projection.projected.revenue)}</span>
                    </div>
                    <div className="detail-item">
                      <span>Expense:</span>
                      <span>{formatCurrency(projection.projected.expense)}</span>
                    </div>
                    <div className="detail-item">
                      <span>Net Profit:</span>
                      <span>{formatCurrency(projection.projected.netProfit)}</span>
                    </div>
                    <div className="detail-item">
                      <span>Distribution:</span>
                      <span>{formatCurrency(projection.projected.distribution)}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="detail-section">
                <h4>Projected Talent Distributions</h4>
                <div className="distributions-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Talent</th>
                        <th>Performance Score</th>
                        <th>Current Amount</th>
                        <th>Projected Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projection.distributions.map((dist, index) => (
                        <tr key={index}>
                          <td>{dist.talentId?.name || 'Unknown'}</td>
                          <td>{dist.performanceScore.toFixed(2)}</td>
                          <td>{formatCurrency(dist.currentAmount)}</td>
                          <td>{formatCurrency(dist.projectedAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SHUDashboard;