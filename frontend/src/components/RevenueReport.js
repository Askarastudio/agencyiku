import React, { useState, useEffect } from 'react';
import { 
  getRevenueReport, 
  getRevenueTrends,
  getTalentRevenueSummary 
} from '../services/revenueApi';
import { getTalents } from '../services/talentApi';
import './RevenueReport.css';

const RevenueReport = () => {
  const [reportData, setReportData] = useState(null);
  const [trendsData, setTrendsData] = useState([]);
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeView, setActiveView] = useState('overview');

  const [filters, setFilters] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    talentType: '',
    groupBy: 'talent',
    period: 'daily'
  });

  const [selectedTalent, setSelectedTalent] = useState('');
  const [talentSummary, setTalentSummary] = useState(null);

  useEffect(() => {
    fetchTalents();
    if (activeView === 'overview') {
      fetchRevenueReport();
      fetchRevenueTrends();
    } else if (activeView === 'talent' && selectedTalent) {
      fetchTalentSummary();
    }
  }, [activeView, selectedTalent]);

  const fetchTalents = async () => {
    try {
      const response = await getTalents({ status: 'active' });
      setTalents(response.data.talents || []);
    } catch (error) {
      console.error('Error fetching talents:', error);
    }
  };

  const fetchRevenueReport = async () => {
    setLoading(true);
    try {
      const response = await getRevenueReport(filters);
      setReportData(response.data);
    } catch (error) {
      setError(error.message || 'Failed to fetch revenue report');
    } finally {
      setLoading(false);
    }
  };

  const fetchRevenueTrends = async () => {
    try {
      const response = await getRevenueTrends({
        period: filters.period,
        startDate: filters.startDate,
        endDate: filters.endDate
      });
      setTrendsData(response.data.trends || []);
    } catch (error) {
      console.error('Error fetching revenue trends:', error);
    }
  };

  const fetchTalentSummary = async () => {
    if (!selectedTalent) return;
    
    setLoading(true);
    try {
      const response = await getTalentRevenueSummary(selectedTalent, {
        startDate: filters.startDate,
        endDate: filters.endDate
      });
      setTalentSummary(response.data);
    } catch (error) {
      setError(error.message || 'Failed to fetch talent summary');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleApplyFilters = () => {
    if (activeView === 'overview') {
      fetchRevenueReport();
      fetchRevenueTrends();
    } else if (activeView === 'talent' && selectedTalent) {
      fetchTalentSummary();
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID');
  };

  const formatNumber = (number) => {
    return new Intl.NumberFormat('id-ID').format(number || 0);
  };

  const calculateGrowthRate = (current, previous) => {
    if (!previous || previous === 0) return 0;
    return ((current - previous) / previous * 100).toFixed(1);
  };

  return (
    <div className="revenue-report">
      <div className="revenue-report-header">
        <h2>Revenue Report Dashboard</h2>
        <p>Comprehensive revenue analytics and performance tracking</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* View Navigation */}
      <div className="view-navigation">
        <button 
          className={`view-button ${activeView === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveView('overview')}
        >
          Overview
        </button>
        <button 
          className={`view-button ${activeView === 'talent' ? 'active' : ''}`}
          onClick={() => setActiveView('talent')}
        >
          Talent Analysis
        </button>
        <button 
          className={`view-button ${activeView === 'trends' ? 'active' : ''}`}
          onClick={() => setActiveView('trends')}
        >
          Trends
        </button>
      </div>

      {/* Filters */}
      <div className="report-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label htmlFor="startDate">Start Date</label>
            <input
              type="date"
              id="startDate"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="endDate">End Date</label>
            <input
              type="date"
              id="endDate"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
            />
          </div>

          {activeView === 'overview' && (
            <>
              <div className="filter-group">
                <label htmlFor="talentType">Talent Type</label>
                <select
                  id="talentType"
                  name="talentType"
                  value={filters.talentType}
                  onChange={handleFilterChange}
                >
                  <option value="">All Types</option>
                  <option value="individual">Individual</option>
                  <option value="group">Group</option>
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="groupBy">Group By</label>
                <select
                  id="groupBy"
                  name="groupBy"
                  value={filters.groupBy}
                  onChange={handleFilterChange}
                >
                  <option value="talent">Talent</option>
                  <option value="type">Type</option>
                </select>
              </div>
            </>
          )}

          {activeView === 'talent' && (
            <div className="filter-group">
              <label htmlFor="selectedTalent">Select Talent</label>
              <select
                id="selectedTalent"
                value={selectedTalent}
                onChange={(e) => setSelectedTalent(e.target.value)}
              >
                <option value="">Choose Talent</option>
                {talents.map(talent => (
                  <option key={talent._id} value={talent._id}>
                    {talent.name} ({talent.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeView === 'trends' && (
            <div className="filter-group">
              <label htmlFor="period">Period</label>
              <select
                id="period"
                name="period"
                value={filters.period}
                onChange={handleFilterChange}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          )}
        </div>

        <button onClick={handleApplyFilters} className="btn btn-primary">
          Apply Filters
        </button>
      </div>

      {loading && <div className="loading">Loading report data...</div>}

      {/* Overview View */}
      {activeView === 'overview' && reportData && (
        <div className="overview-content">
          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card">
              <div className="card-header">
                <h3>Total Revenue</h3>
                <span className="card-icon">💰</span>
              </div>
              <div className="card-value">
                {formatCurrency(reportData.summary.totalRevenue)}
              </div>
              <div className="card-subtitle">
                {formatNumber(reportData.summary.totalTransactions)} transactions
              </div>
            </div>

            <div className="summary-card">
              <div className="card-header">
                <h3>Active Talents</h3>
                <span className="card-icon">👥</span>
              </div>
              <div className="card-value">
                {formatNumber(reportData.summary.totalTalents)}
              </div>
              <div className="card-subtitle">
                Generating revenue
              </div>
            </div>

            <div className="summary-card">
              <div className="card-header">
                <h3>Diamond Gifts</h3>
                <span className="card-icon">💎</span>
              </div>
              <div className="card-value">
                {formatNumber(reportData.summary.totalDiamonds)}
              </div>
              <div className="card-subtitle">
                Total diamonds received
              </div>
            </div>

            <div className="summary-card">
              <div className="card-header">
                <h3>Affiliate Sales</h3>
                <span className="card-icon">🛍️</span>
              </div>
              <div className="card-value">
                {formatNumber(reportData.summary.totalAffiliateSales)}
              </div>
              <div className="card-subtitle">
                Products sold
              </div>
            </div>
          </div>

          {/* Revenue Report Table */}
          <div className="report-table-section">
            <h3>Revenue Breakdown</h3>
            <div className="table-container">
              <table className="report-table">
                <thead>
                  <tr>
                    {filters.groupBy === 'talent' ? (
                      <>
                        <th>Talent</th>
                        <th>Type</th>
                        <th>Diamond Revenue</th>
                        <th>Affiliate Revenue</th>
                        <th>Total Revenue</th>
                        <th>Transactions</th>
                      </>
                    ) : (
                      <>
                        <th>Revenue Type</th>
                        <th>Total Revenue</th>
                        <th>Transactions</th>
                        <th>Unique Talents</th>
                        <th>Volume</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {reportData.report.length > 0 ? (
                    reportData.report.map((item, index) => (
                      <tr key={index}>
                        {filters.groupBy === 'talent' ? (
                          <>
                            <td>{item._id.talentName}</td>
                            <td>
                              <span className={`type-badge type-${item._id.talentType}`}>
                                {item._id.talentType}
                              </span>
                            </td>
                            <td>{formatCurrency(item.diamondRevenue || 0)}</td>
                            <td>{formatCurrency(item.affiliateRevenue || 0)}</td>
                            <td className="total-revenue">
                              {formatCurrency(item.totalRevenue)}
                            </td>
                            <td>{formatNumber(item.transactionCount)}</td>
                          </>
                        ) : (
                          <>
                            <td>
                              <span className={`type-badge type-${item._id}`}>
                                {item._id === 'diamond_gift' ? 'Diamond Gifts' : 'Affiliate Sales'}
                              </span>
                            </td>
                            <td className="total-revenue">
                              {formatCurrency(item.totalRevenue)}
                            </td>
                            <td>{formatNumber(item.transactionCount)}</td>
                            <td>{formatNumber(item.uniqueTalents?.length || 0)}</td>
                            <td>
                              {item._id === 'diamond_gift' 
                                ? `${formatNumber(item.totalDiamonds)} diamonds`
                                : `${formatNumber(item.totalAffiliateSales)} products`
                              }
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={filters.groupBy === 'talent' ? 6 : 5} className="no-data">
                        No revenue data found for the selected period
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Talent Analysis View */}
      {activeView === 'talent' && (
        <div className="talent-analysis-content">
          {!selectedTalent ? (
            <div className="select-talent-prompt">
              <h3>Select a talent to view detailed analysis</h3>
              <p>Choose a talent from the dropdown above to see their revenue performance</p>
            </div>
          ) : talentSummary ? (
            <div className="talent-summary">
              <div className="talent-info">
                <h3>{talentSummary.talent.name}</h3>
                <span className={`type-badge type-${talentSummary.talent.type}`}>
                  {talentSummary.talent.type}
                </span>
              </div>

              <div className="talent-metrics">
                <div className="metric-card">
                  <h4>Total Revenue</h4>
                  <div className="metric-value">
                    {formatCurrency(talentSummary.summary.totalRevenue)}
                  </div>
                </div>

                <div className="metric-card">
                  <h4>Diamond Revenue</h4>
                  <div className="metric-value">
                    {formatCurrency(talentSummary.summary.diamondGifts.totalCommission)}
                  </div>
                  <div className="metric-subtitle">
                    {formatNumber(talentSummary.summary.diamondGifts.totalDiamonds)} diamonds
                  </div>
                </div>

                <div className="metric-card">
                  <h4>Affiliate Revenue</h4>
                  <div className="metric-value">
                    {formatCurrency(talentSummary.summary.affiliateSales.totalCommission)}
                  </div>
                  <div className="metric-subtitle">
                    {formatNumber(talentSummary.summary.affiliateSales.totalCount)} sales
                  </div>
                </div>

                <div className="metric-card">
                  <h4>Total Transactions</h4>
                  <div className="metric-value">
                    {formatNumber(talentSummary.summary.totalTransactions)}
                  </div>
                </div>
              </div>

              <div className="performance-breakdown">
                <div className="breakdown-section">
                  <h4>Diamond Gifts Performance</h4>
                  <div className="breakdown-stats">
                    <div className="stat-item">
                      <span className="stat-label">Total Value:</span>
                      <span className="stat-value">
                        {formatCurrency(talentSummary.summary.diamondGifts.totalDiamondValue)}
                      </span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Sessions:</span>
                      <span className="stat-value">
                        {formatNumber(talentSummary.summary.diamondGifts.totalCount)}
                      </span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Avg per Session:</span>
                      <span className="stat-value">
                        {talentSummary.summary.diamondGifts.totalCount > 0 
                          ? formatNumber(Math.round(talentSummary.summary.diamondGifts.totalDiamonds / talentSummary.summary.diamondGifts.totalCount))
                          : 0
                        } diamonds
                      </span>
                    </div>
                  </div>
                </div>

                <div className="breakdown-section">
                  <h4>Affiliate Sales Performance</h4>
                  <div className="breakdown-stats">
                    <div className="stat-item">
                      <span className="stat-label">Total Sales Value:</span>
                      <span className="stat-value">
                        {formatCurrency(talentSummary.summary.affiliateSales.totalSaleValue)}
                      </span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Products Sold:</span>
                      <span className="stat-value">
                        {formatNumber(talentSummary.summary.affiliateSales.totalSaleQuantity)}
                      </span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Avg Sale Value:</span>
                      <span className="stat-value">
                        {talentSummary.summary.affiliateSales.totalCount > 0
                          ? formatCurrency(talentSummary.summary.affiliateSales.totalSaleValue / talentSummary.summary.affiliateSales.totalCount)
                          : formatCurrency(0)
                        }
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Trends View */}
      {activeView === 'trends' && (
        <div className="trends-content">
          <h3>Revenue Trends - {filters.period.charAt(0).toUpperCase() + filters.period.slice(1)}</h3>
          
          {trendsData.length > 0 ? (
            <div className="trends-table-container">
              <table className="trends-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Diamond Revenue</th>
                    <th>Affiliate Revenue</th>
                    <th>Total Revenue</th>
                    <th>Total Transactions</th>
                  </tr>
                </thead>
                <tbody>
                  {trendsData.map((trend, index) => (
                    <tr key={index}>
                      <td>{trend.period}</td>
                      <td>{formatCurrency(trend.diamond_gift.totalRevenue)}</td>
                      <td>{formatCurrency(trend.affiliate_sale.totalRevenue)}</td>
                      <td className="total-revenue">
                        {formatCurrency(trend.totalRevenue)}
                      </td>
                      <td>{formatNumber(trend.totalCount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="no-trends-data">
              <p>No trends data available for the selected period</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RevenueReport;