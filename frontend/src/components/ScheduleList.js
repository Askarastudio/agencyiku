import { useState, useEffect } from 'react';
import { scheduleApi } from '../services/scheduleApi';
import { talentApi } from '../services/talentApi';
import './ScheduleList.css';

const ScheduleList = ({ onEditSchedule, onDeleteSchedule }) => {
  const [schedules, setSchedules] = useState([]);
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    talentIds: [],
    type: '',
    status: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  useEffect(() => {
    loadTalents();
  }, []);

  useEffect(() => {
    loadSchedules();
  }, [filters, pagination.page]);

  const loadTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active', limit: 100 });
      setTalents(response.data);
    } catch (error) {
      console.error('Error loading talents:', error);
    }
  };

  const loadSchedules = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      };

      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (params[key] === '' || (Array.isArray(params[key]) && params[key].length === 0)) {
          delete params[key];
        }
      });

      const response = await scheduleApi.getSchedules(params);
      setSchedules(response.data);
      setPagination(prev => ({
        ...prev,
        total: response.total,
        pages: response.pagination.pages
      }));
    } catch (error) {
      console.error('Error loading schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  };

  const handleTalentFilter = (talentId) => {
    setFilters(prev => ({
      ...prev,
      talentIds: prev.talentIds.includes(talentId)
        ? prev.talentIds.filter(id => id !== talentId)
        : [...prev.talentIds, talentId]
    }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      talentIds: [],
      type: '',
      status: '',
      search: ''
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleStatusUpdate = async (schedule, newStatus) => {
    try {
      await scheduleApi.updateScheduleStatus(schedule._id, newStatus);
      loadSchedules(); // Refresh the list
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Error updating schedule status');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'blue';
      case 'ongoing': return 'green';
      case 'completed': return 'gray';
      case 'cancelled': return 'red';
      default: return 'gray';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'live_stream': return '📺';
      case 'event': return '🎉';
      case 'meeting': return '👥';
      default: return '📅';
    }
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })
    };
  };

  const getDuration = (startTime, endTime) => {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end - start;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    }
    return `${diffMinutes}m`;
  };

  return (
    <div className="schedule-list">
      {/* Filters */}
      <div className="list-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Search:</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search schedules..."
            />
          </div>

          <div className="filter-group">
            <label>Type:</label>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
            >
              <option value="">All Types</option>
              <option value="live_stream">Live Stream</option>
              <option value="event">Event</option>
              <option value="meeting">Meeting</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Status:</label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="filter-row">
          <div className="filter-group">
            <label>Start Date:</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label>End Date:</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>

          <div className="filter-actions">
            <button onClick={clearFilters} className="clear-filters">
              Clear Filters
            </button>
          </div>
        </div>

        {/* Talent Filter */}
        <div className="talent-filter">
          <label>Filter by Talent:</label>
          <div className="talent-chips">
            {talents.map(talent => (
              <button
                key={talent._id}
                onClick={() => handleTalentFilter(talent._id)}
                className={`talent-chip ${filters.talentIds.includes(talent._id) ? 'selected' : ''}`}
              >
                {talent.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Schedule List */}
      <div className="list-content">
        {loading ? (
          <div className="loading">Loading schedules...</div>
        ) : schedules.length === 0 ? (
          <div className="no-data">
            No schedules found matching your criteria.
          </div>
        ) : (
          <>
            <div className="schedule-cards">
              {schedules.map(schedule => {
                const startDateTime = formatDateTime(schedule.startTime);
                const endDateTime = formatDateTime(schedule.endTime);
                const duration = getDuration(schedule.startTime, schedule.endTime);

                return (
                  <div key={schedule._id} className="schedule-card">
                    <div className="card-header">
                      <div className="schedule-info">
                        <span className="type-icon">{getTypeIcon(schedule.type)}</span>
                        <h3 className="schedule-title">{schedule.title}</h3>
                        <span className={`status-badge ${getStatusColor(schedule.status)}`}>
                          {schedule.status}
                        </span>
                      </div>
                      
                      {(onEditSchedule || onDeleteSchedule) && (
                        <div className="card-actions">
                          {onEditSchedule && (
                            <button
                              onClick={() => onEditSchedule(schedule)}
                              className="edit-button"
                              title="Edit Schedule"
                            >
                              ✏️
                            </button>
                          )}
                          {onDeleteSchedule && schedule.status !== 'cancelled' && (
                            <button
                              onClick={() => onDeleteSchedule(schedule)}
                              className="delete-button"
                              title="Cancel Schedule"
                            >
                              ❌
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="card-content">
                      <div className="time-info">
                        <div className="time-block">
                          <span className="time-label">Start:</span>
                          <span className="time-value">
                            {startDateTime.date} at {startDateTime.time}
                          </span>
                        </div>
                        <div className="time-block">
                          <span className="time-label">End:</span>
                          <span className="time-value">
                            {endDateTime.date} at {endDateTime.time}
                          </span>
                        </div>
                        <div className="time-block">
                          <span className="time-label">Duration:</span>
                          <span className="time-value">{duration}</span>
                        </div>
                      </div>

                      <div className="talents-info">
                        <span className="talents-label">Talents:</span>
                        <div className="talents-list">
                          {schedule.talentIds.map(talent => (
                            <span key={talent._id} className="talent-tag">
                              {talent.name} ({talent.type})
                            </span>
                          ))}
                        </div>
                      </div>

                      {schedule.description && (
                        <div className="description">
                          <span className="description-label">Description:</span>
                          <p>{schedule.description}</p>
                        </div>
                      )}

                      {(schedule.targetMetrics?.expectedViewers > 0 || schedule.targetMetrics?.targetDiamonds > 0) && (
                        <div className="target-metrics">
                          <span className="metrics-label">Targets:</span>
                          <div className="metrics-values">
                            {schedule.targetMetrics.expectedViewers > 0 && (
                              <span>👥 {schedule.targetMetrics.expectedViewers} viewers</span>
                            )}
                            {schedule.targetMetrics.targetDiamonds > 0 && (
                              <span>💎 {schedule.targetMetrics.targetDiamonds} diamonds</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Status Update */}
                      {schedule.status !== 'cancelled' && (
                        <div className="status-update">
                          <label>Update Status:</label>
                          <select
                            value={schedule.status}
                            onChange={(e) => handleStatusUpdate(schedule, e.target.value)}
                            className="status-select"
                          >
                            <option value="scheduled">Scheduled</option>
                            <option value="ongoing">Ongoing</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="page-button"
                >
                  Previous
                </button>
                
                <div className="page-info">
                  Page {pagination.page} of {pagination.pages} 
                  ({pagination.total} total schedules)
                </div>
                
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.pages}
                  className="page-button"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ScheduleList;