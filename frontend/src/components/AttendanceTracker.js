import React, { useState, useEffect } from 'react';
import { attendanceApi } from '../services/attendanceApi';
import { talentApi } from '../services/talentApi';
import './AttendanceTracker.css';

const AttendanceTracker = () => {
  const [talents, setTalents] = useState([]);
  const [selectedTalent, setSelectedTalent] = useState('');
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Load talents on component mount
  useEffect(() => {
    loadTalents();
  }, []);

  // Load today's attendance when talent is selected
  useEffect(() => {
    if (selectedTalent) {
      loadTodayAttendance();
    } else {
      setTodayAttendance(null);
    }
  }, [selectedTalent]);

  const loadTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active' });
      setTalents(response.data || []);
    } catch (err) {
      setError('Failed to load talents');
      console.error('Error loading talents:', err);
    }
  };

  const loadTodayAttendance = async () => {
    if (!selectedTalent) return;

    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await attendanceApi.getAttendanceRecords({
        talentId: selectedTalent,
        startDate: today,
        endDate: today
      });

      if (response.data && response.data.length > 0) {
        setTodayAttendance(response.data[0]);
      } else {
        setTodayAttendance(null);
      }
    } catch (err) {
      console.error('Error loading today attendance:', err);
      setTodayAttendance(null);
    }
  };

  const handleCheckIn = async () => {
    if (!selectedTalent) {
      setError('Please select a talent first');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await attendanceApi.checkIn(selectedTalent);
      setSuccess('Successfully checked in!');
      setTodayAttendance(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to check in');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!selectedTalent) {
      setError('Please select a talent first');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await attendanceApi.checkOut(selectedTalent);
      setSuccess('Successfully checked out!');
      setTodayAttendance(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to check out');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAbsent = async () => {
    if (!selectedTalent) {
      setError('Please select a talent first');
      return;
    }

    const reason = prompt('Please enter the reason for absence (optional):');
    if (reason === null) return; // User cancelled

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await attendanceApi.markAbsent(selectedTalent, null, reason);
      setSuccess('Successfully marked as absent!');
      setTodayAttendance(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to mark as absent');
    } finally {
      setLoading(false);
    }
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

  const getCurrentWorkDuration = () => {
    if (!todayAttendance?.checkIn) return '0h 0m';
    
    const startTime = new Date(todayAttendance.checkIn);
    const endTime = todayAttendance.checkOut ? new Date(todayAttendance.checkOut) : currentTime;
    const diffMs = endTime - startTime;
    const hours = diffMs / (1000 * 60 * 60);
    
    return formatDuration(hours);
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

  const selectedTalentData = talents.find(t => t._id === selectedTalent);

  return (
    <div className="attendance-tracker">
      <div className="tracker-header">
        <h2>Attendance Tracker</h2>
        <div className="current-time">
          <div className="time-display">
            {currentTime.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false
            })}
          </div>
          <div className="date-display">
            {currentTime.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="tracker-content">
        <div className="talent-selection">
          <label htmlFor="talent-select">Select Talent:</label>
          <select
            id="talent-select"
            value={selectedTalent}
            onChange={(e) => setSelectedTalent(e.target.value)}
            className="talent-select"
          >
            <option value="">-- Select a talent --</option>
            {talents.map(talent => (
              <option key={talent._id} value={talent._id}>
                {talent.name} ({talent.type})
              </option>
            ))}
          </select>
        </div>

        {selectedTalent && (
          <div className="attendance-status">
            <div className="talent-info">
              <h3>{selectedTalentData?.name}</h3>
              <span className="talent-type">{selectedTalentData?.type}</span>
            </div>

            <div className="status-card">
              <div className="status-header">
                <h4>Today's Status</h4>
                {todayAttendance && (
                  <span 
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(todayAttendance.status) }}
                  >
                    {todayAttendance.status.replace('_', ' ').toUpperCase()}
                  </span>
                )}
              </div>

              <div className="time-info">
                <div className="time-row">
                  <span className="time-label">Check In:</span>
                  <span className="time-value">{formatTime(todayAttendance?.checkIn)}</span>
                </div>
                <div className="time-row">
                  <span className="time-label">Check Out:</span>
                  <span className="time-value">{formatTime(todayAttendance?.checkOut)}</span>
                </div>
                <div className="time-row">
                  <span className="time-label">Duration:</span>
                  <span className="time-value duration">
                    {todayAttendance?.checkOut 
                      ? formatDuration(todayAttendance.totalHours)
                      : getCurrentWorkDuration()
                    }
                  </span>
                </div>
              </div>

              {todayAttendance?.notes && (
                <div className="notes-section">
                  <span className="notes-label">Notes:</span>
                  <span className="notes-text">{todayAttendance.notes}</span>
                </div>
              )}
            </div>

            <div className="action-buttons">
              <button
                onClick={handleCheckIn}
                disabled={loading || (todayAttendance?.checkIn && !todayAttendance?.checkOut)}
                className="btn btn-check-in"
              >
                {loading ? 'Processing...' : 'Check In'}
              </button>

              <button
                onClick={handleCheckOut}
                disabled={loading || !todayAttendance?.checkIn || todayAttendance?.checkOut}
                className="btn btn-check-out"
              >
                {loading ? 'Processing...' : 'Check Out'}
              </button>

              <button
                onClick={handleMarkAbsent}
                disabled={loading}
                className="btn btn-absent"
              >
                {loading ? 'Processing...' : 'Mark Absent'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceTracker;