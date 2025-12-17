import { useState, useEffect } from 'react';
import { scheduleApi } from '../services/scheduleApi';
import './ScheduleCalendar.css';

const ScheduleCalendar = ({ talents, onEditSchedule, onDeleteSchedule }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('week'); // 'day', 'week', 'month'
  const [schedules, setSchedules] = useState([]);
  const [selectedTalents, setSelectedTalents] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSchedules();
  }, [currentDate, viewMode, selectedTalents]);

  const loadSchedules = async () => {
    setLoading(true);
    try {
      const { startDate, endDate } = getDateRange();
      const params = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      };
      
      if (selectedTalents.length > 0) {
        params.talentIds = selectedTalents;
      }

      const response = await scheduleApi.getCalendarData(params);
      setSchedules(response.data);
    } catch (error) {
      console.error('Error loading schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = () => {
    const start = new Date(currentDate);
    const end = new Date(currentDate);

    switch (viewMode) {
      case 'day':
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        break;
      
      case 'week':
        const dayOfWeek = start.getDay();
        start.setDate(start.getDate() - dayOfWeek);
        start.setHours(0, 0, 0, 0);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        break;
      
      case 'month':
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        end.setMonth(end.getMonth() + 1);
        end.setDate(0);
        end.setHours(23, 59, 59, 999);
        break;
      
      default:
        break;
    }

    return { startDate: start, endDate: end };
  };

  const navigateDate = (direction) => {
    const newDate = new Date(currentDate);
    
    switch (viewMode) {
      case 'day':
        newDate.setDate(newDate.getDate() + direction);
        break;
      case 'week':
        newDate.setDate(newDate.getDate() + (direction * 7));
        break;
      case 'month':
        newDate.setMonth(newDate.getMonth() + direction);
        break;
      default:
        break;
    }
    
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleTalentFilter = (talentId) => {
    setSelectedTalents(prev => {
      if (prev.includes(talentId)) {
        return prev.filter(id => id !== talentId);
      } else {
        return [...prev, talentId];
      }
    });
  };

  const clearTalentFilter = () => {
    setSelectedTalents([]);
  };

  const formatDateHeader = () => {
    const options = { 
      year: 'numeric', 
      month: 'long',
      ...(viewMode === 'day' && { day: 'numeric' })
    };
    
    if (viewMode === 'week') {
      const { startDate, endDate } = getDateRange();
      return `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    
    return currentDate.toLocaleDateString('en-US', options);
  };

  const getSchedulesForTimeSlot = (date, hour) => {
    return schedules.filter(schedule => {
      const scheduleStart = new Date(schedule.start);
      const scheduleEnd = new Date(schedule.end);
      const slotStart = new Date(date);
      slotStart.setHours(hour, 0, 0, 0);
      const slotEnd = new Date(date);
      slotEnd.setHours(hour + 1, 0, 0, 0);

      return (
        (scheduleStart >= slotStart && scheduleStart < slotEnd) ||
        (scheduleEnd > slotStart && scheduleEnd <= slotEnd) ||
        (scheduleStart <= slotStart && scheduleEnd >= slotEnd)
      );
    });
  };

  const renderDayView = () => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    
    return (
      <div className="day-view">
        <div className="time-column">
          {hours.map(hour => (
            <div key={hour} className="time-slot">
              {hour.toString().padStart(2, '0')}:00
            </div>
          ))}
        </div>
        <div className="day-column">
          <div className="day-header">
            {currentDate.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric' })}
          </div>
          {hours.map(hour => {
            const daySchedules = getSchedulesForTimeSlot(currentDate, hour);
            return (
              <div key={hour} className="hour-slot">
                {daySchedules.map(schedule => (
                  <ScheduleItem
                    key={schedule.id}
                    schedule={schedule}
                    onEdit={onEditSchedule}
                    onDelete={onDeleteSchedule}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderWeekView = () => {
    const { startDate } = getDateRange();
    const days = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(startDate);
      day.setDate(startDate.getDate() + i);
      return day;
    });
    const hours = Array.from({ length: 24 }, (_, i) => i);

    return (
      <div className="week-view">
        <div className="time-column">
          <div className="time-header"></div>
          {hours.map(hour => (
            <div key={hour} className="time-slot">
              {hour.toString().padStart(2, '0')}:00
            </div>
          ))}
        </div>
        {days.map(day => (
          <div key={day.toDateString()} className="day-column">
            <div className="day-header">
              <div className="day-name">{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
              <div className="day-number">{day.getDate()}</div>
            </div>
            {hours.map(hour => {
              const daySchedules = getSchedulesForTimeSlot(day, hour);
              return (
                <div key={hour} className="hour-slot">
                  {daySchedules.map(schedule => (
                    <ScheduleItem
                      key={schedule.id}
                      schedule={schedule}
                      onEdit={onEditSchedule}
                      onDelete={onDeleteSchedule}
                      compact
                    />
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  const renderMonthView = () => {
    const { startDate, endDate } = getDateRange();
    const firstDay = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    const lastDay = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
    
    // Get first day of calendar (might be from previous month)
    const calendarStart = new Date(firstDay);
    calendarStart.setDate(calendarStart.getDate() - firstDay.getDay());
    
    // Get last day of calendar (might be from next month)
    const calendarEnd = new Date(lastDay);
    calendarEnd.setDate(calendarEnd.getDate() + (6 - lastDay.getDay()));
    
    const days = [];
    const current = new Date(calendarStart);
    
    while (current <= calendarEnd) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return (
      <div className="month-view">
        <div className="month-header">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="day-name">{day}</div>
          ))}
        </div>
        <div className="month-grid">
          {days.map(day => {
            const daySchedules = schedules.filter(schedule => {
              const scheduleDate = new Date(schedule.start);
              return scheduleDate.toDateString() === day.toDateString();
            });
            
            const isCurrentMonth = day.getMonth() === currentDate.getMonth();
            const isToday = day.toDateString() === new Date().toDateString();
            
            return (
              <div 
                key={day.toDateString()} 
                className={`month-day ${!isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`}
              >
                <div className="day-number">{day.getDate()}</div>
                <div className="day-schedules">
                  {daySchedules.slice(0, 3).map(schedule => (
                    <div 
                      key={schedule.id} 
                      className={`schedule-dot ${schedule.type}`}
                      title={`${schedule.title} - ${schedule.talents.map(t => t.name).join(', ')}`}
                      onClick={() => onEditSchedule && onEditSchedule(schedule)}
                    >
                      {schedule.title}
                    </div>
                  ))}
                  {daySchedules.length > 3 && (
                    <div className="more-schedules">+{daySchedules.length - 3} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="schedule-calendar">
      {/* Calendar Controls */}
      <div className="calendar-controls">
        <div className="navigation">
          <button onClick={() => navigateDate(-1)} className="nav-button">
            &#8249;
          </button>
          <button onClick={goToToday} className="today-button">
            Today
          </button>
          <button onClick={() => navigateDate(1)} className="nav-button">
            &#8250;
          </button>
          <h2 className="date-header">{formatDateHeader()}</h2>
        </div>

        <div className="view-controls">
          <div className="view-mode">
            {['day', 'week', 'month'].map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={viewMode === mode ? 'active' : ''}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Talent Filter */}
      <div className="talent-filter">
        <div className="filter-header">
          <span>Filter by Talent:</span>
          {selectedTalents.length > 0 && (
            <button onClick={clearTalentFilter} className="clear-filter">
              Clear All
            </button>
          )}
        </div>
        <div className="talent-chips">
          {talents.map(talent => (
            <button
              key={talent._id}
              onClick={() => handleTalentFilter(talent._id)}
              className={`talent-chip ${selectedTalents.includes(talent._id) ? 'selected' : ''}`}
            >
              {talent.name}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Content */}
      <div className="calendar-content">
        {loading ? (
          <div className="loading">Loading schedules...</div>
        ) : (
          <>
            {viewMode === 'day' && renderDayView()}
            {viewMode === 'week' && renderWeekView()}
            {viewMode === 'month' && renderMonthView()}
          </>
        )}
      </div>
    </div>
  );
};

// Schedule Item Component
const ScheduleItem = ({ schedule, onEdit, onDelete, compact = false }) => {
  const startTime = new Date(schedule.start);
  const endTime = new Date(schedule.end);
  
  const handleEdit = (e) => {
    e.stopPropagation();
    onEdit && onEdit(schedule);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    onDelete && onDelete(schedule);
  };

  return (
    <div className={`schedule-item ${schedule.type} ${schedule.status} ${compact ? 'compact' : ''}`}>
      <div className="schedule-header">
        <span className="schedule-title">{schedule.title}</span>
        <div className="schedule-actions">
          {onEdit && (
            <button onClick={handleEdit} className="edit-btn" title="Edit">
              ✏️
            </button>
          )}
          {onDelete && (
            <button onClick={handleDelete} className="delete-btn" title="Cancel">
              ❌
            </button>
          )}
        </div>
      </div>
      
      {!compact && (
        <>
          <div className="schedule-time">
            {startTime.toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })} - {endTime.toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </div>
          
          <div className="schedule-talents">
            {schedule.talents.map(talent => talent.name).join(', ')}
          </div>
          
          {schedule.description && (
            <div className="schedule-description">{schedule.description}</div>
          )}
        </>
      )}
    </div>
  );
};

export default ScheduleCalendar;