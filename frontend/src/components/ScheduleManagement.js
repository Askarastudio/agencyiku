import { useState, useEffect } from 'react';
import ScheduleCalendar from './ScheduleCalendar';
import ScheduleForm from './ScheduleForm';
import ScheduleList from './ScheduleList';
import { scheduleApi } from '../services/scheduleApi';
import { talentApi } from '../services/talentApi';
import { useAuth } from '../context/AuthContext';
import './ScheduleManagement.css';

const ScheduleManagement = () => {
  const [currentView, setCurrentView] = useState('calendar'); // 'calendar', 'list', 'create', 'edit'
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [talents, setTalents] = useState([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [loading, setLoading] = useState(false);

  const { user } = useAuth();
  const canEdit = ['admin', 'manager', 'hr'].includes(user?.role);

  useEffect(() => {
    loadTalents();
    loadUpcomingSchedules();
  }, [refreshTrigger]);

  const loadTalents = async () => {
    try {
      const response = await talentApi.getTalents({ status: 'active', limit: 100 });
      setTalents(response.data);
    } catch (error) {
      console.error('Error loading talents:', error);
    }
  };

  const loadUpcomingSchedules = async () => {
    try {
      const response = await scheduleApi.getUpcomingSchedules({ limit: 5 });
      setUpcomingSchedules(response.data);
    } catch (error) {
      console.error('Error loading upcoming schedules:', error);
    }
  };

  const handleCreateSchedule = () => {
    setSelectedSchedule(null);
    setCurrentView('create');
  };

  const handleEditSchedule = (schedule) => {
    setSelectedSchedule(schedule);
    setCurrentView('edit');
  };

  const handleSaveSchedule = async (scheduleData) => {
    setLoading(true);
    try {
      if (selectedSchedule) {
        await scheduleApi.updateSchedule(selectedSchedule._id, scheduleData);
      } else {
        await scheduleApi.createSchedule(scheduleData);
      }
      setCurrentView('calendar');
      setSelectedSchedule(null);
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error saving schedule:', error);
      throw error; // Let the form handle the error
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSchedule = async (schedule) => {
    if (window.confirm(`Are you sure you want to cancel "${schedule.title}"?`)) {
      try {
        await scheduleApi.deleteSchedule(schedule._id);
        setRefreshTrigger(prev => prev + 1);
      } catch (error) {
        console.error('Error cancelling schedule:', error);
        alert('Error cancelling schedule. Please try again.');
      }
    }
  };

  const handleCancel = () => {
    setCurrentView('calendar');
    setSelectedSchedule(null);
  };

  const handleViewChange = (view) => {
    setCurrentView(view);
    setSelectedSchedule(null);
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'create':
        return (
          <ScheduleForm
            mode="create"
            talents={talents}
            onSave={handleSaveSchedule}
            onCancel={handleCancel}
            loading={loading}
          />
        );
      
      case 'edit':
        return (
          <ScheduleForm
            schedule={selectedSchedule}
            mode="edit"
            talents={talents}
            onSave={handleSaveSchedule}
            onCancel={handleCancel}
            loading={loading}
          />
        );
      
      case 'list':
        return (
          <ScheduleList
            key={refreshTrigger}
            onEditSchedule={canEdit ? handleEditSchedule : null}
            onDeleteSchedule={canEdit ? handleDeleteSchedule : null}
          />
        );
      
      default:
        return (
          <ScheduleCalendar
            key={refreshTrigger}
            talents={talents}
            onEditSchedule={canEdit ? handleEditSchedule : null}
            onDeleteSchedule={canEdit ? handleDeleteSchedule : null}
          />
        );
    }
  };

  return (
    <div className="schedule-management">
      {/* Header */}
      <div className="management-header">
        <div className="header-content">
          <h1>Schedule Management</h1>
          
          {/* Quick Stats */}
          {upcomingSchedules.length > 0 && (
            <div className="upcoming-schedules">
              <h3>Upcoming Schedules</h3>
              <div className="upcoming-list">
                {upcomingSchedules.map(schedule => (
                  <div key={schedule._id} className="upcoming-item">
                    <div className="schedule-title">{schedule.title}</div>
                    <div className="schedule-time">
                      {new Date(schedule.startTime).toLocaleString()}
                    </div>
                    <div className="schedule-talents">
                      {schedule.talentIds.map(talent => talent.name).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="header-actions">
          <div className="view-toggle">
            <button
              onClick={() => handleViewChange('calendar')}
              className={currentView === 'calendar' ? 'active' : ''}
            >
              Calendar
            </button>
            <button
              onClick={() => handleViewChange('list')}
              className={currentView === 'list' ? 'active' : ''}
            >
              List
            </button>
          </div>
          
          {canEdit && (
            <button
              onClick={handleCreateSchedule}
              className="primary-button"
            >
              Create Schedule
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="management-content">
        {renderCurrentView()}
      </div>
    </div>
  );
};

export default ScheduleManagement;