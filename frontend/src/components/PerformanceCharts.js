import React, { useState, useEffect } from 'react';
import analyticsApi from '../services/analyticsApi';
import './PerformanceCharts.css';

const PerformanceCharts = () => {
  const [rankings, setRankings] = useState({ individual: [], group: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [viewType, setViewType] = useState('all'); // 'all', 'individual', 'group'

  useEffect(() => {
    fetchRankings();
  }, [dateRange, viewType]);

  const fetchRankings = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await analyticsApi.getTalentRankings(
        dateRange.startDate,
        dateRange.endDate,
        viewType
      );
      
      setRankings(response.data);
    } catch (err) {
      setError(err.message || 'Failed to fetch rankings');
      console.error('Error fetching rankings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (field, value) => {
    setDateRange(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#4CAF50'; // Green
    if (score >= 60) return '#FF9800'; // Orange
    if (score >= 40) return '#FFC107'; // Yellow
    return '#F44336'; // Red
  };

  const getPerformanceLevel = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Average';
    return 'Needs Improvement';
  };

  const renderRankingCard = (item, index, type) => {
    const isGroup = type === 'group';
    const name = isGroup ? item.groupName : item.talentName;
    const score = item.scores.total;
    
    return (
      <div key={item.rank} className="ranking-card">
        <div className="rank-badge" style={{ backgroundColor: getScoreColor(score) }}>
          #{item.rank}
        </div>
        <div className="talent-info">
          <h4>{name}</h4>
          <p className="talent-type">{isGroup ? `Group (${item.memberCount} members)` : 'Individual'}</p>
          <div className="score-display">
            <span className="total-score">{score.toFixed(1)}</span>
            <span className="performance-level">{getPerformanceLevel(score)}</span>
          </div>
        </div>
        <div className="score-breakdown">
          <div className="score-item">
            <span className="score-label">Revenue</span>
            <div className="score-bar">
              <div 
                className="score-fill" 
                style={{ 
                  width: `${item.scores.revenue}%`,
                  backgroundColor: getScoreColor(item.scores.revenue)
                }}
              ></div>
            </div>
            <span className="score-value">{item.scores.revenue.toFixed(1)}</span>
          </div>
          <div className="score-item">
            <span className="score-label">Attendance</span>
            <div className="score-bar">
              <div 
                className="score-fill" 
                style={{ 
                  width: `${item.scores.attendance}%`,
                  backgroundColor: getScoreColor(item.scores.attendance)
                }}
              ></div>
            </div>
            <span className="score-value">{item.scores.attendance.toFixed(1)}</span>
          </div>
          <div className="score-item">
            <span className="score-label">Consistency</span>
            <div className="score-bar">
              <div 
                className="score-fill" 
                style={{ 
                  width: `${item.scores.consistency}%`,
                  backgroundColor: getScoreColor(item.scores.consistency)
                }}
              ></div>
            </div>
            <span className="score-value">{item.scores.consistency.toFixed(1)}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderTopPerformersChart = (data, title, type) => {
    const topPerformers = data.slice(0, 10); // Show top 10
    
    return (
      <div className="chart-section">
        <h3>{title}</h3>
        {topPerformers.length === 0 ? (
          <div className="no-data">No data available for this period</div>
        ) : (
          <div className="rankings-grid">
            {topPerformers.map((item, index) => renderRankingCard(item, index, type))}
          </div>
        )}
      </div>
    );
  };

  const renderScoreDistribution = (data, title) => {
    if (!data || data.length === 0) return null;

    const scoreRanges = {
      'Excellent (80-100)': data.filter(item => item.scores.total >= 80).length,
      'Good (60-79)': data.filter(item => item.scores.total >= 60 && item.scores.total < 80).length,
      'Average (40-59)': data.filter(item => item.scores.total >= 40 && item.scores.total < 60).length,
      'Needs Improvement (0-39)': data.filter(item => item.scores.total < 40).length
    };

    const total = data.length;

    return (
      <div className="distribution-chart">
        <h4>{title} Score Distribution</h4>
        <div className="distribution-bars">
          {Object.entries(scoreRanges).map(([range, count]) => {
            const percentage = total > 0 ? (count / total) * 100 : 0;
            return (
              <div key={range} className="distribution-item">
                <span className="range-label">{range}</span>
                <div className="distribution-bar">
                  <div 
                    className="distribution-fill"
                    style={{ 
                      width: `${percentage}%`,
                      backgroundColor: getScoreColor(
                        range.includes('Excellent') ? 90 :
                        range.includes('Good') ? 70 :
                        range.includes('Average') ? 50 : 30
                      )
                    }}
                  ></div>
                </div>
                <span className="count-label">{count} ({percentage.toFixed(1)}%)</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="performance-charts">
      <div className="charts-header">
        <h2>Performance Rankings</h2>
        <div className="controls">
          <div className="date-controls">
            <label>
              Start Date:
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => handleDateChange('startDate', e.target.value)}
              />
            </label>
            <label>
              End Date:
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => handleDateChange('endDate', e.target.value)}
              />
            </label>
          </div>
          <div className="view-controls">
            <label>
              View:
              <select 
                value={viewType} 
                onChange={(e) => setViewType(e.target.value)}
              >
                <option value="all">All</option>
                <option value="individual">Individual Only</option>
                <option value="group">Group Only</option>
              </select>
            </label>
          </div>
          <button onClick={fetchRankings} disabled={loading} className="refresh-btn">
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          <p>Error: {error}</p>
          <button onClick={fetchRankings}>Try Again</button>
        </div>
      )}

      {loading ? (
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading performance data...</p>
        </div>
      ) : (
        <div className="charts-content">
          {/* Performance Summary */}
          <div className="summary-section">
            <div className="summary-cards">
              <div className="summary-card">
                <h4>Total Individual Talents</h4>
                <span className="summary-number">{rankings.individual?.length || 0}</span>
              </div>
              <div className="summary-card">
                <h4>Total Groups</h4>
                <span className="summary-number">{rankings.group?.length || 0}</span>
              </div>
              <div className="summary-card">
                <h4>Top Individual Score</h4>
                <span className="summary-number">
                  {rankings.individual?.length > 0 ? rankings.individual[0].scores.total.toFixed(1) : '0.0'}
                </span>
              </div>
              <div className="summary-card">
                <h4>Top Group Score</h4>
                <span className="summary-number">
                  {rankings.group?.length > 0 ? rankings.group[0].scores.total.toFixed(1) : '0.0'}
                </span>
              </div>
            </div>
          </div>

          {/* Individual Rankings */}
          {(viewType === 'all' || viewType === 'individual') && rankings.individual && (
            <>
              {renderTopPerformersChart(rankings.individual, 'Top Individual Performers', 'individual')}
              {renderScoreDistribution(rankings.individual, 'Individual')}
            </>
          )}

          {/* Group Rankings */}
          {(viewType === 'all' || viewType === 'group') && rankings.group && (
            <>
              {renderTopPerformersChart(rankings.group, 'Top Group Performers', 'group')}
              {renderScoreDistribution(rankings.group, 'Group')}
            </>
          )}

          {/* Period Information */}
          <div className="period-info">
            <p>
              <strong>Period:</strong> {new Date(dateRange.startDate).toLocaleDateString()} - {new Date(dateRange.endDate).toLocaleDateString()}
            </p>
            <p>
              <strong>Generated:</strong> {rankings.generatedAt ? new Date(rankings.generatedAt).toLocaleString() : 'N/A'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PerformanceCharts;