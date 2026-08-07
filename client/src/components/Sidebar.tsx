import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CheckSquare, LayoutDashboard, LogOut } from 'lucide-react';

const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  // Extract initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="sidebar">
      <div className="logo">
        <CheckSquare size={26} color="currentColor" />
        <span>TaskPulse</span>
      </div>

      <nav style={{ flex: 1 }}>
        <ul className="nav-links">
          <li className="nav-item">
            <NavLink 
              to="/dashboard" 
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <LayoutDashboard size={20} />
              <span>Dashboard</span>
            </NavLink>
          </li>
        </ul>
      </nav>

      <div className="user-profile-section">
        <div className="avatar">
          {getInitials(user.name)}
        </div>
        <div className="user-info">
          <div className="user-name" title={user.name}>{user.name}</div>
          <div className="user-role">{user.role}</div>
        </div>
        <button className="btn-logout" onClick={handleLogout} title="Log Out">
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
