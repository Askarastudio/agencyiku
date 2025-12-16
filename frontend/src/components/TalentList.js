import { useState, useEffect } from 'react';
import { talentApi } from '../services/talentApi';
import { useAuth } from '../context/AuthContext';
import './TalentList.css';

const TalentList = ({ onSelectTalent, onEditTalent, onDeleteTalent }) => {
  const [talents, setTalents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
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

  const { user } = useAuth();
  const canEdit = ['admin', 'hr'].includes(user?.role);

  useEffect(() => {
    fetchTalents();
  }, [filters, pagination.page]);

  const fetchTalents = async () => {
    try {
      setLoading(true);
      setError('');
      
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      };

      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (params[key] === '') {
          delete params[key];
        }
      });

      const response = await talentApi.getTalents(params);
      setTalents(response.data);
      setPagination(prev => ({
        ...prev,
        total: response.total,
        pages: response.pagination.pages
      }));
    } catch (error) {
      console.error('Error fetching talents:', error);
      setError(error.response?.data?.error || 'Failed to fetch talents');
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
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchTalents();
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleDelete = async (talent) => {
    if (window.confirm(`Are you sure you want to archive ${talent.name}?`)) {
      try {
        await talentApi.deleteTalent(talent._id);
        fetchTalents(); // Refresh the list
        if (onDeleteTalent) {
          onDeleteTalent(talent);
        }
      } catch (error) {
        console.error('Error deleting talent:', error);
        setError(error.response?.data?.error || 'Failed to archive talent');
      }
    }
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      active: 'status-badge status-active',
      inactive: 'status-badge status-inactive',
      archived: 'status-badge status-archived'
    };
    return <span className={statusClasses[status]}>{status}</span>;
  };

  const getTypeBadge = (type) => {
    const typeClasses = {
      individual: 'type-badge type-individual',
      group: 'type-badge type-group'
    };
    return <span className={typeClasses[type]}>{type}</span>;
  };

  if (loading && talents.length === 0) {
    return <div className="loading">Loading talents...</div>;
  }

  return (
    <div className="talent-list">
      <div className="talent-list-header">
        <h2>Talent Management</h2>
        
        {/* Filters */}
        <div className="filters">
          <form onSubmit={handleSearchSubmit} className="search-form">
            <input
              type="text"
              name="search"
              placeholder="Search talents..."
              value={filters.search}
              onChange={handleFilterChange}
              className="search-input"
            />
            <button type="submit" className="search-button">
              Search
            </button>
          </form>

          <select
            name="type"
            value={filters.type}
            onChange={handleFilterChange}
            className="filter-select"
          >
            <option value="">All Types</option>
            <option value="individual">Individual</option>
            <option value="group">Group</option>
          </select>

          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            className="filter-select"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Talent Table */}
      <div className="talent-table-container">
        <table className="talent-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Status</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Join Date</th>
              <th>Group/Members</th>
              {canEdit && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {talents.map(talent => (
              <tr key={talent._id} onClick={() => onSelectTalent && onSelectTalent(talent)}>
                <td className="talent-name">
                  <strong>{talent.name}</strong>
                </td>
                <td>{getTypeBadge(talent.type)}</td>
                <td>{getStatusBadge(talent.status)}</td>
                <td>{talent.email || '-'}</td>
                <td>{talent.phone || '-'}</td>
                <td>{new Date(talent.joinDate).toLocaleDateString()}</td>
                <td>
                  {talent.type === 'group' ? (
                    <span className="group-info">
                      {talent.groupMembers?.length || 0} members
                    </span>
                  ) : (
                    <span className="parent-group">
                      {talent.parentGroup?.name || 'No group'}
                    </span>
                  )}
                </td>
                {canEdit && (
                  <td className="actions">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditTalent && onEditTalent(talent);
                      }}
                      className="action-button edit-button"
                    >
                      Edit
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(talent);
                      }}
                      className="action-button delete-button"
                    >
                      Archive
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {talents.length === 0 && !loading && (
          <div className="no-data">
            No talents found matching your criteria.
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page === 1}
            className="pagination-button"
          >
            Previous
          </button>
          
          <span className="pagination-info">
            Page {pagination.page} of {pagination.pages} 
            ({pagination.total} total)
          </span>
          
          <button
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page === pagination.pages}
            className="pagination-button"
          >
            Next
          </button>
        </div>
      )}

      {loading && talents.length > 0 && (
        <div className="loading-overlay">Loading...</div>
      )}
    </div>
  );
};

export default TalentList;