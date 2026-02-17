import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, ArrowRight, AlertTriangle, Clock, CheckCircle2, Info } from 'lucide-react';
import api from '../utils/api';
import { formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';
import './Notifications.css';

const typeConfig = {
  due_reminder: { icon: Clock, color: '#f59e0b', bg: 'rgba(245,158,11,0.15)', label: 'Due Reminder' },
  overdue_alert: { icon: AlertTriangle, color: '#ef4444', bg: 'rgba(239,68,68,0.15)', label: 'Overdue' },
  payment_confirmed: { icon: CheckCircle2, color: '#10b981', bg: 'rgba(16,185,129,0.15)', label: 'Paid' },
  bill_assigned: { icon: Bell, color: '#6366f1', bg: 'rgba(99,102,241,0.15)', label: 'Assigned' },
  system: { icon: Info, color: '#06b6d4', bg: 'rgba(6,182,212,0.15)', label: 'System' }
};

const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All marked as read');
    } catch {}
  };

  const deleteNotif = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch {}
  };

  const clearAll = async () => {
    if (!window.confirm('Clear all notifications?')) return;
    try {
      await api.delete('/notifications');
      setNotifications([]);
      setUnreadCount(0);
      toast.success('All notifications cleared');
    } catch {}
  };

  const filtered = filter === 'unread'
    ? notifications.filter(n => !n.isRead)
    : notifications;

  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };

  return (
    <div className="page-container notifications-page">
      <div className="notifications-header">
        <div>
          <h2 className="bills-title">Notifications</h2>
          <p className="bills-subtitle">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'} • {notifications.length} total
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {unreadCount > 0 && (
            <button className="btn btn-secondary btn-sm" onClick={markAllRead}>
              <CheckCheck size={16} /> Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button className="btn btn-danger btn-sm" onClick={clearAll}>
              <Trash2 size={16} /> Clear all
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="notif-tabs">
        {['all', 'unread'].map(tab => (
          <button
            key={tab}
            className={`notif-tab ${filter === tab ? 'active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === 'unread' && unreadCount > 0 && (
              <span className="nav-badge" style={{ background: '#ef4444', marginLeft: 6 }}>{unreadCount}</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton-card" style={{ height: 88 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state card" style={{ padding: 60 }}>
          <Bell size={48} />
          <p>{filter === 'unread' ? 'No unread notifications' : 'No notifications'}</p>
          <span>You're all caught up!</span>
        </div>
      ) : (
        <div className="notifications-list">
          {filtered
            .sort((a, b) => {
              const pDiff = (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
              if (pDiff !== 0) return pDiff;
              return new Date(b.createdAt) - new Date(a.createdAt);
            })
            .map(notif => {
              const config = typeConfig[notif.type] || typeConfig.system;
              const Icon = config.icon;

              return (
                <div
                  key={notif._id}
                  className={`notification-item ${!notif.isRead ? 'unread' : ''} priority-${notif.priority}`}
                  onClick={() => {
                    if (!notif.isRead) markAsRead(notif._id);
                    if (notif.bill) navigate(`/bills/${notif.bill._id || notif.bill}`);
                  }}
                >
                  <div className="notif-icon-wrap" style={{ background: config.bg }}>
                    <Icon size={18} style={{ color: config.color }} />
                  </div>

                  <div className="notif-body">
                    <div className="notif-header-row">
                      <p className="notif-title">{notif.title}</p>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                        {!notif.isRead && <span className="unread-dot" />}
                        <span className={`badge badge-${notif.type === 'overdue_alert' ? 'overdue' : notif.type === 'payment_confirmed' ? 'paid' : 'pending'}`} style={{ fontSize: 10, padding: '2px 7px' }}>
                          {config.label}
                        </span>
                      </div>
                    </div>
                    <p className="notif-message">{notif.message}</p>
                    <div className="notif-footer">
                      <span className="notif-time">{formatDate(notif.createdAt)}</span>
                      {notif.metadata?.amount && (
                        <span className="notif-amount">${notif.metadata.amount}</span>
                      )}
                      {notif.bill && (
                        <button className="notif-view-btn" onClick={e => { e.stopPropagation(); navigate(`/bills/${notif.bill._id || notif.bill}`); }}>
                          View Bill <ArrowRight size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    className="notif-delete-btn"
                    onClick={e => { e.stopPropagation(); deleteNotif(notif._id); }}
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
