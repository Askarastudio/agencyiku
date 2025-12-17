import { useState, useEffect } from 'react';
import { financeApi } from '../services/financeApi';
import { talentApi } from '../services/talentApi';
import './FinancialReport.css';

const FinancialReport = () => {
  const [reportType, setReportType] = useState('financial'); // 'financial', 'talent'
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    category: '',
    talentId: ''
  });
  const [talents, setTalents] = useState([]);

  useEffect(() => {
    loadTalents();
  }, []);

  useEffect(() => {
    if (filters.startDate && filters.endDate) {
      generateReport();
    }
  }, [reportType, filters]);

  const loadTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active' });
      setTalents(response.data);
    } catch (error) {
      console.error('Error loading talents:', error);
    }
  };

  const generateReport = async () => {
    setLoading(true);
    try {
      if (reportType === 'financial') {
        const response = await financeApi.getFinancialReport(
          filters.startDate,
          filters.endDate,
          filters.category || null
        );
        setReportData(response.data);
      } else if (reportType === 'talent' && filters.talentId) {
        const response = await financeApi.getTalentRevenue(
          filters.talentId,
          filters.startDate,
          filters.endDate
        );
        setReportData(response.data);
      }
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Error generating report: ' + (error.response?.data?.error || error.message));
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

  const handleReportTypeChange = (type) => {
    setReportType(type);
    setReportData(null);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const exportReport = () => {
    if (!reportData) return;

    const csvContent = generateCSVContent();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `financial_report_${filters.startDate}_${filters.endDate}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const generateCSVContent = () => {
    if (reportType === 'financial' && reportData.transactions) {
      const headers = ['Date', 'Type', 'Category', 'Description', 'Talent', 'Amount', 'Status'];
      const rows = reportData.transactions.map(transaction => [
        formatDate(transaction.createdAt),
        transaction.type,
        transaction.category,
        transaction.description,
        transaction.talentId?.name || '',
        transaction.amount,
        transaction.status
      ]);
      
      return [headers, ...rows].map(row => row.join(',')).join('\n');
    }
    
    return '';
  };

  const renderFinancialReport = () => {
    if (!reportData) return null;

    const { summary, transactions } = reportData;

    return (
      <div className="financial-report-content">
        {/* Summary Cards */}
        <div className="report-summary">
          <div className="summary-card income">
            <h3>Total Income</h3>
            <div className="summary-amount">{formatCurrency(summary.totalIncome)}</div>
          </div>
          
          <div className="summary-card expense">
            <h3>Total Expense</h3>
            <div className="summary-amount">{formatCurrency(summary.totalExpense)}</div>
          </div>
          
          <div className="summary-card net">
            <h3>Net Amount</h3>
            <div className={`summary-amount ${summary.netAmount >= 0 ? 'positive' : 'negative'}`}>
              {formatCurrency(summary.netAmount)}
            </div>
          </div>
          
          <div className="summary-card transactions">
            <h3>Total Transactions</h3>
            <div className="summary-amount">{summary.totalTransactions}</div>
          </div>
        </div>

        {/* Breakdown by Type */}
        <div className="report-breakdown">
          <h3>Breakdown by Type</h3>
          <div className="breakdown-table">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Count</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(summary.byType).map(([type, data]) => (
                  <tr key={type}>
                    <td>{type.replace('_', ' ').toUpperCase()}</td>
                    <td>{data.count}</td>
                    <td>{formatCurrency(data.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Breakdown by Category */}
        <div className="report-breakdown">
          <h3>Breakdown by Category</h3>
          <div className="breakdown-table">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Count</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(summary.byCategory).map(([category, data]) => (
                  <tr key={category}>
                    <td>{category.replace('_', ' ').toUpperCase()}</td>
                    <td>{data.count}</td>
                    <td>{formatCurrency(data.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="report-transactions">
          <h3>Recent Transactions</h3>
          <div className="transactions-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 10).map(transaction => (
                  <tr key={transaction._id}>
                    <td>{formatDate(transaction.createdAt)}</td>
                    <td>{transaction.type}</td>
                    <td>{transaction.description}</td>
                    <td>
                      <span className={transaction.direction === 'in' ? 'amount-in' : 'amount-out'}>
                        {transaction.direction === 'in' ? '+' : '-'}{formatCurrency(transaction.amount)}
                      </span>
                    </td>
                    <td>{transaction.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {transactions.length > 10 && (
            <p className="more-transactions">
              ... and {transactions.length - 10} more transactions
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderTalentReport = () => {
    if (!reportData) return null;

    const { talent, revenue } = reportData;

    return (
      <div className="talent-report-content">
        {/* Talent Info */}
        <div className="talent-info">
          <h3>{talent.name} Revenue Report</h3>
          <p>Type: {talent.type}</p>
        </div>

        {/* Revenue Summary */}
        <div className="revenue-summary">
          <div className="revenue-card diamond">
            <h4>Diamond Gifts</h4>
            <div className="revenue-details">
              <div className="revenue-item">
                <span>Total Amount:</span>
                <span>{formatCurrency(revenue.diamond_gift.totalAmount)}</span>
              </div>
              <div className="revenue-item">
                <span>Total Transactions:</span>
                <span>{revenue.diamond_gift.totalCount}</span>
              </div>
              <div className="revenue-item">
                <span>Total Diamonds:</span>
                <span>{revenue.diamond_gift.totalDiamonds.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="revenue-card affiliate">
            <h4>Affiliate Sales</h4>
            <div className="revenue-details">
              <div className="revenue-item">
                <span>Total Amount:</span>
                <span>{formatCurrency(revenue.affiliate_sale.totalAmount)}</span>
              </div>
              <div className="revenue-item">
                <span>Total Transactions:</span>
                <span>{revenue.affiliate_sale.totalCount}</span>
              </div>
            </div>
          </div>

          <div className="revenue-card total">
            <h4>Total Revenue</h4>
            <div className="revenue-amount">
              {formatCurrency(revenue.diamond_gift.totalAmount + revenue.affiliate_sale.totalAmount)}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="financial-report">
      {/* Header */}
      <div className="report-header">
        <h2>Financial Reports</h2>
        
        {/* Report Type Tabs */}
        <div className="report-tabs">
          <button
            className={reportType === 'financial' ? 'tab-button active' : 'tab-button'}
            onClick={() => handleReportTypeChange('financial')}
          >
            Financial Report
          </button>
          <button
            className={reportType === 'talent' ? 'tab-button active' : 'tab-button'}
            onClick={() => handleReportTypeChange('talent')}
          >
            Talent Revenue
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="report-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Start Date</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="filter-group">
            <label>End Date</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
            />
          </div>

          {reportType === 'financial' && (
            <div className="filter-group">
              <label>Category</label>
              <select
                name="category"
                value={filters.category}
                onChange={handleFilterChange}
              >
                <option value="">All Categories</option>
                <option value="kas_besar">Kas Besar</option>
                <option value="kas_kecil">Kas Kecil</option>
                <option value="bank">Bank</option>
              </select>
            </div>
          )}

          {reportType === 'talent' && (
            <div className="filter-group">
              <label>Talent</label>
              <select
                name="talentId"
                value={filters.talentId}
                onChange={handleFilterChange}
              >
                <option value="">Select talent</option>
                {talents.map(talent => (
                  <option key={talent._id} value={talent._id}>
                    {talent.name} ({talent.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="filter-actions">
            <button
              onClick={generateReport}
              className="primary-button"
              disabled={loading || (reportType === 'talent' && !filters.talentId)}
            >
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
            
            {reportData && (
              <button
                onClick={exportReport}
                className="secondary-button"
              >
                Export CSV
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="report-content">
        {loading ? (
          <div className="loading">Generating report...</div>
        ) : reportData ? (
          <>
            <div className="report-period">
              <h3>
                Report Period: {formatDate(filters.startDate)} - {formatDate(filters.endDate)}
              </h3>
            </div>
            
            {reportType === 'financial' ? renderFinancialReport() : renderTalentReport()}
          </>
        ) : (
          <div className="no-report">
            {reportType === 'talent' && !filters.talentId ? (
              <p>Please select a talent to generate the revenue report.</p>
            ) : (
              <p>Click "Generate Report" to view the financial data.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FinancialReport;