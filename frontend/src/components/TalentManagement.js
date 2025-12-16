import { useState, useEffect } from 'react';
import TalentList from './TalentList';
import TalentForm from './TalentForm';
import TalentDetail from './TalentDetail';
import { talentApi } from '../services/talentApi';
import { useAuth } from '../context/AuthContext';
import './TalentManagement.css';

const TalentManagement = () => {
  const [currentView, setCurrentView] = useState('list'); // 'list', 'create', 'edit', 'detail'
  const [selectedTalent, setSelectedTalent] = useState(null);
  const [stats, setStats] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const { user } = useAuth();
  const canEdit = ['admin', 'hr'].includes(user?.role);

  useEffect(() => {
    loadStats();
  }, [refreshTrigger]);

  const loadStats = async () => {
    try {
      const response = await talentApi.getTalentStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleSelectTalent = (talent) => {
    setSelectedTalent(talent);
    setCurrentView('detail');
  };

  const handleEditTalent = (talent) => {
    setSelectedTalent(talent);
    setCurrentView('edit');
  };

  const handleCreateTalent = () => {
    setSelectedTalent(null);
    setCurrentView('create');
  };

  const handleSaveTalent = (savedTalent) => {
    setCurrentView('list');
    setSelectedTalent(null);
    setRefreshTrigger(prev => prev + 1); // Trigger refresh
  };

  const handleDeleteTalent = (deletedTalent) => {
    setRefreshTrigger(prev => prev + 1); // Trigger refresh
  };

  const handleCancel = () => {
    setCurrentView('list');
    setSelectedTalent(null);
  };

  const handleBackToList = () => {
    setCurrentView('list');
    setSelectedTalent(null);
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'create':
        return (
          <TalentForm
            mode="create"
            onSave={handleSaveTalent}
            onCancel={handleCancel}
          />
        );
      
      case 'edit':
        return (
          <TalentForm
            talent={selectedTalent}
            mode="edit"
            onSave={handleSaveTalent}
            onCancel={handleCancel}
          />
        );
      
      case 'detail':
        return (
          <TalentDetail
            talent={selectedTalent}
            onEdit={canEdit ? handleEditTalent : null}
            onBack={handleBackToList}
          />
        );
      
      default:
        return (
          <TalentList
            key={refreshTrigger} // Force re-render when refreshTrigger changes
            onSelectTalent={handleSelectTalent}
            onEditTalent={canEdit ? handleEditTalent : null}
            onDeleteTalent={handleDeleteTalent}
          />
        );
    }
  };

  return (
    <div className="talent-management">
      {/* Header with stats and actions */}
      {currentView === 'list' && (
        <div className="management-header">
          <div className="header-content">
            <h1>Talent Management</h1>
            
            {/* Stats Cards */}
            {stats && (
              <div className="stats-cards">
                <div className="stat-card">
                  <div className="stat-number">{stats.totalTalents}</div>
                  <div className="stat-label">Total Talents</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{stats.activeTalents}</div>
                  <div className="stat-label">Active</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{stats.individualTalents}</div>
                  <div className="stat-label">Individuals</div>
                </div>
                <div className="stat-card">
                  <div className="stat-number">{stats.groupTalents}</div>
                  <div className="stat-label">Groups</div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {canEdit && (
            <div className="header-actions">
              <button
                onClick={handleCreateTalent}
                className="primary-button"
              >
                Add New Talent
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="management-content">
        {renderCurrentView()}
      </div>
    </div>
  );
};

export default TalentManagement;