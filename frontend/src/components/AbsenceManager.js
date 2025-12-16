import React, { useState, useEffect } from 'react';
import { attendanceApi } from '../services/attendanceApi';
import { talentApi } from '../services/talentApi';
import './AbsenceManager.css';

const AbsenceManager = () => {
  const [talents, setTalents] = useState([]);
  const [absenceRecords, setAbsenceRecords] = useState([]);
  const [selectedTalent, setSelectedTalent] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Set default filter dates (current month)
  useEffect(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    setFilterStartDate(firstDay.toISOString().split('T')[0]);
    setFilterEndDate(lastDay.toISOString().split('T')[0]);
    setSelectedDate(now.toISOString().split('T')[0]);
  }, []);

  // Load talents on component mount
  useEffect(() => {
    loadTalents();
  }, []);

  // Load absence records when filters change
  useEffect(() => {
    if (filterStartDate && filterEndDate) {
      loadAbsenceRecords();
    }
  }, [filterStartDate, filterEndDate]);

  const loadTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active' });
      setTalents(response.data || []);
    } catch (err) {
      setError('Failed to load talents');
      console.error('Error loading talents:', err);
    }
  };

  const loadAbsenceRecords = async () => {
    try {
      const response = await attendanceApi.getAttendanceRecords({
        status: 'absent',
        startDate: filterStartDate,
        endDate: filterEndDate,
        limit: 100
      });
      setAbsenceRecords(response.data || []);
    } catch (err) {
      console.error('Error loading absence records:', err);
    }
  };

  const handleMarkAbsent = async (e) => {
    e.preventDefault();
    
    if (!selectedTalent || !selectedDate) {
      setError('Please select both talent and date');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await attendanceApi.markAbsent(selectedTalent, selectedDate, reason);
      setSuccess('Successfully marked as absent');
      
      // Reset form
      setSelectedTalent('');
      setReason('');
      
      // Reload absence records
      loadAbsenceRecords();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to mark as absent');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAbsence = async (recordId, newReason) => {
    try {
      await attendanceApi.updateAttendanceRecord(recordId, {
        notes: newReason
      });
      setSuccess('Absence reason updated successfully');
      loadAbsenceRecords();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update absence reason');
    }
  };

  const handleDeleteAbsence = async (recordId) => {
    if (!window.confirm('Are you sure you want to delete this absence record?')) {
      return;
    }

    try {
      await attendanceApi.deleteAttendanceRecord(recordId);
      setSuccess('Absence record deleted successfully');
      loadAbsenceRecords();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete absence record');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      weekday: 'short'
    });
  };

  const getAbsenceStats = () => {
    const totalAbsences = absenceRecords.length;
    const talentAbsences = {};
    
    absenceRecords.forEach(record => {
      const talentName = record.talentId?.name || 'Unknown';
      talentAbsences[talentName] = (talentAbsences[talentName] || 0) + 1;
    });

    const mostAbsentTalent = Object.entries(talentAbsences)
      .sort(([,a], [,b]) => b - a)[0];

    return {
      totalAbsences,
      uniqueTalents: Object.keys(talentAbsences).length,
      mostAbsentTalent: mostAbsentTalent ? mostAbsentTalent[0] : 'None',
      mostAbsentCount: mostAbsentTalent ? mostAbsentTalent[1] : 0
    };
  };

  const stats = getAbsenceStats();

  return (
    <div className="absence-manager">
      <div className="manager-header">
        <h2>Absence Management</h2>
        <p>Record and manage talent absences with reasons</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="manager-content">
        <div className="absence-form-section">
          <h3>Record New Absence</h3>
          <form onSubmit={handleMarkAbsent} className="absence-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="talent-select">Select Talent:</label>
                <select
                  id="talent-select"
                  value={selectedTalent}
                  onChange={(e) => setSelectedTalent(e.target.value)}
                  required
                  className="form-select"
                >
                  <option value="">-- Select a talent --</option>
                  {talents.map(talent => (
                    <option key={talent._id} value={talent._id}>
                      {talent.name} ({talent.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="absence-date">Date:</label>
                <input
                  type="date"
                  id="absence-date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  required
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="absence-reason">Reason (Optional):</label>
              <textarea
                id="absence-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for absence..."
                rows="3"
                maxLength="500"
                className="form-textarea"
              />
              <small className="char-count">{reason.length}/500 characters</small>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
            >
              {loading ? 'Recording...' : 'Record Absence'}
            </button>
          </form>
        </div>

        <div className="absence-stats-section">
          <h3>Absence Statistics</h3>
          <div className="stats-cards">
            <div className="stat-card">
              <div className="stat-value">{stats.totalAbsences}</div>
              <div className="stat-label">Total Absences</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.uniqueTalents}</div>
              <div className="stat-label">Talents with Absences</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.mostAbsentTalent}</div>
              <div className="stat-label">Most Absent Talent</div>
              <div className="stat-detail">({stats.mostAbsentCount} absences)</div>
            </div>
          </div>
        </div>

        <div className="absence-records-section">
          <div className="records-header">
            <h3>Absence Records</h3>
            <div className="date-filters">
              <input
                type="date"
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
                className="filter-input"
              />
              <span>to</span>
              <input
                type="date"
                value={filterEndDate}
                onChange={(e) => setFilterEndDate(e.target.value)}
                className="filter-input"
              />
            </div>
          </div>

          {absenceRecords.length > 0 ? (
            <div className="records-table">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Talent</th>
                    <th>Reason</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {absenceRecords.map((record) => (
                    <AbsenceRecord
                      key={record._id}
                      record={record}
                      onUpdate={handleUpdateAbsence}
                      onDelete={handleDeleteAbsence}
                      formatDate={formatDate}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="no-records">
              <p>No absence records found for the selected period.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Separate component for individual absence record
const AbsenceRecord = ({ record, onUpdate, onDelete, formatDate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editReason, setEditReason] = useState(record.notes || '');

  const handleSave = () => {
    onUpdate(record._id, editReason);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditReason(record.notes || '');
    setIsEditing(false);
  };

  return (
    <tr>
      <td>{formatDate(record.date)}</td>
      <td>
        <div className="talent-info">
          <span className="talent-name">{record.talentId?.name || 'Unknown'}</span>
          <span className="talent-type">({record.talentId?.type})</span>
        </div>
      </td>
      <td>
        {isEditing ? (
          <textarea
            value={editReason}
            onChange={(e) => setEditReason(e.target.value)}
            className="edit-textarea"
            rows="2"
            maxLength="500"
          />
        ) : (
          <span className="reason-text">{record.notes || 'No reason provided'}</span>
        )}
      </td>
      <td>
        <div className="action-buttons">
          {isEditing ? (
            <>
              <button onClick={handleSave} className="btn btn-save">
                Save
              </button>
              <button onClick={handleCancel} className="btn btn-cancel">
                Cancel
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setIsEditing(true)} className="btn btn-edit">
                Edit
              </button>
              <button onClick={() => onDelete(record._id)} className="btn btn-delete">
                Delete
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
};

export default AbsenceManager;