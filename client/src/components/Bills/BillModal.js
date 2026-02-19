import React, { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, File, Loader, Bell, Clock, Calendar as CalendarIcon } from 'lucide-react';
import api from '../../utils/api';
import { CATEGORIES, BILLING_CYCLES, CURRENCIES, formatFileSize } from '../../utils/helpers';
import toast from 'react-hot-toast';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#f97316', '#14b8a6', '#84cc16'];

const REMINDER_DAY_PRESETS = [
  { label: 'Same day only', days: [0] },
  { label: '1 day before', days: [1] },
  { label: '1, 3 days before', days: [1, 3] },
  { label: '1, 3, 7 days before', days: [1, 3, 7] },
  { label: '1, 3, 7, 14 days before', days: [1, 3, 7, 14] },
  { label: 'Custom', days: [] }
];

const BillModal = ({ bill, onClose, onSuccess }) => {
  const [form, setForm] = useState({
    title: '', platform: '', category: 'subscription',
    amount: '', currency: 'USD', dueDate: '',
    billingCycle: 'monthly', description: '',
    color: '#6366f1', isRecurring: false, autoRenew: false,
    assignedUsers: [],
    reminderSettings: {
      enabled: true,
      reminderDays: [1, 3, 7, 14],
      reminderTime: '08:00',
      remindOnDueDate: true,
      sendOverdueReminders: true,
      overdueReminderFrequency: 24
    }
  });
  const [files, setFiles] = useState([]);
  const [users, setUsers] = useState([]);
  const [showUsersDropdown, setShowUsersDropdown] = useState(false);
  const [showReminderSettings, setShowReminderSettings] = useState(false);
  const [reminderPreset, setReminderPreset] = useState('1, 3, 7, 14 days before');
  const [customDays, setCustomDays] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (bill) {
      const reminderDays = bill.reminderSettings?.reminderDays || [1, 3, 7, 14];
      const preset = REMINDER_DAY_PRESETS.find(p => 
        JSON.stringify(p.days) === JSON.stringify(reminderDays)
      );

      setForm({
        title: bill.title || '',
        platform: bill.platform || '',
        category: bill.category || 'subscription',
        amount: bill.amount || '',
        currency: bill.currency || 'USD',
        dueDate: bill.dueDate ? new Date(bill.dueDate).toISOString().split('T')[0] : '',
        billingCycle: bill.billingCycle || 'monthly',
        description: bill.description || '',
        color: bill.color || '#6366f1',
        isRecurring: bill.isRecurring || false,
        autoRenew: bill.autoRenew || false,
        assignedUsers: bill.assignedUsers?.map(u => u._id || u) || [],
        reminderSettings: {
          enabled: bill.reminderSettings?.enabled !== false,
          reminderDays,
          reminderTime: bill.reminderSettings?.reminderTime || '08:00',
          remindOnDueDate: bill.reminderSettings?.remindOnDueDate !== false,
          sendOverdueReminders: bill.reminderSettings?.sendOverdueReminders !== false,
          overdueReminderFrequency: bill.reminderSettings?.overdueReminderFrequency || 24
        }
      });

      if (preset) {
        setReminderPreset(preset.label);
      } else {
        setReminderPreset('Custom');
        setCustomDays(reminderDays.join(', '));
      }
    }

    const fetchUsers = async () => {
      try {
        const { data } = await api.get('/users');
        setUsers(data.users);
      } catch {}
    };
    fetchUsers();
  }, [bill]);

  const onDrop = useCallback((accepted) => {
    setFiles(prev => [...prev, ...accepted]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'], 'application/pdf': ['.pdf'] },
    maxFiles: 5,
    maxSize: 10 * 1024 * 1024
  });

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const toggleUser = (userId) => {
    setForm(prev => ({
      ...prev,
      assignedUsers: prev.assignedUsers.includes(userId)
        ? prev.assignedUsers.filter(id => id !== userId)
        : [...prev.assignedUsers, userId]
    }));
  };

  const handleReminderPresetChange = (presetLabel) => {
    setReminderPreset(presetLabel);
    const preset = REMINDER_DAY_PRESETS.find(p => p.label === presetLabel);
    if (preset && preset.days.length > 0) {
      setForm(prev => ({
        ...prev,
        reminderSettings: {
          ...prev.reminderSettings,
          reminderDays: preset.days
        }
      }));
    }
  };

  const handleCustomDaysChange = (value) => {
    setCustomDays(value);
    const days = value.split(',')
      .map(d => parseInt(d.trim()))
      .filter(d => !isNaN(d) && d >= 0 && d <= 90)
      .sort((a, b) => a - b);
    
    if (days.length > 0) {
      setForm(prev => ({
        ...prev,
        reminderSettings: {
          ...prev.reminderSettings,
          reminderDays: days
        }
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.platform || !form.amount || !form.dueDate) {
      return toast.error('Please fill in all required fields');
    }

    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (key === 'assignedUsers' || key === 'reminderSettings') {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value);
        }
      });
      files.forEach(file => formData.append('invoices', file));

      if (bill) {
        await api.put(`/bills/${bill._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Bill updated successfully!');
      } else {
        await api.post('/bills', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Bill created & notifications sent!');
      }
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save bill');
    } finally {
      setLoading(false);
    }
  };

  const selectedUsers = users.filter(u => form.assignedUsers.includes(u._id));

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 700 }}>
        <div className="modal-header">
          <h2>{bill ? 'Edit Bill' : '+ New Bill'}</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid-2">
              <div className="form-group">
                <label className="label">Bill Title *</label>
                <input className="input" placeholder="e.g. Netflix Premium" value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="label">Platform / Service *</label>
                <input className="input" placeholder="e.g. Netflix" value={form.platform}
                  onChange={e => setForm(p => ({ ...p, platform: e.target.value }))} required />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="label">Amount *</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select className="input" style={{ width: 90, flexShrink: 0 }} value={form.currency}
                    onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}>
                    {CURRENCIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <input className="input" type="number" step="0.01" min="0" placeholder="0.00"
                    value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} required />
                </div>
              </div>
              <div className="form-group">
                <label className="label">Due Date *</label>
                <input className="input" type="date" value={form.dueDate}
                  onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} required />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="label">Category</label>
                <select className="input" value={form.category}
                  onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Billing Cycle</label>
                <select className="input" value={form.billingCycle}
                  onChange={e => setForm(p => ({ ...p, billingCycle: e.target.value }))}>
                  {BILLING_CYCLES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="label">Description</label>
              <textarea className="input" rows={2} placeholder="Optional notes..."
                value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                style={{ resize: 'vertical' }} />
            </div>

            <div className="form-group">
              <label className="label">Accent Color</label>
              <div className="color-picker-row">
                {COLORS.map(color => (
                  <div key={color} className={`color-swatch ${form.color === color ? 'selected' : ''}`}
                    style={{ background: color }} onClick={() => setForm(p => ({ ...p, color }))} />
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="label">Assign Users</label>
              <div style={{ position: 'relative' }}>
                <div className="users-multiselect" onClick={() => setShowUsersDropdown(!showUsersDropdown)}>
                  {selectedUsers.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>Select users to notify...</span>}
                  {selectedUsers.map(u => (
                    <div key={u._id} className="user-chip">
                      <span>{u.name}</span>
                      <button type="button" onClick={e => { e.stopPropagation(); toggleUser(u._id); }}>
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
                {showUsersDropdown && (
                  <div className="users-dropdown">
                    {users.map(u => (
                      <div key={u._id} className={`user-option ${form.assignedUsers.includes(u._id) ? 'selected' : ''}`}
                        onClick={() => toggleUser(u._id)}>
                        <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.email}</div>
                        </div>
                        {form.assignedUsers.includes(u._id) && (
                          <span style={{ marginLeft: 'auto', color: '#10b981' }}>✓</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ═══ REMINDER SETTINGS SECTION ═══ */}
            <div className="form-group" style={{ 
              background: 'var(--bg-surface)', 
              padding: 16, 
              borderRadius: 12,
              border: '1px solid var(--border)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Bell size={16} style={{ color: 'var(--accent-indigo)' }} />
                  <label className="label" style={{ margin: 0, cursor: 'pointer' }} 
                    onClick={() => setShowReminderSettings(!showReminderSettings)}>
                    Reminder Settings
                  </label>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={form.reminderSettings.enabled}
                    onChange={e => setForm(p => ({ 
                      ...p, 
                      reminderSettings: { ...p.reminderSettings, enabled: e.target.checked } 
                    }))} />
                  Enable
                </label>
              </div>

              {form.reminderSettings.enabled && (
                <>
                  <button 
                    type="button"
                    onClick={() => setShowReminderSettings(!showReminderSettings)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      color: 'var(--text-secondary)',
                      fontSize: 13,
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span>
                      {form.reminderSettings.reminderDays.length > 0 
                        ? `Remind ${form.reminderSettings.reminderDays.join(', ')} day(s) before • ${form.reminderSettings.reminderTime}`
                        : 'Configure reminder schedule'
                      }
                    </span>
                    <span style={{ transform: showReminderSettings ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>▼</span>
                  </button>

                  {showReminderSettings && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div>
                        <label className="label" style={{ fontSize: 12, marginBottom: 6 }}>Reminder Schedule</label>
                        <select 
                          className="input" 
                          value={reminderPreset}
                          onChange={e => handleReminderPresetChange(e.target.value)}
                          style={{ fontSize: 13 }}
                        >
                          {REMINDER_DAY_PRESETS.map(preset => (
                            <option key={preset.label} value={preset.label}>{preset.label}</option>
                          ))}
                        </select>
                      </div>

                      {reminderPreset === 'Custom' && (
                        <div>
                          <label className="label" style={{ fontSize: 12, marginBottom: 6 }}>
                            Days before due date (comma-separated, e.g., "1, 3, 7")
                          </label>
                          <input 
                            className="input" 
                            placeholder="e.g. 1, 3, 7, 14"
                            value={customDays}
                            onChange={e => handleCustomDaysChange(e.target.value)}
                            style={{ fontSize: 13 }}
                          />
                        </div>
                      )}

                      <div>
                        <label className="label" style={{ fontSize: 12, marginBottom: 6 }}>
                          <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                          Reminder Time (24-hour format)
                        </label>
                        <input 
                          className="input" 
                          type="time"
                          value={form.reminderSettings.reminderTime}
                          onChange={e => setForm(p => ({
                            ...p,
                            reminderSettings: { ...p.reminderSettings, reminderTime: e.target.value }
                          }))}
                          style={{ fontSize: 13 }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                          <input type="checkbox" checked={form.reminderSettings.remindOnDueDate}
                            onChange={e => setForm(p => ({ 
                              ...p, 
                              reminderSettings: { ...p.reminderSettings, remindOnDueDate: e.target.checked } 
                            }))} />
                          <CalendarIcon size={13} />
                          Remind on due date
                        </label>

                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                          <input type="checkbox" checked={form.reminderSettings.sendOverdueReminders}
                            onChange={e => setForm(p => ({ 
                              ...p, 
                              reminderSettings: { ...p.reminderSettings, sendOverdueReminders: e.target.checked } 
                            }))} />
                          Send overdue reminders
                        </label>
                      </div>

                      {form.reminderSettings.sendOverdueReminders && (
                        <div>
                          <label className="label" style={{ fontSize: 12, marginBottom: 6 }}>
                            Overdue reminder frequency (hours)
                          </label>
                          <select 
                            className="input"
                            value={form.reminderSettings.overdueReminderFrequency}
                            onChange={e => setForm(p => ({
                              ...p,
                              reminderSettings: { ...p.reminderSettings, overdueReminderFrequency: parseInt(e.target.value) }
                            }))}
                            style={{ fontSize: 13 }}
                          >
                            <option value={6}>Every 6 hours</option>
                            <option value={12}>Every 12 hours</option>
                            <option value={24}>Once per day</option>
                            <option value={48}>Every 2 days</option>
                            <option value={168}>Once per week</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={form.isRecurring}
                    onChange={e => setForm(p => ({ ...p, isRecurring: e.target.checked }))} />
                  Recurring Bill
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={form.autoRenew}
                    onChange={e => setForm(p => ({ ...p, autoRenew: e.target.checked }))} />
                  Auto-Renew
                </label>
              </div>
            </div>

            <div className="form-group">
              <label className="label">Upload Invoices / Bills (up to 5)</label>
              <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
                <input {...getInputProps()} />
                <Upload size={24} className="dropzone-icon" />
                <p>Drop files here or <strong style={{ color: 'var(--accent-indigo)' }}>browse</strong></p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>JPEG, PNG, WebP, PDF — Max 10MB each</p>
              </div>
              {files.length > 0 && (
                <div className="file-preview-list">
                  {files.map((file, i) => (
                    <div key={i} className="file-preview">
                      <File size={16} style={{ flexShrink: 0, color: 'var(--accent-indigo)' }} />
                      <span>{file.name}</span>
                      <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{formatFileSize(file.size)}</span>
                      <button type="button" className="file-remove" onClick={() => removeFile(i)}><X size={14} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <Loader size={16} className="spin-icon" />}
              {loading ? 'Saving...' : (bill ? 'Update Bill' : 'Create Bill')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BillModal;