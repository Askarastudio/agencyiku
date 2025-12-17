import React, { useState, useEffect } from 'react';
import analyticsApi from '../services/analyticsApi';
import talentApi from '../services/talentApi';
import PerformanceCharts from './PerformanceCharts';
import './AnalyticsDashboard.css';

const AnalyticsDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [realtimeData, setRealtimeData] = useState(null);
  const [insights, setInsights] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Filters
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [selectedTalents, setSelectedTalents] = useState([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (activeTab === 'insights') {
      fetchInsights();
    }
  }, [activeTab, dateRange]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [realtimeResponse, talentsResponse] = await Promise.all([
        analyticsApi.getRealtimePerformance(),
        talentApi.getAllTalents()
      ]);
      
      setRealtimeData(realtimeResponse.data);
      setTalents(talentsResponse.data.talents || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch initial data');
      console.error('Error fetching initial data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const response = await analyticsApi.getPerformanceInsights(
        dateRange.startDate,
        dateRange.endDate
      );
      setInsights(response.data);
    } catch (err) {
      setError(err.message || 'Failed to fetch insights');
      console.error('Error fetching insights:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleComparePerformance = async () => {
    if (selectedTalents.length < 2) {
      setError('Please select at least 2 talents for comparison');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const response = await analyticsApi.compareTalentPerformance(
        selectedTalents,
        dateRange.startDate,
        dateRange.endDate
      );
      
      setComparison(response.data);
      setActiveTab('comparison');
    } catch (err) {
      setError(err.message || 'Failed to compare performance');
      console.error('Error comparing performance:', err);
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

  const handleTalentSelection = (talentId) => {
    setSelectedTalents(prev => {
      if (prev.includes(talentId)) {
        return prev.filter(id => id !== talentId);
      } else {
        return [...prev, talentId];
      }
    });
  };

  const renderOverviewTab = () => (
    <div className="overview-tab">
      <div className="realtime-section">
        <h3>Real-time Performance Overview</h3>
        {realtimeData ? (
          <div className="realtime-content">
            <div className="realtime-summary">
              <div className="summary-grid">
                <div className="summary-item">
                  <span className="summary-label">Total Individuals</span>
                  <span className="summary-value">{realtimeData.summary.totalIndividuals}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Total Groups</span>
                  <span className="summary-value">{realtimeData.summary.totalGroups}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Highest Individual Score</span>
                  <span className="summary-value">{realtimeData.summary.highestIndividualScore.toFixed(1)}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Highest Group Score</span>
                  <span className="summary-value">{realtimeData.summary.highestGroupScore.toFixed(1)}</span>
                </div>
              </div>
            </div>
            
            <div className="top-performers">
              <div className="performers-section">
                <h4>Top Individual Performers</h4>
                <div className="performers-list">
                  {realtimeData.topPerformers.individual.map((performer, index) => (
                    <div key={performer.talentId} className="performer-item">
                      <span className="performer-rank">#{index + 1}</span>
                      <span className="performer-name">{performer.talentName}</span>
                      <span className="performer-score">{performer.scores.total.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="performers-section">
                <h4>Top Group Performers</h4>
                <div className="performers-list">
                  {realtimeData.topPerformers.group.map((performer, index) => (
                    <div key={performer.groupId} className="performer-item">
                      <span className="performer-rank">#{index + 1}</span>
                      <span className="performer-name">{performer.groupName}</span>
                      <span className="performer-score">{performer.scores.total.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="period-info">
              <p><strong>Period:</strong> {realtimeData.period.description}</p>
              <p><strong>Last Updated:</strong> {new Date(realtimeData.lastUpdated).toLocaleString()}</p>
            </div>
          </div>
        ) : (
          <div className="no-data">No real-time data available</div>
        )}
      </div>
    </div>
  );

  const renderInsightsTab = () => (
    <div className="insights-tab">
      <div className="insights-controls">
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
        <button onClick={fetchInsights} disabled={loading}>
          {loading ? 'Loading...' : 'Generate Insights'}
        </button>
      </div>

      {insights && (
        <div className="insights-content">
          <div className="insights-summary">
            <h3>Performance Insights</h3>
            <div className="insights-grid">
              <div className="insight-card">
                <h4>Total Talents Analyzed</h4>
                <span className="insight-number">{insights.totalTalents}</span>
              </div>
              <div className="insight-card excellent">
                <h4>Excellent Performers</h4>
                <span className="insight-number">{insights.performanceDistribution.excellent}</span>
                <span className="insight-subtitle">Score ≥ 80</span>
              </div>
              <div className="insight-card good">
                <h4>Good Performers</h4>
                <span className="insight-number">{insights.performanceDistribution.good}</span>
                <span className="insight-subtitle">Score 60-79</span>
              </div>
              <div className="insight-card needs-improvement">
                <h4>Need Improvement</h4>
                <span className="insight-number">{insights.performanceDistribution.needsImprovement}</span>
                <span className="insight-subtitle">Score Kurang Dari 40</span>
              </div>
            </div>
          </div>

          <div className="top-categories">
            <h3>Top Performers by Category</h3>
            <div className="categories-grid">
              <div className="category-section">
                <h4>Revenue Leaders</h4>
                <div className="category-list">
                  {insights.topCategories.revenue.map((talent, index) => (
                    <div key={talent.talentId} className="category-item">
                      <span className="category-rank">#{index + 1}</span>
                      <span className="category-name">{talent.talentName}</span>
                      <span className="category-score">{talent.scores.revenue.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="category-section">
                <h4>Attendance Leaders</h4>
                <div className="category-list">
                  {insights.topCategories.attendance.map((talent, index) => (
                    <div key={talent.talentId} className="category-item">
                      <span className="category-rank">#{index + 1}</span>
                      <span className="category-name">{talent.talentName}</span>
                      <span className="category-score">{talent.scores.attendance.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="category-section">
                <h4>Consistency Leaders</h4>
                <div className="category-list">
                  {insights.topCategories.consistency.map((talent, index) => (
                    <div key={talent.talentId} className="category-item">
                      <span className="category-rank">#{index + 1}</span>
                      <span className="category-name">{talent.talentName}</span>
                      <span className="category-score">{talent.scores.consistency.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {insights.recommendations && insights.recommendations.length > 0 && (
            <div className="recommendations">
              <h3>Recommendations</h3>
              <div className="recommendations-list">
                {insights.recommendations.map((rec, index) => (
                  <div key={index} className={`recommendation-item ${rec.type}`}>
                    <div className="recommendation-type">{rec.type.toUpperCase()}</div>
                    <div className="recommendation-message">{rec.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderComparisonTab = () => (
    <div className="comparison-tab">
      <div className="comparison-controls">
        <div className="talent-selection">
          <h4>Select Talents to Compare</h4>
          <div className="talents-grid">
            {talents.map(talent => (
              <label key={talent._id} className="talent-checkbox">
                <input
                  type="checkbox"
                  checked={selectedTalents.includes(talent._id)}
                  onChange={() => handleTalentSelection(talent._id)}
                />
                <span>{talent.name} ({talent.type})</span>
              </label>
            ))}
          </div>
        </div>
        
        <div className="comparison-actions">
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
          <button 
            onClick={handleComparePerformance} 
            disabled={loading || selectedTalents.length < 2}
          >
            {loading ? 'Comparing...' : 'Compare Performance'}
          </button>
        </div>
      </div>

      {comparison && (
        <div className="comparison-results">
          <h3>Performance Comparison Results</h3>
          
          <div className="comparison-summary">
            <div className="comparison-stats">
              <div className="stat-item">
                <span className="stat-label">Highest Score</span>
                <span className="stat-value">{comparison.statistics.highest.toFixed(1)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Lowest Score</span>
                <span className="stat-value">{comparison.statistics.lowest.toFixed(1)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Average Score</span>
                <span className="stat-value">{comparison.statistics.average.toFixed(1)}</span>
              </div>
            </div>
            
            <div className="top-performer">
              <h4>Top Performer</h4>
              <div className="performer-details">
                <span className="performer-name">{comparison.topPerformer.talentName}</span>
                <span className="performer-score">{comparison.topPerformer.scores.total.toFixed(1)}</span>
              </div>
            </div>
          </div>

          <div className="comparison-chart">
            <h4>Detailed Comparison</h4>
            <div className="comparison-items">
              {comparison.talents.map((talent, index) => (
                <div key={talent.talentId} className="comparison-item">
                  <div className="talent-header">
                    <span className="talent-rank">#{index + 1}</span>
                    <span className="talent-name">{talent.talentName}</span>
                    <span className="talent-total">{talent.scores.total.toFixed(1)}</span>
                  </div>
                  <div className="talent-scores">
                    <div className="score-bar-item">
                      <span className="score-label">Revenue</span>
                      <div className="score-bar">
                        <div 
                          className="score-fill revenue" 
                          style={{ width: `${talent.scores.revenue}%` }}
                        ></div>
                      </div>
                      <span className="score-value">{talent.scores.revenue.toFixed(1)}</span>
                    </div>
                    <div className="score-bar-item">
                      <span className="score-label">Attendance</span>
                      <div className="score-bar">
                        <div 
                          className="score-fill attendance" 
                          style={{ width: `${talent.scores.attendance}%` }}
                        ></div>
                      </div>
                      <span className="score-value">{talent.scores.attendance.toFixed(1)}</span>
                    </div>
                    <div className="score-bar-item">
                      <span className="score-label">Consistency</span>
                      <div className="score-bar">
                        <div 
                          className="score-fill consistency" 
                          style={{ width: `${talent.scores.consistency}%` }}
                        ></div>
                      </div>
                      <span className="score-value">{talent.scores.consistency.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="analytics-dashboard">
      <div className="dashboard-header">
        <h1>Performance Analytics Dashboard</h1>
        <div className="tab-navigation">
          <button 
            className={activeTab === 'overview' ? 'active' : ''}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button 
            className={activeTab === 'rankings' ? 'active' : ''}
            onClick={() => setActiveTab('rankings')}
          >
            Rankings
          </button>
          <button 
            className={activeTab === 'insights' ? 'active' : ''}
            onClick={() => setActiveTab('insights')}
          >
            Insights
          </button>
          <button 
            className={activeTab === 'comparison' ? 'active' : ''}
            onClick={() => setActiveTab('comparison')}
          >
            Comparison
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message">
          <p>Error: {error}</p>
          <button onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      <div className="dashboard-content">
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'rankings' && <PerformanceCharts />}
        {activeTab === 'insights' && renderInsightsTab()}
        {activeTab === 'comparison' && renderComparisonTab()}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;