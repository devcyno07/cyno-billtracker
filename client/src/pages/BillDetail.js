import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit2, Trash2, CheckCircle, Download, File,
  Calendar, DollarSign, Tag, RefreshCw, User, Clock,
  X, ZoomIn, ChevronLeft, ChevronRight
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  formatCurrency, formatDate, formatDateLong,
  getDueDateLabel, getDueDateColor, getCategoryIcon, getInitials
} from '../utils/helpers';
import toast from 'react-hot-toast';
import BillModal from '../components/Bills/BillModal';
import './BillDetail.css';

const getServerUrl = () => {
  const base = process.env.REACT_APP_API_URL || '';
  return base.replace('/api', '');
};

const downloadFile = (filename) => {
  const url = getServerUrl() + '/uploads/' + filename;
  window.open(url, '_blank');
};

// File Viewer Modal
const FileViewer = ({ file, allFiles, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(
    allFiles.findIndex(function(f) { return f._id === file._id; })
  );

  const currentFile = allFiles[currentIndex];
  const fileUrl = getServerUrl() + '/uploads/' + currentFile.filename;
  const isImage = currentFile.mimetype && currentFile.mimetype.startsWith('image/');
  const isPDF = currentFile.mimetype === 'application/pdf';

  const goPrev = () => {
    setCurrentIndex(function(i) { return Math.max(0, i - 1); });
  };

  const goNext = () => {
    setCurrentIndex(function(i) { return Math.min(allFiles.length - 1, i + 1); });
  };

  useEffect(() => {
    const handleKey = function(e) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', handleKey);
    return function() { window.removeEventListener('keydown', handleKey); };
  }, []);

  return (
    <div
      className="file-viewer-overlay"
      onClick={function(e) { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="file-viewer-modal">

        <div className="file-viewer-header">
          <div className="file-viewer-title">
            <File size={16} />
            <span>{currentFile.originalName}</span>
          </div>
          <div className="file-viewer-actions">
            <button
              className="btn btn-secondary btn-sm"
              onClick={function() { downloadFile(currentFile.filename); }}
            >
              <Download size={15} />
              <span style={{ marginLeft: 6 }}>Download</span>
            </button>
            <button className="modal-close" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        {allFiles.length > 1 && (
          <div className="file-viewer-counter">
            {currentIndex + 1} / {allFiles.length}
            &nbsp;·&nbsp;
            Use arrow keys to navigate
          </div>
        )}

        <div className="file-viewer-body">

          {allFiles.length > 1 && currentIndex > 0 && (
            <button className="file-nav-btn file-nav-prev" onClick={goPrev}>
              <ChevronLeft size={24} />
            </button>
          )}

          <div className="file-viewer-content">
            {isImage && (
              <img
                src={fileUrl}
                alt={currentFile.originalName}
                className="file-viewer-image"
              />
            )}
            {isPDF && (
              <iframe
                src={fileUrl}
                title={currentFile.originalName}
                className="file-viewer-pdf"
              />
            )}
            {!isImage && !isPDF && (
              <div className="file-viewer-unsupported">
                <File size={64} />
                <p>{currentFile.originalName}</p>
                <span>Preview not available for this file type</span>
                <button
                  className="btn btn-primary"
                  style={{ marginTop: 16 }}
                  onClick={function() { downloadFile(currentFile.filename); }}
                >
                  <Download size={16} />
                  <span style={{ marginLeft: 6 }}>Download File</span>
                </button>
              </div>
            )}
          </div>

          {allFiles.length > 1 && currentIndex < allFiles.length - 1 && (
            <button className="file-nav-btn file-nav-next" onClick={goNext}>
              <ChevronRight size={24} />
            </button>
          )}

        </div>

        {allFiles.length > 1 && (
          <div className="file-viewer-thumbnails">
            {allFiles.map(function(f, i) {
              const fUrl = getServerUrl() + '/uploads/' + f.filename;
              const fIsImage = f.mimetype && f.mimetype.startsWith('image/');
              const thumbClass = i === currentIndex ? 'file-thumb active' : 'file-thumb';
              return (
                <div
                  key={f._id}
                  className={thumbClass}
                  onClick={function() { setCurrentIndex(i); }}
                  title={f.originalName}
                >
                  {fIsImage
                    ? <img src={fUrl} alt={f.originalName} />
                    : (
                      <div className="file-thumb-pdf">
                        <File size={14} />
                        <span>PDF</span>
                      </div>
                    )
                  }
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};

// Main Component
const BillDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [viewerFile, setViewerFile] = useState(null);

  const fetchBill = async () => {
    try {
      const { data } = await api.get('/bills/' + id);
      setBill(data.bill);
    } catch (err) {
      toast.error('Bill not found');
      navigate('/bills');
    } finally {
      setLoading(false);
    }
  };

  useEffect(function() { fetchBill(); }, [id]);

  const handleMarkPaid = async () => {
    try {
      await api.post('/bills/' + id + '/mark-paid');
      toast.success('Bill marked as paid!');
      fetchBill();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this bill permanently?')) return;
    try {
      await api.delete('/bills/' + id);
      toast.success('Bill deleted');
      navigate('/bills');
    } catch (err) {
      toast.error('Failed to delete bill');
    }
  };

  const handleDeleteInvoice = async (fileId) => {
    try {
      const { data } = await api.delete('/bills/' + id + '/invoice/' + fileId);
      setBill(data.bill);
      if (viewerFile && viewerFile._id === fileId) {
        setViewerFile(null);
      }
      toast.success('Invoice deleted');
    } catch (err) {
      toast.error('Failed to delete invoice');
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="bill-detail-skeleton">
          <div className="skeleton-card" style={{ height: 200 }} />
          <div className="skeleton-card" style={{ height: 300 }} />
        </div>
      </div>
    );
  }

  if (!bill) return null;

  const dueColor = getDueDateColor(bill.dueDate, bill.status);
  const billColor = bill.color || '#6366f1';

  return (
    <div className="page-container bill-detail-page">

      <div className="bill-detail-nav">
        <button
          className="btn btn-secondary btn-sm"
          onClick={function() { navigate('/bills'); }}
        >
          <ArrowLeft size={16} />
          <span style={{ marginLeft: 6 }}>Back</span>
        </button>
        <div style={{ display: 'flex', gap: 10 }}>
          {bill.status !== 'paid' && (
            <button className="btn btn-success btn-sm" onClick={handleMarkPaid}>
              <CheckCircle size={16} />
              <span style={{ marginLeft: 6 }}>Mark Paid</span>
            </button>
          )}
          {user && user.role === 'admin' && (
            <React.Fragment>
              <button
                className="btn btn-secondary btn-sm"
                onClick={function() { setShowEdit(true); }}
              >
                <Edit2 size={16} />
                <span style={{ marginLeft: 6 }}>Edit</span>
              </button>
              <button className="btn btn-danger btn-sm" onClick={handleDelete}>
                <Trash2 size={16} />
                <span style={{ marginLeft: 6 }}>Delete</span>
              </button>
            </React.Fragment>
          )}
        </div>
      </div>

      <div className="bill-detail-grid">

        <div>
          <div
            className="bill-hero-card card"
            style={{ '--bill-color': billColor }}
          >
            <div className="bill-hero-top">
              <div
                className="bill-hero-icon"
                style={{ background: billColor + '33', color: billColor }}
              >
                {getCategoryIcon(bill.category)}
              </div>
              <span className={'badge badge-' + bill.status}>
                {bill.status}
              </span>
            </div>
            <h1 className="bill-hero-title">{bill.title}</h1>
            <p className="bill-hero-platform">{bill.platform}</p>
            <div className="bill-hero-amount">
              {formatCurrency(bill.amount, bill.currency)}
            </div>
            <p className="bill-hero-cycle">{bill.billingCycle} billing</p>
          </div>

          <div className="card bill-meta-card">
            <h3 className="section-title">Bill Details</h3>
            <div className="bill-meta-grid">

              <div className="bill-meta-item">
                <Calendar size={16} />
                <div>
                  <span className="meta-label">Due Date</span>
                  <span className="meta-value" style={{ color: dueColor }}>
                    {formatDateLong(bill.dueDate)}
                  </span>
                </div>
              </div>

              <div className="bill-meta-item">
                <Clock size={16} />
                <div>
                  <span className="meta-label">Time Until Due</span>
                  <span className="meta-value" style={{ color: dueColor }}>
                    {getDueDateLabel(bill.dueDate)}
                  </span>
                </div>
              </div>

              <div className="bill-meta-item">
                <DollarSign size={16} />
                <div>
                  <span className="meta-label">Amount</span>
                  <span className="meta-value">
                    {formatCurrency(bill.amount, bill.currency)}
                  </span>
                </div>
              </div>

              <div className="bill-meta-item">
                <Tag size={16} />
                <div>
                  <span className="meta-label">Category</span>
                  <span className="meta-value" style={{ textTransform: 'capitalize' }}>
                    {bill.category}
                  </span>
                </div>
              </div>

              <div className="bill-meta-item">
                <RefreshCw size={16} />
                <div>
                  <span className="meta-label">Billing Cycle</span>
                  <span className="meta-value" style={{ textTransform: 'capitalize' }}>
                    {bill.billingCycle}
                  </span>
                </div>
              </div>

              <div className="bill-meta-item">
                <User size={16} />
                <div>
                  <span className="meta-label">Created By</span>
                  <span className="meta-value">
                    {bill.createdBy ? bill.createdBy.name : 'Unknown'}
                  </span>
                </div>
              </div>

            </div>

            {bill.paidAt && (
              <div className="bill-paid-info">
                <CheckCircle size={16} style={{ color: '#10b981' }} />
                <span>
                  Paid {formatDate(bill.paidAt)} by{' '}
                  <strong>{bill.paidBy ? bill.paidBy.name : 'Unknown'}</strong>
                  {' — '}
                  {formatCurrency(bill.paidAmount || bill.amount, bill.currency)}
                </span>
              </div>
            )}

            {bill.description && (
              <div style={{
                marginTop: 16, padding: 14,
                background: 'var(--bg-surface)', borderRadius: 10
              }}>
                <p style={{
                  color: 'var(--text-muted)', fontSize: 12,
                  marginBottom: 6, fontWeight: 600, textTransform: 'uppercase'
                }}>
                  Description
                </p>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
                  {bill.description}
                </p>
              </div>
            )}
          </div>
        </div>

        <div>

          <div className="card">
            <h3 className="section-title">Assigned Users</h3>
            {bill.assignedUsers && bill.assignedUsers.length > 0 ? (
              <div className="assigned-users-list">
                {bill.assignedUsers.map(function(u) {
                  return (
                    <div key={u._id} className="assigned-user-item">
                      <div className="avatar">{getInitials(u.name)}</div>
                      <div>
                        <p style={{
                          fontWeight: 600, fontSize: 14,
                          margin: 0, color: 'var(--text-primary)'
                        }}>
                          {u.name}
                        </p>
                        <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
                          {u.email}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No users assigned</p>
            )}
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <h3 className="section-title">Invoices &amp; Attachments</h3>

            {bill.invoiceFiles && bill.invoiceFiles.length > 0 ? (
              <div className="invoices-list">
                {bill.invoiceFiles.map(function(file) {
                  const fileUrl = getServerUrl() + '/uploads/' + file.filename;
                  const isImage = file.mimetype && file.mimetype.startsWith('image/');
                  const isPDF = file.mimetype === 'application/pdf';
                  const fileTypeLabel = isImage ? '🖼️ Image' : isPDF ? '📄 PDF' : '📎 File';

                  return (
                    <div key={file._id} className="invoice-item">

                      <div
                        className="invoice-thumb"
                        onClick={function() { setViewerFile(file); }}
                        title="Click to view"
                      >
                        {isImage ? (
                          <img src={fileUrl} alt={file.originalName} />
                        ) : (
                          <div className="invoice-thumb-pdf">
                            <File size={18} />
                            <span>PDF</span>
                          </div>
                        )}
                        <div className="invoice-thumb-overlay">
                          <ZoomIn size={14} />
                        </div>
                      </div>

                      <div className="invoice-info">
                        <p
                          className="invoice-name"
                          onClick={function() { setViewerFile(file); }}
                          style={{ cursor: 'pointer', color: 'var(--accent-indigo)' }}
                        >
                          {file.originalName}
                        </p>
                        <p className="invoice-date">{formatDate(file.uploadedAt)}</p>
                        <p className="invoice-type">{fileTypeLabel}</p>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <button
                          className="icon-btn"
                          title="View"
                          onClick={function() { setViewerFile(file); }}
                        >
                          <ZoomIn size={14} />
                        </button>
                        <button
                          className="icon-btn"
                          title="Download"
                          onClick={function() { downloadFile(file.filename); }}
                        >
                          <Download size={14} />
                        </button>
                        {user && user.role === 'admin' && (
                          <button
                            className="icon-btn icon-btn-danger"
                            title="Delete"
                            onClick={function() { handleDeleteInvoice(file._id); }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 24 }}>
                <File size={28} />
                <p style={{ fontSize: 14 }}>No invoices attached</p>
              </div>
            )}
          </div>

          {bill.notificationHistory && bill.notificationHistory.length > 0 && (
            <div className="card" style={{ marginTop: 16 }}>
              <h3 className="section-title">Notification History</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {bill.notificationHistory.map(function(n, i) {
                  return (
                    <div
                      key={i}
                      style={{
                        display: 'flex', gap: 10, padding: 10,
                        background: 'var(--bg-surface)',
                        borderRadius: 8, fontSize: 13
                      }}
                    >
                      <span>📧</span>
                      <div>
                        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                          {formatDate(n.sentAt)}
                        </p>
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 12 }}>
                          {n.recipients && n.recipients.join(', ')}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>

      {viewerFile && (
        <FileViewer
          file={viewerFile}
          allFiles={bill.invoiceFiles}
          onClose={function() { setViewerFile(null); }}
        />
      )}

      {showEdit && (
        <BillModal
          bill={bill}
          onClose={function() { setShowEdit(false); }}
          onSuccess={function() {
            setShowEdit(false);
            fetchBill();
            toast.success('Bill updated!');
          }}
        />
      )}

    </div>
  );
};

export default BillDetail;