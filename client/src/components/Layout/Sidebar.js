import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Receipt, Bell, Users, Settings, LogOut,
  ChevronLeft, ChevronRight, CreditCard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/helpers';
import api from '../../utils/api';

const Sidebar = ({ isOpen, onToggle }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const { data } = await api.get('/notifications?limit=1');
        setUnreadCount(data.unreadCount || 0);
      } catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const mainNav = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/bills', icon: Receipt, label: 'Bills' },
    {
      to: '/notifications',
      icon: Bell,
      label: 'Notifications',
      badge: unreadCount > 0 ? unreadCount : null
    },
  ];

  const adminNav = user?.role === 'admin' ? [
    { to: '/users', icon: Users, label: 'Users' },
  ] : [];

  const bottomNav = [
    { to: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className={`sidebar ${!isOpen ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-icon">💳</div>
          {isOpen && (
            <div className="logo-text">
              <h1>Cyno BillTracker</h1>
              <span>For Due Date Handling</span>
            </div>
          )}
        </div>
        <button className="sidebar-toggle" onClick={onToggle} title={isOpen ? 'Collapse' : 'Expand'}>
          {isOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main</div>
        {mainNav.map(({ to, icon: Icon, label, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            title={!isOpen ? label : ''}
          >
            <span className="nav-icon"><Icon size={18} /></span>
            {isOpen && <span className="nav-label">{label}</span>}
            {isOpen && badge && <span className="nav-badge">{badge > 99 ? '99+' : badge}</span>}
            {!isOpen && badge && (
              <span className="nav-badge" style={{ position: 'absolute', top: 4, right: 4, minWidth: 14, height: 14, fontSize: 9 }}>
                {badge > 9 ? '9+' : badge}
              </span>
            )}
          </NavLink>
        ))}

        {adminNav.length > 0 && (
          <>
            <div className="nav-section-label">Admin</div>
            {adminNav.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                title={!isOpen ? label : ''}
              >
                <span className="nav-icon"><Icon size={18} /></span>
                {isOpen && <span className="nav-label">{label}</span>}
              </NavLink>
            ))}
          </>
        )}

        <div className="nav-section-label">Account</div>
        {bottomNav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            title={!isOpen ? label : ''}
          >
            <span className="nav-icon"><Icon size={18} /></span>
            {isOpen && <span className="nav-label">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card" onClick={handleLogout} title="Logout">
          <div className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>
            {getInitials(user?.name)}
          </div>
          {isOpen && (
            <>
              <div className="user-info">
                <div className="user-name">{user?.name}</div>
                <div className="user-role">{user?.role}</div>
              </div>
              <LogOut size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            </>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
