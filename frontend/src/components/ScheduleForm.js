import { useState, useEffect } from 'react';
import { scheduleApi } from '../services/scheduleApi';
import './ScheduleForm.css';

const ScheduleForm = ({ schedule, mode, talents, onSave, onCancel, loading }) => {
  const [formData, setFormData] = useState({
    title: '',
    type: 'live_stream',
    talentIds: [],
    startTime: '',
    endTime: '',
    description: '',
    status: 'scheduled',
    targetMetrics: {
      expectedViewers: 0,
      targetDiamonds: 0
    }
  });
  
  const [errors, setErrors] = useState({});
  const [conflicts, setConflicts] = useState([]);
  const [checkingConflicts, setCheckingConflicts] = useState(false);

  useEffect(() => {
    if (schedule && mode === 'edit') {
      setFormData({
        title: schedule.title || '',
        type: schedule.type || 'live_stream',
        talentIds: schedule.talentIds?.map(t => typeof t === 'object' ? t._id : t) || [],
        startTime: schedule.startTime ? new Date(schedule.startTime).toISOString().slice(0, 16) : '',
        endTime: schedule.endTime ? new Date(schedule.endTime).toISOString().slice(0, 16) : '',
        description: schedule.description || '',
        status: schedule.status || 'scheduled',
        targetMetrics: {
          expectedViewers: schedule.targetMetrics?.expectedViewers || 0,
          targetDiamonds: schedule.targetMetrics?.targetDiamonds || 0
        }
      });
    } else {
      // Set default start time to current time rounded to next hour
      const now = new Date();
      now.setHours(now.getHours() + 1, 0, 0, 0);
      const defaultEnd = new Date(now);
      defaultEnd.setHours(defaultEnd.getHours() + 2);
      
      setFormData(prev => ({
        ...prev,
        startTime: now.toISOString().slice(0, 16),
        endTime: defaultEnd.toISOString().slice(0, 16)
      }));
    }
  }, [schedule, mode]);

  useEffect(() => {
    // Check for conflicts when talents or time changes
    if (formData.talentIds.length > 0 && formData.startTime && formData.endTime) {
      checkConflicts();
    }
  }, [formData.talentIds, formData.startTime, formData.endTime]);

  const checkConflicts = async () => {
    if (!formData.talentIds.length || !formData.startTime || !formData.endTime) {
      setConflicts([]);
      return;
    }

    setCheckingConflicts(true);
    try {
      const conflictData = {
        talentIds: formData.talentIds,
        startTime: formData.startTime,
        endTime: formData.endTime,
        excludeId: schedule?._id
      };

      const response = await scheduleApi.checkConflicts(conflictData);
      setConflicts(response.hasConflicts ? response.conflicts : []);
    } catch (error) {
      console.error('Error checking conflicts:', error);
    } finally {
      setCheckingConflicts(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: type === 'number' ? parseFloat(value) || 0 : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleTalentSelection = (talentId) => {
    setFormData(prev => ({
      ...prev,
      talentIds: prev.talentIds.includes(talentId)
        ? prev.talentIds.filter(id => id !== talentId)
        : [...prev.talentIds, talentId]
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (formData.talentIds.length === 0) {
      newErrors.talentIds = 'At least one talent must be selected';
    }

    if (!formData.startTime) {
      newErrors.startTime = 'Start time is required';
    }

    if (!formData.endTime) {
      newErrors.endTime = 'End time is required';
    }

    if (formData.startTime && formData.endTime) {
      const start = new Date(formData.startTime);
      const end = new Date(formData.endTime);
      
      if (end <= start) {
        newErrors.endTime = 'End time must be after start time';
      }

      if (start < new Date() && mode === 'create') {
        newErrors.startTime = 'Start time cannot be in the past';
      }
    }

    if (conflicts.length > 0) {
      newErrors.conflicts = 'Please resolve schedule conflicts before saving';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSave(formData);
    } catch (error) {
      console.error('Error saving schedule:', error);
      
      if (error.response?.data?.conflicts) {
        setConflicts(error.response.data.conflicts);
        setErrors({ conflicts: 'Schedule conflicts detected' });
      } else {
        setErrors({ 
          submit: error.response?.data?.error || 'Error saving schedule' 
        });
      }
    }
  };

  const getDuration = () => {
    if (formData.startTime && formData.endTime) {
      const start = new Date(formData.startTime);
      const end = new Date(formData.endTime);
      const diffMs = end - start;
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      
      if (diffHours > 0) {
        return `${diffHours}h ${diffMinutes}m`;
      }
      return `${diffMinutes}m`;
    }
    return '';
  };

  return (
    <div className="schedule-form">
      <div className="form-header">
        <h2>{mode === 'create' ? 'Create New Schedule' : 'Edit Schedule'}</h2>
      </div>

      <form onSubmit={handleSubmit} className="form-content">
        {/* Basic Information */}
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className={errors.title ? 'error' : ''}
              placeholder="Enter schedule title"
            />
            {errors.title && <span className="error-message">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="type">Type *</label>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleInputChange}
            >
              <option value="live_stream">Live Stream</option>
              <option value="event">Event</option>
              <option value="meeting">Meeting</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="3"
              placeholder="Enter schedule description (optional)"
            />
          </div>

          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleInputChange}
            >
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Time Information */}
        <div className="form-section">
          <h3>Time & Duration</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="startTime">Start Time *</label>
              <input
                type="datetime-local"
                id="startTime"
                name="startTime"
                value={formData.startTime}
                onChange={handleInputChange}
                className={errors.startTime ? 'error' : ''}
              />
              {errors.startTime && <span className="error-message">{errors.startTime}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="endTime">End Time *</label>
              <input
                type="datetime-local"
                id="endTime"
                name="endTime"
                value={formData.endTime}
                onChange={handleInputChange}
                className={errors.endTime ? 'error' : ''}
              />
              {errors.endTime && <span className="error-message">{errors.endTime}</span>}
            </div>
          </div>

          {getDuration() && (
            <div className="duration-info">
              Duration: {getDuration()}
            </div>
          )}
        </div>

        {/* Talent Selection */}
        <div className="form-section">
          <h3>Talent Assignment *</h3>
          
          <div className="talent-selection">
            {talents.map(talent => (
              <div
                key={talent._id}
                className={`talent-option ${formData.talentIds.includes(talent._id) ? 'selected' : ''}`}
                onClick={() => handleTalentSelection(talent._id)}
              >
                <div className="talent-info">
                  <span className="talent-name">{talent.name}</span>
                  <span className="talent-type">{talent.type}</span>
                </div>
                <div className="talent-checkbox">
                  {formData.talentIds.includes(talent._id) ? '✓' : ''}
                </div>
              </div>
            ))}
          </div>
          
          {errors.talentIds && <span className="error-message">{errors.talentIds}</span>}
        </div>

        {/* Target Metrics */}
        <div className="form-section">
          <h3>Target Metrics</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="expectedViewers">Expected Viewers</label>
              <input
                type="number"
                id="expectedViewers"
                name="targetMetrics.expectedViewers"
                value={formData.targetMetrics.expectedViewers}
                onChange={handleInputChange}
                min="0"
                placeholder="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="targetDiamonds">Target Diamonds</label>
              <input
                type="number"
                id="targetDiamonds"
                name="targetMetrics.targetDiamonds"
                value={formData.targetMetrics.targetDiamonds}
                onChange={handleInputChange}
                min="0"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Conflict Detection */}
        {(checkingConflicts || conflicts.length > 0) && (
          <div className="form-section">
            <h3>Schedule Conflicts</h3>
            
            {checkingConflicts && (
              <div className="checking-conflicts">
                Checking for conflicts...
              </div>
            )}

            {conflicts.length > 0 && (
              <div className="conflicts-list">
                <div className="conflict-warning">
                  ⚠️ The following schedule conflicts were detected:
                </div>
                {conflicts.map(conflict => (
                  <div key={conflict.id} className="conflict-item">
                    <div className="conflict-title">{conflict.title}</div>
                    <div className="conflict-time">
                      {new Date(conflict.startTime).toLocaleString()} - {new Date(conflict.endTime).toLocaleString()}
                    </div>
                    <div className="conflict-talents">
                      Talents: {conflict.talents.map(t => t.name).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {errors.conflicts && <span className="error-message">{errors.conflicts}</span>}
          </div>
        )}

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={onCancel}
            className="cancel-button"
            disabled={loading}
          >
            Cancel
          </button>
          
          <button
            type="submit"
            className="submit-button"
            disabled={loading || checkingConflicts || conflicts.length > 0}
          >
            {loading ? 'Saving...' : mode === 'create' ? 'Create Schedule' : 'Update Schedule'}
          </button>
        </div>

        {errors.submit && (
          <div className="form-error">
            {errors.submit}
          </div>
        )}
      </form>
    </div>
  );
};

export default ScheduleForm;