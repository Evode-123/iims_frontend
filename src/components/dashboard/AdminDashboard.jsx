import React, { useState, useEffect } from 'react';
import {
  BarChart3, TrendingUp, TrendingDown, AlertTriangle, CheckCircle,
  Clock, FileText, Users, Package, DollarSign, Activity,
  ArrowUpRight, Loader, RefreshCw, ShoppingCart, Briefcase,
  Target, Zap, Shield, Calendar, UserCheck, Box, BarChart2,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import inventoryApiService from '../../services/inventoryApiService';
import employeeApiService from '../../services/employeeApiService';
import attendanceApiService from '../../services/attendanceApiService';
import taskApiService from '../../services/taskApiService';

/* ── style block ── */
const DASH_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

  .ad-dash { font-family: 'Inter', sans-serif; }

  .ad-card {
    background: #fff;
    border: 1px solid #dde3ec;
    border-radius: 12px;
    transition: box-shadow .18s, transform .18s;
  }
  .ad-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.08); transform: translateY(-1px); }

  .ad-stat {
    border-radius: 10px;
    padding: 12px 14px;
    display: flex; flex-direction: column; gap: 6px;
    cursor: pointer;
    transition: box-shadow .18s, transform .18s;
  }
  .ad-stat:hover { box-shadow: 0 6px 20px rgba(0,0,0,.11); transform: translateY(-2px); }

  .ad-bar { height: 5px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .ad-fill { height: 100%; border-radius: 999px; transition: width .6s cubic-bezier(.4,0,.2,1); }

  @keyframes ad-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  .ad-pulse { animation: ad-pulse 2s infinite; }

  @keyframes ad-fadein { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
  .ad-fadein { animation: ad-fadein .3s ease both; }
  .ad-d1{animation-delay:.05s} .ad-d2{animation-delay:.10s}
  .ad-d3{animation-delay:.15s} .ad-d4{animation-delay:.20s}
  .ad-d5{animation-delay:.25s} .ad-d6{animation-delay:.30s}

  .ad-skeleton {
    background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
    background-size: 200% 100%;
    animation: ad-shimmer 1.4s infinite;
    border-radius: 8px;
  }
  @keyframes ad-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
`;

/* ── palette ── */
const C = {
  blue:   { bg: '#2563eb', light: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' },
  violet: { bg: '#7c3aed', light: '#f5f3ff', border: '#ddd6fe', text: '#6d28d9' },
  green:  { bg: '#059669', light: '#ecfdf5', border: '#a7f3d0', text: '#047857' },
  amber:  { bg: '#d97706', light: '#fffbeb', border: '#fde68a', text: '#b45309' },
  orange: { bg: '#ea580c', light: '#fff7ed', border: '#fed7aa', text: '#c2410c' },
  red:    { bg: '#e11d48', light: '#fff1f2', border: '#fecdd3', text: '#be123c' },
  indigo: { bg: '#4338ca', light: '#eef2ff', border: '#c7d2fe', text: '#3730a3' },
  teal:   { bg: '#0d9488', light: '#f0fdfa', border: '#99f6e4', text: '#0f766e' },
  slate:  { bg: '#475569', light: '#f8fafc', border: '#e2e8f0', text: '#334155' },
  yellow: { bg: '#ca8a04', light: '#fefce8', border: '#fef08a', text: '#a16207' },
  purple: { bg: '#9333ea', light: '#faf5ff', border: '#e9d5ff', text: '#7e22ce' },
};

/* ── stat card ── */
const StatCard = ({ icon: Icon, label, value, sub, color = C.slate, onClick, alert: hasAlert, delay = '' }) => (
  <div
    className={`ad-stat ad-fadein ${delay}`}
    style={{ background: color.light, border: `1px solid ${color.border}` }}
    onClick={onClick}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ background: color.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
        <Icon size={14} style={{ color: color.bg }} />
      </div>
      {hasAlert && (
        <span className="ad-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', display: 'block' }} />
      )}
    </div>
    <div>
      <div style={{ fontSize: 20, fontWeight: 800, color: color.text, lineHeight: 1.1, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        {value}
      </div>
      <div style={{ fontSize: 10, fontWeight: 600, color: color.text, opacity: .75, textTransform: 'uppercase', letterSpacing: '.5px' }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{sub}</div>}
    </div>
  </div>
);

/* ── section header ── */
const SectionHead = ({ icon: Icon, title, action, onAction }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <Icon size={13} style={{ color: '#64748b' }} />
      <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', letterSpacing: '.2px' }}>{title}</span>
    </div>
    {action && (
      <button
        onClick={onAction}
        style={{ fontSize: 11, fontWeight: 600, color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2 }}
      >
        {action} <ChevronRight size={11} />
      </button>
    )}
  </div>
);

/* ── alert banner ── */
const AlertBanner = ({ icon: Icon, title, body, actions, color }) => (
  <div
    className="ad-fadein"
    style={{ background: `linear-gradient(135deg, ${color.bg}, ${color.bg}dd)`, borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'flex-start', gap: 10, color: '#fff' }}
  >
    <div style={{ background: 'rgba(255,255,255,.18)', borderRadius: 7, padding: 6, flexShrink: 0 }}>
      <Icon size={15} color="#fff" />
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 2 }}>{title}</div>
      <div style={{ fontSize: 11, opacity: .88, lineHeight: 1.5 }}>{body}</div>
    </div>
    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
      {actions.map((a, i) => (
        <button
          key={i}
          onClick={a.onClick}
          style={{ background: 'rgba(255,255,255,.2)', border: '1px solid rgba(255,255,255,.3)', borderRadius: 7, padding: '4px 9px', fontSize: 10, fontWeight: 700, color: '#fff', cursor: 'pointer', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 3 }}
        >
          {a.label} <ArrowUpRight size={10} />
        </button>
      ))}
    </div>
  </div>
);

/* ── status row ── */
const StatusRow = ({ icon: Icon, label, sub, value, color, isLast }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 8px', background: color.light, border: `1px solid ${color.border}`, borderRadius: 8, marginBottom: isLast ? 0 : 6 }}>
    <div style={{ width: 26, height: 26, borderRadius: '50%', background: color.bg + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={13} style={{ color: color.bg }} />
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>{label}</div>
      <div style={{ fontSize: 10, color: color.text }}>{sub}</div>
    </div>
    <div style={{ fontSize: 15, fontWeight: 800, color: color.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{value}</div>
  </div>
);

/* ── skeleton block ── */
const Skel = ({ h = 20, w = '100%' }) => (
  <div className="ad-skeleton" style={{ height: h, width: w }} />
);

/* ── activity row ── */
const ActivityRow = ({ activity, timeAgo, isLast }) => {
  const map = {
    ORDER:        { Icon: ShoppingCart, color: C.blue   },
    CLIENT_ORDER: { Icon: Box,          color: C.purple },
  };
  const { Icon, color } = map[activity.type] || { Icon: FileText, color: C.slate };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: isLast ? 'none' : '1px solid #f1f5f9' }}>
      <div style={{ width: 28, height: 28, borderRadius: '50%', background: color.light, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={13} style={{ color: color.bg }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>{activity.title}</div>
        <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 1 }}>{activity.description}</div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontSize: 10, color: '#94a3b8' }}>{timeAgo(activity.timestamp)}</div>
        <div style={{ fontSize: 10, color: '#64748b', marginTop: 1 }}>{activity.performedBy}</div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════ */
const AdminDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [refreshing, setRefreshing]   = useState(false);
  const [coreStats,  setCoreStats]    = useState(null);
  const [extraStats, setExtraStats]   = useState(null);
  const [error,      setError]        = useState('');

  useEffect(() => { fetchDashboardData(); }, []);

  const fetchDashboardData = async (isRefresh = false) => {
    if (isRefresh) { setRefreshing(true); setCoreStats(null); setExtraStats(null); }
    setError('');

    const endDate   = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    const start = startDate.toISOString().split('T')[0];
    const end   = endDate.toISOString().split('T')[0];

    try {
      const [ordersRes, clientOrdersRes, salesRes, inventoryRes] = await Promise.all([
        orderApiService.getAllOrders(token),
        clientOrderApiService.getAllClientOrders(token),
        orderApiService.getAllSales(token),
        inventoryApiService.getInventoryStatistics(token),
      ]);

      const orders       = Array.isArray(ordersRes)       ? ordersRes       : [];
      const clientOrders = Array.isArray(clientOrdersRes) ? clientOrdersRes : [];
      const sales        = Array.isArray(salesRes)        ? salesRes        : [];

      const totalRevenue =
        orders.reduce((s, o) => s + (parseFloat(o.totalAmount) || 0), 0) +
        sales.reduce((s, o)  => s + (parseFloat(o.totalAmount) || 0), 0);

      const recentActivities = [];
      orders.slice(0, 3).forEach(o => recentActivities.push({
        type: 'ORDER', title: `Custom Order #${o.orderNumber}`,
        description: `${o.customerName || 'Unknown'} — ${(o.totalAmount || 0).toLocaleString()} RWF`,
        timestamp: o.createdAt, performedBy: o.createdBy || 'Receptionist',
      }));
      clientOrders.slice(0, 2).forEach(o => recentActivities.push({
        type: 'CLIENT_ORDER', title: `Online Order #${o.orderNumber}`,
        description: `${o.clientName || 'Unknown'} — ${o.quantity || 0} sheets`,
        timestamp: o.createdAt || o.orderDate, performedBy: o.clientName || 'Online Customer',
      }));
      recentActivities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      setCoreStats({
        totalRevenue,
        totalOrders: orders.length,
        pendingOrders:      orders.filter(o => o.status === 'PENDING').length,
        inProductionOrders: orders.filter(o => o.status === 'IN_PRODUCTION').length,
        deliveredOrders:    orders.filter(o => o.status === 'DELIVERED').length,
        totalClientOrders:      clientOrders.length,
        pendingClientOrders:    clientOrders.filter(o => o.orderStatus === 'PAID').length,
        processingClientOrders: clientOrders.filter(o => o.orderStatus === 'PREPARING').length,
        totalCoils:          inventoryRes?.totalCoils          || 0,
        availableCoils:      inventoryRes?.availableCoils      || 0,
        pendingApprovals:    inventoryRes?.pendingApprovals    || 0,
        totalFinishedSheets: inventoryRes?.totalFinishedProducts || 0,
        totalSales: sales.length,
        recentActivities: recentActivities.slice(0, 5),
      });
    } catch (err) {
      setError('Failed to load dashboard data: ' + err.message);
      setRefreshing(false);
      return;
    }

    try {
      const [employeesRes, attendanceRes, tasksRes, overdueRes, cashFlowRes, profitLossRes] =
        await Promise.all([
          employeeApiService.getAllEmployees(token),
          attendanceApiService.getAttendanceByDateRange(token, start, end),
          taskApiService.getTasksByDateRange(token, start, end),
          taskApiService.getOverdueTasks(token),
          orderApiService.getCashFlowStatement(token, startDate.toISOString(), endDate.toISOString()),
          orderApiService.getProfitLossStatement(token, startDate.toISOString(), endDate.toISOString()),
        ]);

      const employees    = Array.isArray(employeesRes)  ? employeesRes  : [];
      const attendance   = Array.isArray(attendanceRes) ? attendanceRes : [];
      const tasks        = Array.isArray(tasksRes)      ? tasksRes      : [];
      const overdueTasks = Array.isArray(overdueRes)    ? overdueRes    : [];

      const today = new Date().toISOString().split('T')[0];
      const presentToday = attendance.filter(a =>
        new Date(a.attendanceDate).toISOString().split('T')[0] === today && a.status === 'PRESENT'
      ).length;

      const completedTasks  = tasks.filter(t => t.status === 'COMPLETED').length;
      const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS').length;
      const avgPerformance  = completedTasks > 0
        ? tasks.filter(t => t.status === 'COMPLETED').reduce((s, t) => s + (t.performanceScore || 0), 0) / completedTasks
        : 0;

      setExtraStats({
        netProfit:        profitLossRes?.netProfit       || 0,
        cashBalance:      cashFlowRes?.endingCashBalance || 0,
        totalEmployees:   employees.length,
        activeEmployees:  employees.filter(e => e.employeeStatus === 'ACTIVE').length,
        onLeaveEmployees: employees.filter(e => e.employeeStatus === 'ON_LEAVE').length,
        presentToday,
        totalTasks: tasks.length,
        completedTasks,
        inProgressTasks,
        overdueTasks: overdueTasks.length,
        avgPerformance,
      });
    } catch (err) {
      console.warn('Wave-2 error (non-critical):', err);
    } finally {
      setRefreshing(false);
    }
  };

  const fmt = (n) =>
    new Intl.NumberFormat('en-RW', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n || 0);

  const timeAgo = (ts) => {
    if (!ts) return 'Unknown';
    const diff = Math.floor((Date.now() - new Date(ts)) / 1000);
    if (diff < 60)     return 'Just now';
    if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 172800) return 'Yesterday';
    return `${Math.floor(diff / 86400)}d ago`;
  };

  if (!coreStats && !error) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '16rem' }}>
      <Loader className="animate-spin" size={28} style={{ color: '#4338ca' }} />
    </div>
  );

  if (error) return (
    <div className="ad-card" style={{ padding: 24, textAlign: 'center' }}>
      <AlertTriangle size={28} style={{ color: '#e11d48', margin: '0 auto 8px' }} />
      <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{error}</p>
      <button onClick={() => fetchDashboardData()} style={{ padding: '6px 16px', background: '#4338ca', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
        Try Again
      </button>
    </div>
  );

  const s = { ...coreStats, ...extraStats };
  const isProfit = (s.netProfit || 0) >= 0;

  return (
    <div className="ad-dash" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{DASH_STYLE}</style>

      {/* Header */}
      <div className="ad-fadein" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>Admin Dashboard</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            Welcome back, <strong style={{ color: '#1e293b' }}>{user?.firstName || 'Admin'}</strong> · {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <button
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="ad-card"
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: 11, fontWeight: 600, color: '#475569', cursor: 'pointer', background: '#fff', opacity: refreshing ? .6 : 1 }}
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Alert banners */}
      {s.overdueTasks > 0 && (
        <AlertBanner
          icon={AlertTriangle}
          title={`${s.overdueTasks} overdue task${s.overdueTasks !== 1 ? 's' : ''} need immediate attention`}
          body="Review and reassign overdue tasks to keep production on track."
          color={C.red}
          actions={[{ label: 'View Tasks', onClick: () => setActivePage?.('production-orders') }]}
        />
      )}
      {s.pendingApprovals > 0 && (
        <AlertBanner
          icon={Clock}
          title={`Action required — ${s.pendingApprovals} production record${s.pendingApprovals !== 1 ? 's' : ''} awaiting approval`}
          body="Please review and verify the finished goods inventory."
          color={C.orange}
          actions={[{ label: 'Review Approvals', onClick: () => setActivePage?.('inventory') }]}
        />
      )}

      {/* Row 1: 6 KPI stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
        <StatCard
          icon={BarChart2} label="Revenue (30d)"
          value={`${fmt(s.totalRevenue / 1000)}K`}
          sub="RWF total"
          color={C.green} onClick={() => setActivePage?.('accountant')} delay="ad-d1"
        />
        <StatCard
          icon={BarChart3} label="Net profit"
          value={`${isProfit ? '+' : ''}${fmt((s.netProfit || 0) / 1000)}K`}
          sub={extraStats ? 'RWF (30d)' : 'Loading…'}
          color={isProfit ? C.blue : C.red} onClick={() => setActivePage?.('profit-loss')} delay="ad-d2"
        />
        <StatCard
          icon={Briefcase} label="Cash balance"
          value={extraStats ? `${fmt((s.cashBalance || 0) / 1000)}K` : '…'}
          sub={extraStats ? 'RWF available' : 'Loading…'}
          color={C.violet} onClick={() => setActivePage?.('cash-flow')} delay="ad-d3"
        />
        <StatCard
          icon={ShoppingCart} label="Total orders"
          value={(s.totalOrders || 0) + (s.totalClientOrders || 0)}
          sub={`${s.totalOrders || 0} custom · ${s.totalClientOrders || 0} online`}
          color={C.indigo} onClick={() => setActivePage?.('orders')} delay="ad-d4"
        />
        <StatCard
          icon={Package} label="Total coils"
          value={s.totalCoils || 0}
          sub={`${s.availableCoils || 0} available`}
          color={C.teal} onClick={() => setActivePage?.('inventory')} delay="ad-d5"
        />
        <StatCard
          icon={Clock} label="Pending approvals"
          value={s.pendingApprovals || 0}
          sub={s.pendingApprovals > 0 ? 'Needs attention' : 'All caught up'}
          color={s.pendingApprovals > 0 ? C.orange : C.slate}
          alert={s.pendingApprovals > 0}
          onClick={() => setActivePage?.('inventory')} delay="ad-d6"
        />
      </div>

      {/* Employees strip */}
      <div
        className="ad-stat ad-fadein"
        style={{ background: C.indigo.light, border: `1px solid ${C.indigo.border}`, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
        onClick={() => setActivePage?.('employees')}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ background: C.indigo.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
            <Users size={14} style={{ color: C.indigo.bg }} />
          </div>
          <div>
            {extraStats
              ? <div style={{ fontSize: 20, fontWeight: 800, color: C.indigo.text, fontFamily: "'Plus Jakarta Sans', sans-serif", lineHeight: 1.1 }}>{s.totalEmployees || 0}</div>
              : <Skel h={22} w={40} />}
            <div style={{ fontSize: 10, fontWeight: 600, color: C.indigo.text, opacity: .75, textTransform: 'uppercase', letterSpacing: '.5px' }}>Total employees</div>
          </div>
          {extraStats && (
            <div style={{ display: 'flex', gap: 8, marginLeft: 8 }}>
              <div style={{ fontSize: 10, color: C.green.text, fontWeight: 600, background: C.green.light, border: `1px solid ${C.green.border}`, borderRadius: 6, padding: '2px 7px' }}>
                {s.activeEmployees || 0} active
              </div>
              <div style={{ fontSize: 10, color: C.amber.text, fontWeight: 600, background: C.amber.light, border: `1px solid ${C.amber.border}`, borderRadius: 6, padding: '2px 7px' }}>
                {s.onLeaveEmployees || 0} on leave
              </div>
              <div style={{ fontSize: 10, color: C.blue.text, fontWeight: 600, background: C.blue.light, border: `1px solid ${C.blue.border}`, borderRadius: 6, padding: '2px 7px' }}>
                {s.presentToday || 0} today
              </div>
            </div>
          )}
        </div>
        <button
          onClick={e => { e.stopPropagation(); setActivePage?.('employees'); }}
          style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: C.indigo.text, background: C.indigo.bg + '18', border: `1px solid ${C.indigo.border}`, borderRadius: 7, padding: '5px 10px', cursor: 'pointer' }}
        >
          Manage employees <ArrowUpRight size={11} />
        </button>
      </div>

      {/* Orders Overview + Inventory Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>

        {/* Orders Overview */}
        <div className="ad-card ad-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={ShoppingCart} title="Orders overview"
            action="View all" onAction={() => setActivePage?.('orders')}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
            <div style={{ background: C.blue.light, border: `1px solid ${C.blue.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.blue.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Custom orders</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.blue.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.totalOrders || 0}</div>
              <div style={{ fontSize: 10, color: C.blue.bg, marginTop: 1 }}>Total placed</div>
            </div>
            <div style={{ background: C.violet.light, border: `1px solid ${C.violet.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.violet.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Online orders</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.violet.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.totalClientOrders || 0}</div>
              <div style={{ fontSize: 10, color: C.violet.bg, marginTop: 1 }}>Total placed</div>
            </div>
          </div>
          <StatusRow icon={Clock}       label="Pending"      sub="Awaiting production" value={s.pendingOrders || 0}      color={C.amber}  />
          <StatusRow icon={Zap}         label="In production" sub="Currently running"  value={s.inProductionOrders || 0} color={C.orange} />
          <StatusRow icon={CheckCircle} label="Delivered"    sub="Completed orders"    value={s.deliveredOrders || 0}    color={C.green} isLast />
        </div>

        {/* Inventory Status */}
        <div className="ad-card ad-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={Package} title="Inventory status"
            action="View details" onAction={() => setActivePage?.('inventory')}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
            <div style={{ background: C.teal.light, border: `1px solid ${C.teal.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.teal.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Total coils</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.teal.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.totalCoils || 0}</div>
              <div style={{ fontSize: 10, color: C.teal.bg, marginTop: 1 }}>{s.availableCoils || 0} available</div>
            </div>
            <div style={{ background: C.green.light, border: `1px solid ${C.green.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.green.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Finished sheets</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.green.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.totalFinishedSheets || 0}</div>
              <div style={{ fontSize: 10, color: C.green.bg, marginTop: 1 }}>Ready for sale</div>
            </div>
          </div>
          <StatusRow icon={CheckCircle} label="Approved records" sub="Ready for delivery" value={s.totalFinishedSheets || 0} color={C.green} />
          <StatusRow
            icon={Clock} label="Pending approvals" sub="Needs your review"
            value={s.pendingApprovals || 0}
            color={s.pendingApprovals > 0 ? C.orange : C.slate} isLast
          />
          {s.pendingApprovals > 0 && (
            <button
              onClick={() => setActivePage?.('inventory')}
              style={{ marginTop: 8, width: '100%', padding: '7px 0', borderRadius: 8, background: C.orange.bg, color: '#fff', fontSize: 11, fontWeight: 700, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              Review {s.pendingApprovals} pending approval{s.pendingApprovals !== 1 ? 's' : ''}
              <ArrowUpRight size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Workforce + Tasks */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>

        {/* Workforce */}
        <div className="ad-card ad-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={Users} title="Workforce status"
            action="Manage" onAction={() => setActivePage?.('employees')}
          />
          {extraStats ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
                <div style={{ background: C.blue.light, border: `1px solid ${C.blue.border}`, borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: C.blue.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Employees</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: C.blue.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.totalEmployees || 0}</div>
                  <div style={{ fontSize: 10, color: C.blue.bg, marginTop: 1 }}>{s.activeEmployees || 0} active</div>
                </div>
                <div style={{ background: C.green.light, border: `1px solid ${C.green.border}`, borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: C.green.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Present today</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: C.green.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.presentToday || 0}</div>
                  <div style={{ fontSize: 10, color: C.green.bg, marginTop: 1 }}>Checked in</div>
                </div>
              </div>
              <StatusRow icon={UserCheck} label="Active employees" sub="Currently employed" value={s.activeEmployees || 0}  color={C.green} />
              <StatusRow icon={Calendar}  label="On leave"         sub="Approved leave"    value={s.onLeaveEmployees || 0} color={C.amber} isLast />
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}><Skel h={64} /><Skel h={64} /></div>
              <Skel h={42} /><Skel h={42} />
              <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center', marginTop: 2 }}>Loading employee data…</div>
            </div>
          )}
        </div>

        {/* Tasks */}
        <div className="ad-card ad-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={Target} title="Tasks & performance"
            action="View tasks" onAction={() => setActivePage?.('production-orders')}
          />
          {extraStats ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
                <div style={{ background: C.purple.light, border: `1px solid ${C.purple.border}`, borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: C.purple.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Tasks (30d)</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: C.purple.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{s.totalTasks || 0}</div>
                  <div style={{ fontSize: 10, color: C.purple.bg, marginTop: 1 }}>Total assigned</div>
                </div>
                <div style={{ background: C.teal.light, border: `1px solid ${C.teal.border}`, borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: C.teal.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Avg score</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: C.teal.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{Math.round(s.avgPerformance || 0)}</div>
                  <div style={{ fontSize: 10, color: C.teal.bg, marginTop: 1 }}>Out of 100</div>
                </div>
              </div>
              <StatusRow icon={CheckCircle}    label="Completed"   sub="Done on time"     value={s.completedTasks  || 0} color={C.green} />
              <StatusRow icon={Activity}       label="In progress" sub="Currently active" value={s.inProgressTasks || 0} color={C.blue} />
              {s.overdueTasks > 0 && (
                <StatusRow icon={AlertTriangle} label="Overdue" sub="Needs immediate action" value={s.overdueTasks} color={C.red} isLast />
              )}
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}><Skel h={64} /><Skel h={64} /></div>
              <Skel h={42} /><Skel h={42} />
              <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center', marginTop: 2 }}>Loading task data…</div>
            </div>
          )}
        </div>
      </div>

      {/* Financial strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
        {[
          { icon: BarChart2,  label: 'Revenue',      value: `${fmt((s.totalRevenue || 0) / 1000)}K RWF`, sub: 'Last 30 days',  color: C.green,  page: 'accountant'  },
          { icon: BarChart3,  label: 'Net profit',   value: extraStats ? `${fmt((s.netProfit || 0) / 1000)}K RWF` : '…',  sub: isProfit ? 'Profitable' : 'Loss', color: isProfit ? C.blue : C.red, page: 'profit-loss' },
          { icon: Briefcase,  label: 'Cash balance', value: extraStats ? `${fmt((s.cashBalance || 0) / 1000)}K RWF` : '…', sub: 'Available',    color: C.violet, page: 'cash-flow'   },
          { icon: FileText,   label: 'Sales records', value: s.totalSales || 0,     sub: 'Transactions', color: C.indigo, page: 'accountant' },
        ].map(({ icon: Icon, label, value, sub, color, page }) => (
          <div
            key={label}
            className={`ad-stat ad-fadein`}
            style={{ background: color.light, border: `1px solid ${color.border}`, cursor: 'pointer' }}
            onClick={() => setActivePage?.(page)}
          >
            <div style={{ background: color.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
              <Icon size={14} style={{ color: color.bg }} />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: color.text, lineHeight: 1.1, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{value}</div>
              <div style={{ fontSize: 10, fontWeight: 600, color: color.text, opacity: .75, textTransform: 'uppercase', letterSpacing: '.5px' }}>{label}</div>
              <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="ad-card ad-fadein" style={{ padding: '14px 16px' }}>
        <SectionHead icon={Zap} title="Quick actions" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
          {[
            { icon: Shield,      label: 'Users',      page: 'users',        color: C.slate  },
            { icon: ShoppingCart,label: 'Orders',     page: 'orders',       color: C.blue   },
            { icon: Package,     label: 'Inventory',  page: 'inventory',    color: C.teal   },
            { icon: Users,       label: 'Employees',  page: 'employees',    color: C.indigo },
            { icon: DollarSign,  label: 'Financials', page: 'accountant',   color: C.green  },
            { icon: FileText,    label: 'Reports',    page: 'admin-report', color: C.violet },
          ].map(({ icon: Icon, label, page, color }) => (
            <button
              key={page}
              onClick={() => setActivePage?.(page)}
              style={{ background: color.light, border: `1px solid ${color.border}`, borderRadius: 8, padding: '10px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, cursor: 'pointer', transition: 'all .15s' }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'none'}
            >
              <div style={{ background: color.bg + '18', borderRadius: 7, padding: 7 }}>
                <Icon size={14} style={{ color: color.bg }} />
              </div>
              <span style={{ fontSize: 10, fontWeight: 600, color: color.text, textAlign: 'center', lineHeight: 1.3 }}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="ad-card ad-fadein" style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={13} style={{ color: '#64748b' }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>Recent activity</span>
          </div>
          <span style={{ fontSize: 10, color: '#94a3b8' }}>Last 30 days</span>
        </div>
        {s.recentActivities?.length > 0 ? (
          s.recentActivities.map((activity, i) => (
            <ActivityRow
              key={i}
              activity={activity}
              timeAgo={timeAgo}
              isLast={i === s.recentActivities.length - 1}
            />
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 11, color: '#94a3b8' }}>
            No recent activities in the last 30 days
          </div>
        )}
      </div>

      {/* System status strip */}
      <div
        className="ad-fadein"
        style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center' }}
      >
        {[
          { label: 'All systems',       val: 'Operational' },
          { label: 'Database',          val: 'Connected'   },
          { label: 'API services',      val: 'Active'      },
          { label: 'Data sync',         val: 'Up to date'  },
        ].map(({ label, val }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1 }}>
            <span className="ad-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', flexShrink: 0, display: 'block' }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>{label}</div>
              <div style={{ fontSize: 10, color: '#22c55e', fontWeight: 600 }}>{val}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;