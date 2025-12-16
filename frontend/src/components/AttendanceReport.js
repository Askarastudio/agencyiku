import React, { useState, useEffect } from 'react';
import { attendanceApi } from '../services/attendanceApi';
import { talentApi } from '../services/talentApi';
import './AttendanceReport.css';

const AttendanceReport = () => {
  const [talents, setTalents] = useState([]);
  const [selectedTalent, setSelectedTalent] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Set default date range (current month)
  useEffect(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    setStartDate(firstDay.toISOString().split('T')[0]);
    setEndDate(lastDay.toISOString().split('T')[0]);
  }, []);

  // Load talents on component mount
  useEffect(() => {
    loadTalents();
  }, []);

  const loadTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active' });
      setTalents(response.data || []);
    } catch (err) {
      setError('Failed to load talents');
      console.error('Error loading talents:', err);
    }
  };

  const generateReport = async () => {
    if (!startDate || !endDate) {
      setError('Please select both start and end dates');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setError('Start date cannot be after end date');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await attendanceApi.getAttendanceReport(
        startDate,
        endDate,
        selectedTalent || null
      );
      setReportData(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate report');
      console.error('Error generating report:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return '--:--';
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const formatDuration = (hours) => {
    if (!hours || hours === 0) return '0h 0m';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'present': return '#28a745';
      case 'absent': return '#dc3545';
      case 'late': return '#ffc107';
      case 'early_leave': return '#fd7e14';
      default: return '#6c757d';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'present': return '✓';
      case 'absent': return '✗';
      case 'late': return '⚠';
      case 'early_leave': return '⏰';
      default: return '?';
    }
  };

  const exportToCSV = () => {
    if (!reportData || !reportData.records) return;

    const headers = ['Date', 'Talent', 'Status', 'Check In', 'Check Out', 'Total Hours', 'Notes'];
    const csvContent = [
      headers.join(','),
      ...reportData.records.map(record => [
        formatDate(record.date),
        record.talentId?.name || 'Unknown',
        record.status,
        formatTime(record.checkIn),
        formatTime(record.checkOut),
        record.totalHours || 0,
        `"${record.notes || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${startDate}-to-${endDate}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // const selectedTalentData = talents.find(t => t._id === selectedTalent);

  return (
    <div className="attendance-report">
      <div className="report-header">
        <h2>Attendance Report</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="report-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label htmlFor="talent-filter">Talent (Optional):</label>
            <select
              id="talent-filter"
              value={selectedTalent}
              onChange={(e) => setSelectedTalent(e.target.value)}
              className="filter-select"
            >
              <option value="">All Talents</option>
              {talents.map(talent => (
                <option key={talent._id} value={talent._id}>
                  {talent.name} ({talent.type})
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="start-date">Start Date:</label>
            <input
              type="date"
              id="start-date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="end-date">End Date:</label>
            <input
              type="date"
              id="end-date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="filter-input"
            />
          </div>

          <button
            onClick={generateReport}
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>

        <div className="quick-filters">
          <button
            onClick={() => {
              const now = new Date();
              setStartDate(now.toISOString().split('T')[0]);
              setEndDate(now.toISOString().split('T')[0]);
            }}
            className="btn btn-quick"
          >
            Today
          </button>
          <button
            onClick={() => {
              const now = new Date();
              const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
              const weekEnd = new Date(now.setDate(now.getDate() - now.getDay() + 6));
              setStartDate(weekStart.toISOString().split('T')[0]);
              setEndDate(weekEnd.toISOString().split('T')[0]);
            }}
            className="btn btn-quick"
          >
            This Week
          </button>
          <button
            onClick={() => {
              const now = new Date();
              const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
              const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
              setStartDate(monthStart.toISOString().split('T')[0]);
              setEndDate(monthEnd.toISOString().split('T')[0]);
            }}
            className="btn btn-quick"
          >
            This Month
          </button>
        </div>
      </div>

      {reportData && (
        <div className="report-content">
          <div className="report-summary">
            <h3>Summary</h3>
            <div className="summary-cards">
              <div className="summary-card">
                <div className="card-value">{reportData.summary.totalRecords}</div>
                <div className="card-label">Total Records</div>
              </div>
              <div className="summary-card present">
                <div className="card-value">{reportData.summary.presentCount}</div>
                <div className="card-label">Present</div>
              </div>
              <div className="summary-card absent">
                <div className="card-value">{reportData.summary.absentCount}</div>
                <div className="card-label">Absent</div>
              </div>
              <div className="summary-card late">
                <div className="card-value">{reportData.summary.lateCount}</div>
                <div className="card-label">Late</div>
              </div>
              <div className="summary-card early-leave">
                <div className="card-value">{reportData.summary.earlyLeaveCount}</div>
                <div className="card-label">Early Leave</div>
              </div>
              <div className="summary-card">
                <div className="card-value">{formatDuration(reportData.summary.totalHours)}</div>
                <div className="card-label">Total Hours</div>
              </div>
              <div className="summary-card">
                <div className="card-value">{reportData.summary.attendanceRate}%</div>
                <div className="card-label">Attendance Rate</div>
              </div>
            </div>
          </div>

          <div className="report-actions">
            <button
              onClick={exportToCSV}
              className="btn btn-export"
            >
              Export to CSV
            </button>
          </div>

          <div className="report-table">
            <h3>Detailed Records</h3>
            {reportData.records && reportData.records.length > 0 ? (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Talent</th>
                      <th>Status</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Total Hours</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.records.map((record) => (
                      <tr key={record._id}>
                        <td>{formatDate(record.date)}</td>
                        <td>
                          <div className="talent-cell">
                            <span className="talent-name">{record.talentId?.name || 'Unknown'}</span>
                            <span className="talent-type">{record.talentId?.type}</span>
                          </div>
                        </td>
                        <td>
                          <span 
                            className="status-badge"
                            style={{ backgroundColor: getStatusColor(record.status) }}
                          >
                            {getStatusIcon(record.status)} {record.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td>{formatTime(record.checkIn)}</td>
                        <td>{formatTime(record.checkOut)}</td>
                        <td className="hours-cell">{formatDuration(record.totalHours)}</td>
                        <td className="notes-cell">{record.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="no-data">
                <p>No attendance records found for the selected period.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceReport;