import { format, formatDistance, isPast, isToday, isTomorrow, differenceInDays, addDays } from 'date-fns';

export const formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

export const formatDate = (date) => {
  if (!date) return 'N/A';
  return format(new Date(date), 'MMM dd, yyyy');
};

export const formatDateLong = (date) => {
  if (!date) return 'N/A';
  return format(new Date(date), 'EEEE, MMMM do, yyyy');
};

export const getDaysUntilDue = (dueDate) => {
  return differenceInDays(new Date(dueDate), new Date());
};

export const getDueDateLabel = (dueDate) => {
  const date = new Date(dueDate);
  if (isPast(date) && !isToday(date)) return `Overdue by ${Math.abs(getDaysUntilDue(dueDate))} days`;
  if (isToday(date)) return 'Due Today!';
  if (isTomorrow(date)) return 'Due Tomorrow';
  const days = getDaysUntilDue(dueDate);
  if (days <= 7) return `Due in ${days} days`;
  return formatDate(dueDate);
};

export const getDueDateColor = (dueDate, status) => {
  if (status === 'paid') return '#10b981';
  if (status === 'cancelled') return '#64748b';
  const days = getDaysUntilDue(dueDate);
  if (days < 0) return '#ef4444';
  if (days === 0) return '#ef4444';
  if (days <= 3) return '#ef4444';
  if (days <= 7) return '#f59e0b';
  return '#10b981';
};

export const getCategoryIcon = (category) => {
  const icons = {
    streaming: '🎬',
    utilities: '⚡',
    software: '💻',
    telecom: '📱',
    insurance: '🛡️',
    rent: '🏠',
    subscription: '📦',
    other: '📄'
  };
  return icons[category] || '📄';
};

export const getCategoryColor = (category) => {
  const colors = {
    streaming: '#ec4899',
    utilities: '#f59e0b',
    software: '#6366f1',
    telecom: '#06b6d4',
    insurance: '#10b981',
    rent: '#8b5cf6',
    subscription: '#f97316',
    other: '#94a3b8'
  };
  return colors[category] || '#94a3b8';
};

export const getPlatformColor = (platform) => {
  const hash = platform.split('').reduce((acc, char) => char.charCodeAt(0) + acc, 0);
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#f97316', '#14b8a6'];
  return colors[hash % colors.length];
};

export const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const truncateText = (text, length = 30) => {
  if (!text) return '';
  return text.length > length ? `${text.slice(0, length)}...` : text;
};

export const getStatusBadgeClass = (status) => `badge badge-${status}`;

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

export const CATEGORIES = ['streaming', 'utilities', 'software', 'telecom', 'insurance', 'rent', 'subscription', 'other'];
export const BILLING_CYCLES = ['one-time', 'weekly', 'monthly', 'quarterly', 'annually'];
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY'];

export const CHART_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981',
  '#06b6d4', '#f97316', '#14b8a6', '#ef4444', '#84cc16'
];
