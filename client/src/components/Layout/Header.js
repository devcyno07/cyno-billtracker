import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Bell, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const routeTitles = {
  '/dashboard': 'Dashboard',
  '/bills': 'Bills & Invoices',
  '/notifications': 'Notifications',
  '/users': 'User Management',
  '/settings': 'Settings'
};

const Header = ({ onMenuToggle }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const getTitle = () => {
    const path = '/' + location.pathname.split('/')[1];
    return routeTitles[path] || 'Cyno BillTracker';
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <header className="header">
      <button className="header-menu-btn" onClick={onMenuToggle}>
        <Menu size={20} />
      </button>
      
      <div className="header-title">
        <span>{getTitle()}</span>
        <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 400, marginLeft: 8 }}>
          {greeting()}, {user?.name?.split(' ')[0]}
        </span>
      </div>

      <div className="header-actions">
        <button
          className="header-icon-btn"
          onClick={() => navigate('/notifications')}
          title="Notifications"
        >
          <Bell size={20} />
          <span className="notif-dot" />
        </button>
      </div>
    </header>
  );
};

export default Header;
