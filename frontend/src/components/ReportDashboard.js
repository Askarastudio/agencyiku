/**
 * Report Dashboard Component
 * Main interface for generating and viewing comprehensive reports
 */

import React, { useState, useEffect } from 'react';
import reportApi from '../services/reportApi';
import './ReportDashboard.css';

const ReportDashboard = () => {
  const [reportTypes, setReportTypes] = useState([]);
  const [selectedReport, setSelectedReport] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Form parameters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('');
  const [talentId, setTalentId] = useState('');
  const [includeIndividual, setIncludeIndividual] = useState(true);
  const [includeGroup, setIncludeGroup] = useState(true);
  const [shuId, setShuId] = useState('');

  useEffect(() => {
    fetchReportTypes();
    
    // Set default date range (last 30 days)
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    setEndDate(today.toISOString().split('T')[0]);
    setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
  }, []);

  const fetchReportTypes = async () => {
    try {
      const response = await reportApi.getReportTypes();
      setReportTypes(response.data);
    } catch (error) {
      setError('Failed to load report types');
      console.error('Error fetching report types:', error);
    }
  };

  const generateReport = async () => {
    if (!selectedReport) {
      setError('Please select a report type');
      return;
    }

    setLoading(true);
    setError('');
    setReportData(null);

    try {
      let response;
      
      switch (selectedReport) {
        case 'financial':
          response = await reportApi.getFinancialReport(startDate, endDate, category || null);
          break;
        case 'attendance-payroll':
          response = await reportApi.getAttendancePayrollReport(startDate, endDate, talentId || null);
          break;
        case 'performance-revenue':
          response = await reportApi.getPerformanceRevenueReport(startDate, endDate, includeIndividual, includeGroup);
          break;
        case 'dashboard':
          response = await reportApi.getDashboardReport(startDate, endDate);
          break;
        case 'shu':
          if (!shuId) {
            setError('SHU ID is required for SHU report');
            setLoading(false);
            return;
          }
          response = await reportApi.getSHUReport(shuId);
          break;
        default:
          throw new Error('Invalid report type selected');
      }

      setReportData(response.data);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to generate report');
      console.error('Error generating report:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    if (!reportData) return;

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedReport}-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderReportParameters = () => {
    const reportType = reportTypes.find(type => type.id === selectedReport);
    if (!reportType) return null;

    return (
      <div className="report-parameters">
        <h3>Report Parameters</h3>
        
        {/* Common date parameters */}
        {reportType.requiredParams.includes('startDate') && (
          <div className="form-group">
            <label>Start Date:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>
        )}
        
        {reportType.requiredParams.includes('endDate') && (
          <div className="form-group">
            <label>End Date:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>
        )}

        {/* Financial report specific parameters */}
        {selectedReport === 'financial' && (
          <div className="form-group">
            <label>Category (Optional):</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              <option value="kas_besar">Kas Besar</option>
              <option value="kas_kecil">Kas Kecil</option>
              <option value="bank">Bank</option>
            </select>
          </div>
        )}

        {/* Attendance/Payroll report specific parameters */}
        {selectedReport === 'attendance-payroll' && (
          <div className="form-group">
            <label>Talent ID (Optional):</label>
            <input
              type="text"
              value={talentId}
              onChange={(e) => setTalentId(e.target.value)}
              placeholder="Leave empty for all talents"
            />
          </div>
        )}

        {/* Performance/Revenue report specific parameters */}
        {selectedReport === 'performance-revenue' && (
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={includeIndividual}
                onChange={(e) => setIncludeIndividual(e.target.checked)}
              />
              Include Individual Talents
            </label>
            <label>
              <input
                type="checkbox"
                checked={includeGroup}
                onChange={(e) => setIncludeGroup(e.target.checked)}
              />
              Include Group Talents
            </label>
          </div>
        )}

        {/* SHU report specific parameters */}
        {selectedReport === 'shu' && (
          <div className="form-group">
            <label>SHU ID:</label>
            <input
              type="text"
              value={shuId}
              onChange={(e) => setShuId(e.target.value)}
              placeholder="Enter SHU record ID"
              required
            />
          </div>
        )}
      </div>
    );
  };

  const renderReportData = () => {
    if (!reportData) return null;

    return (
      <div className="report-data">
        <div className="report-header">
          <h3>Report Results</h3>
          <div className="report-actions">
            <button onClick={exportReport} className="export-btn">
              Export JSON
            </button>
          </div>
        </div>

        <div className="report-content">
          {selectedReport === 'financial' && renderFinancialReport()}
          {selectedReport === 'attendance-payroll' && renderAttendancePayrollReport()}
          {selectedReport === 'performance-revenue' && renderPerformanceRevenueReport()}
          {selectedReport === 'dashboard' && renderDashboardReport()}
          {selectedReport === 'shu' && renderSHUReport()}
        </div>
      </div>
    );
  };

  const renderFinancialReport = () => (
    <div className="financial-report">
      <div className="report-summary">
        <h4>Financial Summary</h4>
        <div className="summary-cards">
          <div className="summary-card">
            <h5>Total Income</h5>
            <p>Rp {reportData.summary.totalIncome.toLocaleString()}</p>
          </div>
          <div className="summary-card">
            <h5>Total Expense</h5>
            <p>Rp {reportData.summary.totalExpense.toLocaleString()}</p>
          </div>
          <div className="summary-card">
            <h5>Net Income</h5>
            <p>Rp {reportData.summary.netIncome.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="category-breakdown">
        <h4>By Category</h4>
        {Object.entries(reportData.summary.byCategory).map(([category, data]) => (
          <div key={category} className="category-item">
            <h5>{category.replace('_', ' ').toUpperCase()}</h5>
            <p>Income: Rp {data.income.toLocaleString()}</p>
            <p>Expense: Rp {data.expense.toLocaleString()}</p>
            <p>Balance: Rp {data.balance.toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAttendancePayrollReport = () => (
    <div className="attendance-payroll-report">
      <div className="attendance-summary">
        <h4>Attendance Summary</h4>
        <p>Total Records: {reportData.attendance.summary.totalRecords}</p>
        <p>Total Hours: {reportData.attendance.summary.totalHours}</p>
        <p>Average Hours: {reportData.attendance.summary.averageHours.toFixed(2)}</p>
      </div>

      <div className="payroll-summary">
        <h4>Payroll Summary</h4>
        <p>Total Payrolls: {reportData.payroll.summary.totalPayrolls}</p>
        <p>Total Gross: Rp {reportData.payroll.summary.totalGross.toLocaleString()}</p>
        <p>Total Net: Rp {reportData.payroll.summary.totalNet.toLocaleString()}</p>
      </div>
    </div>
  );

  const renderPerformanceRevenueReport = () => (
    <div className="performance-revenue-report">
      <div className="performance-summary">
        <h4>Performance Summary</h4>
        <p>Active Talents: {reportData.performance.summary.totalActiveTalents}</p>
        <p>Active Groups: {reportData.performance.summary.totalActiveGroups}</p>
      </div>

      <div className="revenue-summary">
        <h4>Revenue Summary</h4>
        <p>Total Revenue: Rp {reportData.revenue.summary.totalRevenue.toLocaleString()}</p>
        <p>Diamond Revenue: Rp {reportData.revenue.summary.diamondRevenue.toLocaleString()}</p>
        <p>Affiliate Revenue: Rp {reportData.revenue.summary.affiliateRevenue.toLocaleString()}</p>
      </div>
    </div>
  );

  const renderDashboardReport = () => (
    <div className="dashboard-report">
      <div className="overview">
        <h4>Overview</h4>
        <div className="overview-cards">
          <div className="overview-card">
            <h5>Active Talents</h5>
            <p>{reportData.overview.totalActiveTalents}</p>
          </div>
          <div className="overview-card">
            <h5>Active Contracts</h5>
            <p>{reportData.overview.activeContracts}</p>
          </div>
          <div className="overview-card">
            <h5>Total Revenue</h5>
            <p>Rp {reportData.overview.totalRevenue.toLocaleString()}</p>
          </div>
          <div className="overview-card">
            <h5>Net Income</h5>
            <p>Rp {reportData.overview.netIncome.toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSHUReport = () => (
    <div className="shu-report">
      <div className="shu-summary">
        <h4>SHU Summary</h4>
        <p>Total Distributed: Rp {reportData.metrics.totalDistributed.toLocaleString()}</p>
        <p>Average Distribution: Rp {reportData.metrics.averageDistribution.toLocaleString()}</p>
        <p>Distribution Count: {reportData.metrics.distributionCount}</p>
      </div>
    </div>
  );

  return (
    <div className="report-dashboard">
      <div className="report-dashboard-header">
        <h2>Report Dashboard</h2>
        <p>Generate comprehensive reports across all modules</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="report-generator">
        <div className="report-type-selection">
          <h3>Select Report Type</h3>
          <select 
            value={selectedReport} 
            onChange={(e) => setSelectedReport(e.target.value)}
            className="report-type-select"
          >
            <option value="">Choose a report type...</option>
            {reportTypes.map(type => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
          
          {selectedReport && (
            <div className="report-description">
              <p>{reportTypes.find(type => type.id === selectedReport)?.description}</p>
            </div>
          )}
        </div>

        {selectedReport && renderReportParameters()}

        <div className="generate-section">
          <button 
            onClick={generateReport} 
            disabled={loading || !selectedReport}
            className="generate-btn"
          >
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {renderReportData()}
    </div>
  );
};

export default ReportDashboard;