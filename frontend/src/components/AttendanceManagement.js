import React, { useState } from 'react';
import AttendanceTracker from './AttendanceTracker';
import AttendanceReport from './AttendanceReport';
import AbsenceManager from './AbsenceManager';
import './AttendanceManagement.css';

const AttendanceManagement = () => {
  const [activeTab, setActiveTab] = useState('tracker');

  const tabs = [
    { id: 'tracker', label: 'Attendance Tracker', icon: '⏰' },
    { id: 'report', label: 'Reports', icon: '📊' },
    { id: 'absence', label: 'Absence Management', icon: '📝' }
  ];

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'tracker':
        return <AttendanceTracker />;
      case 'report':
        return <AttendanceReport />;
      case 'absence':
        return <AbsenceManager />;
      default:
        return <AttendanceTracker />;
    }
  };

  return (
    <div className="attendance-management">
      <div className="management-header">
        <h1>Attendance Management</h1>
        <p>Manage talent attendance, track working hours, and generate reports</p>
      </div>

      <div className="tab-navigation">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="tab-content">
        {renderActiveTab()}
      </div>
    </div>
  );
};

export default AttendanceManagement;