import React, { useState } from 'react';
import { User, Bell, Lock, Save, Loader, CheckCircle, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import './Settings.css';

const Settings = () => {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || ''
  });

  const [notifForm, setNotifForm] = useState({
    email: user?.notificationPreferences?.email ?? true,
    daysBeforeDue: user?.notificationPreferences?.daysBeforeDue ?? 7,
    reminderFrequency: user?.notificationPreferences?.reminderFrequency ?? 'weekly'
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/me', { name: profileForm.name });
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const saveNotifications = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/me', { notificationPreferences: notifForm });
      updateUser(data.user);
      toast.success('Notification preferences saved!');
    } catch (err) {
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('New passwords do not match');
    }
    setSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'profile', icon: User, label: 'Profile' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'security', icon: Lock, label: 'Security' }
  ];

  return (
    <div className="page-container settings-page">
      <div className="settings-layout">
        {/* Sidebar Tabs */}
        <div className="settings-sidebar card">
          <div className="settings-user-preview">
            <div className="avatar" style={{ width: 52, height: 52, fontSize: 20 }}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 15, margin: 0, color: 'var(--text-primary)' }}>{user?.name}</p>
              <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>{user?.email}</p>
              <span className={`badge ${user?.role === 'admin' ? 'badge-paid' : 'badge-pending'}`} style={{ marginTop: 6, display: 'inline-flex' }}>
                {user?.role}
              </span>
            </div>
          </div>

          <div className="divider" />

          <nav className="settings-nav">
            {tabs.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                className={`settings-nav-item ${activeTab === id ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="settings-content">
          {/* Profile */}
          {activeTab === 'profile' && (
            <div className="card">
              <h3 style={{ margin: '0 0 24px', fontSize: 18, fontWeight: 700 }}>Profile Settings</h3>
              <form onSubmit={saveProfile}>
                <div className="form-group">
                  <label className="label">Full Name</label>
                  <input
                    className="input"
                    value={profileForm.name}
                    onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="Your name"
                  />
                </div>
                <div className="form-group">
                  <label className="label">Email Address</label>
                  <input className="input" value={user?.email} disabled style={{ opacity: 0.5 }} />
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                    Contact admin to change your email address
                  </p>
                </div>
                <div className="form-group">
                  <label className="label">Account Role</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'var(--bg-surface)', borderRadius: 10, border: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 14, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{user?.role}</span>
                    {user?.role === 'admin' && (
                      <span style={{ marginLeft: 'auto', fontSize: 12, color: '#10b981' }}>Full access</span>
                    )}
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <Loader size={16} className="spin-icon" /> : <Save size={16} />}
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            </div>
          )}

          {/* Notifications */}
          {activeTab === 'notifications' && (
            <div className="card">
              <h3 style={{ margin: '0 0 24px', fontSize: 18, fontWeight: 700 }}>Notification Preferences</h3>
              <form onSubmit={saveNotifications}>
                <div className="settings-toggle-row">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <Mail size={16} style={{ color: 'var(--accent-indigo)' }} />
                      <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>Email Notifications</strong>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                      Receive email alerts for upcoming and overdue bills
                    </p>
                  </div>
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={notifForm.email}
                      onChange={e => setNotifForm(p => ({ ...p, email: e.target.checked }))}
                    />
                    <span className="toggle-slider" />
                  </label>
                </div>

                <div className="divider" />

                <div className="form-group">
                  <label className="label">Notify me __ days before due</label>
                  <select className="input" value={notifForm.daysBeforeDue}
                    onChange={e => setNotifForm(p => ({ ...p, daysBeforeDue: parseInt(e.target.value) }))}>
                    <option value={1}>1 day before</option>
                    <option value={3}>3 days before</option>
                    <option value={7}>7 days before</option>
                    <option value={14}>14 days before</option>
                    <option value={30}>30 days before</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="label">Reminder Frequency</label>
                  <select className="input" value={notifForm.reminderFrequency}
                    onChange={e => setNotifForm(p => ({ ...p, reminderFrequency: e.target.value }))}>
                    <option value="daily">Daily reminders</option>
                    <option value="weekly">Weekly reminders</option>
                    <option value="onlyOnDueDay">Only on due day</option>
                  </select>
                </div>

                <div className="settings-info-box">
                  <CheckCircle size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                    Automated notifications run daily at 8:00 AM. You'll receive alerts for bills assigned to you.
                  </p>
                </div>

                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <Loader size={16} className="spin-icon" /> : <Save size={16} />}
                  {saving ? 'Saving...' : 'Save Preferences'}
                </button>
              </form>
            </div>
          )}

          {/* Security */}
          {activeTab === 'security' && (
            <div className="card">
              <h3 style={{ margin: '0 0 24px', fontSize: 18, fontWeight: 700 }}>Change Password</h3>
              <form onSubmit={savePassword}>
                <div className="form-group">
                  <label className="label">Current Password</label>
                  <input className="input" type="password" placeholder="••••••••" value={passwordForm.currentPassword}
                    onChange={e => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="label">New Password</label>
                  <input className="input" type="password" placeholder="Min. 6 characters" value={passwordForm.newPassword}
                    onChange={e => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="label">Confirm New Password</label>
                  <input className="input" type="password" placeholder="Repeat new password" value={passwordForm.confirmPassword}
                    onChange={e => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} />
                </div>

                {passwordForm.newPassword && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ height: 4, background: 'var(--bg-surface)', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%',
                        borderRadius: 2,
                        width: passwordForm.newPassword.length >= 12 ? '100%' : passwordForm.newPassword.length >= 8 ? '66%' : '33%',
                        background: passwordForm.newPassword.length >= 12 ? '#10b981' : passwordForm.newPassword.length >= 8 ? '#f59e0b' : '#ef4444',
                        transition: 'all 0.3s'
                      }} />
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      Password strength: {passwordForm.newPassword.length >= 12 ? 'Strong' : passwordForm.newPassword.length >= 8 ? 'Medium' : 'Weak'}
                    </p>
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={saving || !passwordForm.currentPassword || !passwordForm.newPassword}>
                  {saving ? <Loader size={16} className="spin-icon" /> : <Lock size={16} />}
                  {saving ? 'Changing...' : 'Change Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
