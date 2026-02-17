import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  TrendingUp, TrendingDown, Clock, CheckCircle2, AlertTriangle,
  CreditCard, Users, ArrowRight, Calendar, DollarSign, FileText
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getDueDateLabel, getDueDateColor, getCategoryIcon, CHART_COLORS } from '../utils/helpers';
import './Dashboard.css';

const StatCard = ({ title, value, subtitle, icon: Icon, color, trend, trendValue, onClick }) => (
  <div className={`stat-card ${onClick ? 'clickable' : ''}`} onClick={onClick} style={{ '--accent': color }}>
    <div className="stat-card-header">
      <div className="stat-icon" style={{ background: `${color}22`, color }}>
        <Icon size={22} />
      </div>
      {trend && (
        <div className={`stat-trend ${trend === 'up' ? 'trend-up' : 'trend-down'}`}>
          {trend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{trendValue}</span>
        </div>
      )}
    </div>
    <div className="stat-value">{value}</div>
    <div className="stat-title">{title}</div>
    {subtitle && <div className="stat-subtitle">{subtitle}</div>}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }}>
          {entry.name}: <strong>{typeof entry.value === 'number' && entry.value > 100 ? formatCurrency(entry.value) : entry.value}</strong>
        </p>
      ))}
    </div>
  );
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/dashboard/stats');
        setStats(data);
      } catch (err) {
        console.error('Dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="dashboard-loading">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="skeleton-card" />
          ))}
        </div>
      </div>
    );
  }

  const overview = stats?.overview || {};
  const charts = stats?.charts || {};
  const recentBills = stats?.recentBills || [];

  const statusData = [
    { name: 'Pending', value: overview.pendingBills || 0, color: '#f59e0b' },
    { name: 'Paid', value: overview.paidBills || 0, color: '#10b981' },
    { name: 'Overdue', value: overview.overdueBills || 0, color: '#ef4444' }
  ].filter(d => d.value > 0);

  return (
    <div className="page-container dashboard-page">
      {/* Stats Grid */}
      <div className="dashboard-stats-grid">
        <StatCard
          title="Total Bills"
          value={overview.totalBills || 0}
          subtitle={`${overview.upcomingNext7Days || 0} due this week`}
          icon={FileText}
          color="#6366f1"
          onClick={() => navigate('/bills')}
        />
        <StatCard
          title="Total Amount"
          value={formatCurrency(overview.totalAmount || 0)}
          subtitle="All time"
          icon={DollarSign}
          color="#8b5cf6"
        />
        <StatCard
          title="Pending"
          value={overview.pendingBills || 0}
          subtitle={formatCurrency(overview.pendingAmount || 0) + ' due'}
          icon={Clock}
          color="#f59e0b"
          onClick={() => navigate('/bills?status=pending')}
        />
        <StatCard
          title="Paid"
          value={overview.paidBills || 0}
          subtitle={formatCurrency(overview.paidAmount || 0) + ' paid'}
          icon={CheckCircle2}
          color="#10b981"
          onClick={() => navigate('/bills?status=paid')}
        />
        <StatCard
          title="Overdue"
          value={overview.overdueBills || 0}
          subtitle={overview.overdueBills > 0 ? 'Requires attention' : 'All good!'}
          icon={AlertTriangle}
          color={overview.overdueBills > 0 ? '#ef4444' : '#10b981'}
          onClick={() => navigate('/bills?status=overdue')}
        />
        <StatCard
          title="Due in 30 Days"
          value={overview.upcomingNext30Days || 0}
          subtitle="Upcoming payments"
          icon={Calendar}
          color="#06b6d4"
        />
        {user?.role === 'admin' && (
          <StatCard
            title="Total Users"
            value={overview.totalUsers || 0}
            subtitle="Registered accounts"
            icon={Users}
            color="#ec4899"
            onClick={() => navigate('/users')}
          />
        )}
        <StatCard
          title="Amount Paid"
          value={formatCurrency(overview.paidAmount || 0)}
          subtitle="Successfully processed"
          icon={CreditCard}
          color="#14b8a6"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="dashboard-charts-row">
        {/* Monthly Trend */}
        <div className="card chart-card chart-wide">
          <div className="card-header">
            <h3>Monthly Billing Trend</h3>
            <span className="card-subtitle">Bills and payments over time</span>
          </div>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={charts.monthlyTrend || []}>
                <defs>
                  <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickFormatter={v => `$${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area type="monotone" dataKey="totalAmount" name="Total Amount" stroke="#6366f1" fill="url(#grad1)" strokeWidth={2} />
                <Area type="monotone" dataKey="paidAmount" name="Paid Amount" stroke="#10b981" fill="url(#grad2)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Donut */}
        <div className="card chart-card">
          <div className="card-header">
            <h3>Bill Status</h3>
            <span className="card-subtitle">Current distribution</span>
          </div>
          <div className="chart-wrapper chart-center">
            {statusData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#14142a', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pie-legend">
                  {statusData.map((item) => (
                    <div key={item.name} className="pie-legend-item">
                      <span className="pie-dot" style={{ background: item.color }} />
                      <span>{item.name}: <strong>{item.value}</strong></span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-chart">No bills yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="dashboard-charts-row">
        {/* Category Breakdown */}
        <div className="card chart-card">
          <div className="card-header">
            <h3>By Category</h3>
            <span className="card-subtitle">Bills per category</span>
          </div>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={(charts.categoryBreakdown || []).map(c => ({ ...c, name: c._id }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Bills" radius={[4, 4, 0, 0]}>
                  {(charts.categoryBreakdown || []).map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Platform Breakdown */}
        <div className="card chart-card chart-wide">
          <div className="card-header">
            <h3>Top Platforms by Spend</h3>
            <span className="card-subtitle">Highest cost platforms</span>
          </div>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={(charts.platformBreakdown || []).slice(0, 8).map(p => ({ ...p, name: p._id }))} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickFormatter={v => `$${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="totalAmount" name="Total Spend" radius={[0, 4, 4, 0]}>
                  {(charts.platformBreakdown || []).map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Bills */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3>Upcoming Bills</h3>
            <span className="card-subtitle">Next due dates</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/bills')}>
            View All <ArrowRight size={14} />
          </button>
        </div>
        {recentBills.length > 0 ? (
          <div className="upcoming-bills-list">
            {recentBills.map(bill => (
              <div key={bill._id} className="upcoming-bill-item" onClick={() => navigate(`/bills/${bill._id}`)}>
                <div className="upcoming-bill-icon" style={{ background: `${bill.color || '#6366f1'}22`, color: bill.color || '#6366f1' }}>
                  {getCategoryIcon(bill.category)}
                </div>
                <div className="upcoming-bill-info">
                  <p className="upcoming-bill-title">{bill.title}</p>
                  <p className="upcoming-bill-platform">{bill.platform}</p>
                </div>
                <div className="upcoming-bill-meta">
                  <p className="upcoming-bill-amount">{formatCurrency(bill.amount, bill.currency)}</p>
                  <p className="upcoming-bill-due" style={{ color: getDueDateColor(bill.dueDate, bill.status) }}>
                    {getDueDateLabel(bill.dueDate)}
                  </p>
                </div>
                <span className={`badge badge-${bill.status}`}>{bill.status}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Calendar size={40} />
            <p>No upcoming bills</p>
            <span>Bills you add will appear here</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
