import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>TikTok Agency Management</h1>
          <div className="user-info">
            <span>Welcome, {user?.username}</span>
            <span className="user-role">({user?.role})</span>
            <button onClick={handleLogout} className="logout-button">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-content">
          <h2>Dashboard</h2>
          <p>Welcome to the TikTok Agency Management System!</p>
          
          <div className="user-details">
            <h3>User Information</h3>
            <div className="info-grid">
              <div className="info-item">
                <label>Username:</label>
                <span>{user?.username}</span>
              </div>
              <div className="info-item">
                <label>Email:</label>
                <span>{user?.email}</span>
              </div>
              <div className="info-item">
                <label>Role:</label>
                <span>{user?.role}</span>
              </div>
              <div className="info-item">
                <label>Status:</label>
                <span className={user?.isActive ? 'active' : 'inactive'}>
                  {user?.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {user?.lastLogin && (
                <div className="info-item">
                  <label>Last Login:</label>
                  <span>{new Date(user.lastLogin).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          <div className="features-preview">
            <h3>Available Features</h3>
            <div className="features-grid">
              <Link to="/talents" className="feature-card">
                <h4>Talent Management</h4>
                <p>Manage individual and group talents</p>
              </Link>
              <div className="feature-card disabled">
                <h4>Attendance Tracking</h4>
                <p>Track talent attendance and working hours</p>
                <span className="coming-soon">Coming Soon</span>
              </div>
              <Link to="/contracts" className="feature-card">
                <h4>Contract Management</h4>
                <p>Manage electronic contracts with talents</p>
              </Link>
              <Link to="/finance" className="feature-card">
                <h4>Financial Management</h4>
                <p>Handle cash, bank, and financial transactions</p>
              </Link>
              <Link to="/payroll" className="feature-card">
                <h4>Payroll System</h4>
                <p>Calculate and process talent salaries</p>
              </Link>
              <Link to="/shu" className="feature-card">
                <h4>SHU Management</h4>
                <p>Manage profit sharing (Sisa Hasil Usaha)</p>
              </Link>
              <Link to="/diamond-tracker" className="feature-card">
                <h4>Diamond Tracker</h4>
                <p>Record and track diamond gifts from live streams</p>
              </Link>
              <Link to="/affiliate-manager" className="feature-card">
                <h4>Affiliate Manager</h4>
                <p>Manage products and track affiliate sales</p>
              </Link>
              <Link to="/revenue-report" className="feature-card">
                <h4>Revenue Reports</h4>
                <p>Comprehensive revenue analytics and insights</p>
              </Link>
              <Link to="/analytics" className="feature-card">
                <h4>Performance Analytics</h4>
                <p>Talent rankings, performance insights, and comparisons</p>
              </Link>
              <Link to="/reports" className="feature-card">
                <h4>Report Dashboard</h4>
                <p>Comprehensive reporting system for all modules</p>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;