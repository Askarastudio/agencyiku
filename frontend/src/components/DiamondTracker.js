import React, { useState, useEffect } from 'react';
import { recordDiamondGift, getDiamondGiftStats } from '../services/revenueApi';
import { getTalents } from '../services/talentApi';
import './DiamondTracker.css';

const DiamondTracker = () => {
  const [formData, setFormData] = useState({
    talentId: '',
    diamondCount: '',
    conversionRate: '100', // Default conversion rate (1 diamond = 100 rupiah)
    streamSessionId: '',
    streamDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const [talents, setTalents] = useState([]);
  const [diamondStats, setDiamondStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [statsLoading, setStatsLoading] = useState(false);
  const [filters, setFilters] = useState({
    talentId: '',
    startDate: '',
    endDate: '',
    limit: 20
  });

  useEffect(() => {
    fetchTalents();
    fetchDiamondStats();
  }, []);

  const fetchTalents = async () => {
    try {
      const response = await getTalents({ status: 'active' });
      setTalents(response.data.talents || []);
    } catch (error) {
      console.error('Error fetching talents:', error);
    }
  };

  const fetchDiamondStats = async () => {
    setStatsLoading(true);
    try {
      const response = await getDiamondGiftStats(filters);
      setDiamondStats(response.data.stats || []);
    } catch (error) {
      console.error('Error fetching diamond stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate form data
      if (!formData.talentId || !formData.diamondCount || !formData.conversionRate) {
        throw new Error('Please fill in all required fields');
      }

      if (parseFloat(formData.diamondCount) <= 0) {
        throw new Error('Diamond count must be greater than 0');
      }

      if (parseFloat(formData.conversionRate) <= 0) {
        throw new Error('Conversion rate must be greater than 0');
      }

      const diamondGiftData = {
        ...formData,
        diamondCount: parseFloat(formData.diamondCount),
        conversionRate: parseFloat(formData.conversionRate)
      };

      await recordDiamondGift(diamondGiftData);
      
      setSuccess('Diamond gift recorded successfully!');
      
      // Reset form
      setFormData({
        talentId: '',
        diamondCount: '',
        conversionRate: '100',
        streamSessionId: '',
        streamDate: new Date().toISOString().split('T')[0],
        notes: ''
      });

      // Refresh stats
      fetchDiamondStats();

    } catch (error) {
      setError(error.message || 'Failed to record diamond gift');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilters = () => {
    fetchDiamondStats();
  };

  const handleClearFilters = () => {
    setFilters({
      talentId: '',
      startDate: '',
      endDate: '',
      limit: 20
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID');
  };

  const calculateTotalValue = () => {
    if (formData.diamondCount && formData.conversionRate) {
      return parseFloat(formData.diamondCount) * parseFloat(formData.conversionRate);
    }
    return 0;
  };

  return (
    <div className="diamond-tracker">
      <div className="diamond-tracker-header">
        <h2>Diamond Gift Tracker</h2>
        <p>Record and track diamond gifts from live streaming sessions</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="diamond-tracker-content">
        {/* Recording Form */}
        <div className="diamond-form-section">
          <h3>Record Diamond Gift</h3>
          <form onSubmit={handleSubmit} className="diamond-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="talentId">Talent *</label>
                <select
                  id="talentId"
                  name="talentId"
                  value={formData.talentId}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Talent</option>
                  {talents.map(talent => (
                    <option key={talent._id} value={talent._id}>
                      {talent.name} ({talent.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="diamondCount">Diamond Count *</label>
                <input
                  type="number"
                  id="diamondCount"
                  name="diamondCount"
                  value={formData.diamondCount}
                  onChange={handleInputChange}
                  min="1"
                  step="1"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="conversionRate">Conversion Rate (IDR per diamond) *</label>
                <input
                  type="number"
                  id="conversionRate"
                  name="conversionRate"
                  value={formData.conversionRate}
                  onChange={handleInputChange}
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="streamDate">Stream Date</label>
                <input
                  type="date"
                  id="streamDate"
                  name="streamDate"
                  value={formData.streamDate}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="streamSessionId">Stream Session ID</label>
                <input
                  type="text"
                  id="streamSessionId"
                  name="streamSessionId"
                  value={formData.streamSessionId}
                  onChange={handleInputChange}
                  placeholder="Optional session identifier"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                rows="3"
                placeholder="Additional notes about the diamond gift"
              />
            </div>

            {formData.diamondCount && formData.conversionRate && (
              <div className="calculation-preview">
                <strong>Total Value: {formatCurrency(calculateTotalValue())}</strong>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Recording...' : 'Record Diamond Gift'}
            </button>
          </form>
        </div>

        {/* Statistics Section */}
        <div className="diamond-stats-section">
          <h3>Diamond Gift Statistics</h3>
          
          {/* Filters */}
          <div className="stats-filters">
            <div className="filter-row">
              <div className="filter-group">
                <label htmlFor="filterTalent">Filter by Talent</label>
                <select
                  id="filterTalent"
                  name="talentId"
                  value={filters.talentId}
                  onChange={handleFilterChange}
                >
                  <option value="">All Talents</option>
                  {talents.map(talent => (
                    <option key={talent._id} value={talent._id}>
                      {talent.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filterStartDate">Start Date</label>
                <input
                  type="date"
                  id="filterStartDate"
                  name="startDate"
                  value={filters.startDate}
                  onChange={handleFilterChange}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filterEndDate">End Date</label>
                <input
                  type="date"
                  id="filterEndDate"
                  name="endDate"
                  value={filters.endDate}
                  onChange={handleFilterChange}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filterLimit">Limit</label>
                <select
                  id="filterLimit"
                  name="limit"
                  value={filters.limit}
                  onChange={handleFilterChange}
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>
            </div>

            <div className="filter-actions">
              <button onClick={handleApplyFilters} className="btn btn-secondary">
                Apply Filters
              </button>
              <button onClick={handleClearFilters} className="btn btn-outline">
                Clear Filters
              </button>
            </div>
          </div>

          {/* Stats Table */}
          <div className="stats-table-container">
            {statsLoading ? (
              <div className="loading">Loading statistics...</div>
            ) : (
              <table className="stats-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Talent</th>
                    <th>Total Diamonds</th>
                    <th>Total Value</th>
                    <th>Total Commission</th>
                    <th>Sessions</th>
                    <th>Avg per Session</th>
                  </tr>
                </thead>
                <tbody>
                  {diamondStats.length > 0 ? (
                    diamondStats.map((stat, index) => (
                      <tr key={index}>
                        <td>{formatDate(stat._id.date)}</td>
                        <td>{stat.talent.name}</td>
                        <td>{stat.totalDiamonds.toLocaleString()}</td>
                        <td>{formatCurrency(stat.totalValue)}</td>
                        <td>{formatCurrency(stat.totalCommission)}</td>
                        <td>{stat.sessionCount}</td>
                        <td>{stat.avgDiamondsPerSession.toFixed(1)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="no-data">
                        No diamond gift data found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiamondTracker;