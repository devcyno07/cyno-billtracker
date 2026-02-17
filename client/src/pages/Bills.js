import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus, Search, Filter, Eye, Trash2, CheckCircle, Clock,
  AlertTriangle, SlidersHorizontal, X, ChevronLeft, ChevronRight,
  FileText, Upload
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  formatCurrency, formatDate, getDueDateLabel, getDueDateColor,
  getCategoryIcon, getCategoryColor, getInitials, CATEGORIES
} from '../utils/helpers';
import toast from 'react-hot-toast';
import BillModal from '../components/Bills/BillModal';
import './Bills.css';

const Bills = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    category: searchParams.get('category') || '',
    search: '',
    page: 1
  });
  const [showFilters, setShowFilters] = useState(false);

  const fetchBills = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set('status', filters.status);
      if (filters.category) params.set('category', filters.category);
      if (filters.search) params.set('search', filters.search);
      params.set('page', filters.page);
      params.set('limit', 12);
      const { data } = await api.get(`/bills?${params}`);
      setBills(data.bills);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchBills(); }, [fetchBills]);

  const handleMarkPaid = async (billId, e) => {
    e.stopPropagation();
    try {
      await api.post(`/bills/${billId}/mark-paid`);
      toast.success('Bill marked as paid!');
      fetchBills();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update bill');
    }
  };

  const handleDelete = async (billId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this bill? This cannot be undone.')) return;
    try {
      await api.delete(`/bills/${billId}`);
      toast.success('Bill deleted');
      fetchBills();
    } catch (err) {
      toast.error('Failed to delete bill');
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({ status: '', category: '', search: '', page: 1 });
    setSearchParams({});
  };

  const activeFilterCount = [filters.status, filters.category, filters.search].filter(Boolean).length;

  const statusIcons = {
    pending: <Clock size={14} />,
    paid: <CheckCircle size={14} />,
    overdue: <AlertTriangle size={14} />
  };

  return (
    <div className="page-container bills-page">
      {/* Header */}
      <div className="bills-header">
        <div>
          <h2 className="bills-title">Bills & Invoices</h2>
          <p className="bills-subtitle">{pagination.total} total bills</p>
        </div>
        <div className="bills-header-actions">
          <button className={`btn btn-secondary btn-sm ${showFilters ? 'active' : ''}`} onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal size={16} />
            Filters
            {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
          </button>
          {user?.role === 'admin' && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Add Bill
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      {showFilters && (
        <div className="filters-bar card" style={{ padding: 16 }}>
          <div className="filters-grid">
            <div className="filter-field">
              <label className="label">Search</label>
              <div className="search-wrapper">
                <Search size={14} className="search-icon" />
                <input
                  className="input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search bills..."
                  value={filters.search}
                  onChange={e => handleFilterChange('search', e.target.value)}
                />
              </div>
            </div>
            <div className="filter-field">
              <label className="label">Status</label>
              <select className="input" value={filters.status} onChange={e => handleFilterChange('status', e.target.value)}>
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="filter-field">
              <label className="label">Category</label>
              <select className="input" value={filters.category} onChange={e => handleFilterChange('category', e.target.value)}>
                <option value="">All Categories</option>
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            {activeFilterCount > 0 && (
              <div className="filter-field" style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button className="btn btn-secondary btn-sm" onClick={clearFilters} style={{ width: '100%' }}>
                  <X size={14} /> Clear All
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bills Grid */}
      {loading ? (
        <div className="bills-grid">
          {[...Array(8)].map((_, i) => <div key={i} className="bill-card-skeleton" />)}
        </div>
      ) : bills.length === 0 ? (
        <div className="empty-state card" style={{ padding: 60 }}>
          <FileText size={48} />
          <p>No bills found</p>
          <span>{activeFilterCount > 0 ? 'Try adjusting your filters' : 'Add your first bill to get started'}</span>
          {user?.role === 'admin' && (
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
              <Plus size={16} /> Add Bill
            </button>
          )}
        </div>
      ) : (
        <div className="bills-grid">
          {bills.map(bill => (
            <div
              key={bill._id}
              className="bill-card"
              onClick={() => navigate(`/bills/${bill._id}`)}
              style={{ '--bill-color': bill.color || '#6366f1' }}
            >
              <div className="bill-card-top">
                <div className="bill-card-icon" style={{ background: `${bill.color || '#6366f1'}22`, color: bill.color || '#6366f1' }}>
                  {getCategoryIcon(bill.category)}
                </div>
                <span className={`badge badge-${bill.status}`}>
                  {statusIcons[bill.status]}
                  {bill.status}
                </span>
              </div>

              <div className="bill-card-body">
                <h3 className="bill-card-title">{bill.title}</h3>
                <p className="bill-card-platform">{bill.platform}</p>
                <div className="bill-card-amount">{formatCurrency(bill.amount, bill.currency)}</div>
                <div className="bill-card-due" style={{ color: getDueDateColor(bill.dueDate, bill.status) }}>
                  📅 {getDueDateLabel(bill.dueDate)}
                </div>
              </div>

              {bill.invoiceFiles?.length > 0 && (
                <div className="bill-card-invoices">
                  <Upload size={12} /> {bill.invoiceFiles.length} invoice{bill.invoiceFiles.length > 1 ? 's' : ''}
                </div>
              )}

              <div className="bill-card-footer">
                <div className="bill-assigned-users">
                  {(bill.assignedUsers || []).slice(0, 3).map(u => (
                    <div key={u._id} className="avatar" title={u.name}
                      style={{ width: 26, height: 26, fontSize: 10, border: '2px solid var(--bg-card)' }}>
                      {getInitials(u.name)}
                    </div>
                  ))}
                </div>

                <div className="bill-card-actions" onClick={e => e.stopPropagation()}>
                  <button className="icon-btn" title="View" onClick={() => navigate(`/bills/${bill._id}`)}>
                    <Eye size={15} />
                  </button>
                  {bill.status !== 'paid' && (
                    <button className="icon-btn icon-btn-success" title="Mark Paid" onClick={e => handleMarkPaid(bill._id, e)}>
                      <CheckCircle size={15} />
                    </button>
                  )}
                  {user?.role === 'admin' && (
                    <button className="icon-btn icon-btn-danger" title="Delete" onClick={e => handleDelete(bill._id, e)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-secondary btn-sm"
            disabled={filters.page <= 1}
            onClick={() => setFilters(p => ({ ...p, page: p.page - 1 }))}
          >
            <ChevronLeft size={16} /> Prev
          </button>
          <span className="pagination-info">Page {filters.page} of {pagination.pages}</span>
          <button
            className="btn btn-secondary btn-sm"
            disabled={filters.page >= pagination.pages}
            onClick={() => setFilters(p => ({ ...p, page: p.page + 1 }))}
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Bill Modal */}
      {showModal && (
        <BillModal
          onClose={() => setShowModal(false)}
          onSuccess={() => { setShowModal(false); fetchBills(); }}
        />
      )}
    </div>
  );
};

export default Bills;
