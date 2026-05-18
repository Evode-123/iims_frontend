import React, { useState, useEffect } from 'react';
import {
  Package, TrendingUp, AlertTriangle, CheckCircle,
  Clock, FileText, Users, Truck, BarChart3, Activity,
  ArrowUpRight, Loader, RefreshCw, ChevronRight, Zap
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';

/* ── style block ── */
const DASH_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

  .sm-dash { font-family: 'Inter', sans-serif; }

  .sm-card {
    background: #fff;
    border: 1px solid #dde3ec;
    border-radius: 12px;
    transition: box-shadow .18s, transform .18s;
  }
  .sm-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.08); transform: translateY(-1px); }

  .sm-stat {
    border-radius: 10px;
    padding: 12px 14px;
    display: flex; flex-direction: column; gap: 6px;
    cursor: pointer;
    transition: box-shadow .18s, transform .18s;
  }
  .sm-stat:hover { box-shadow: 0 6px 20px rgba(0,0,0,.11); transform: translateY(-2px); }

  .sm-bar { height: 5px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .sm-fill { height: 100%; border-radius: 999px; transition: width .6s cubic-bezier(.4,0,.2,1); }

  @keyframes sm-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  .sm-pulse { animation: sm-pulse 2s infinite; }

  @keyframes sm-fadein { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
  .sm-fadein { animation: sm-fadein .3s ease both; }
  .sm-d1{animation-delay:.05s} .sm-d2{animation-delay:.10s}
  .sm-d3{animation-delay:.15s} .sm-d4{animation-delay:.20s}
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
};

/* ── stat card ── */
const StatCard = ({ icon: Icon, label, value, sub, color = C.slate, onClick, alert: hasAlert, delay = '' }) => (
  <div
    className={`sm-stat sm-fadein ${delay}`}
    style={{ background: color.light, border: `1px solid ${color.border}` }}
    onClick={onClick}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ background: color.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
        <Icon size={14} style={{ color: color.bg }} />
      </div>
      {hasAlert && (
        <span className="sm-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', display: 'block' }} />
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
    className="sm-fadein"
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

/* ── coil status bar row ── */
const CoilBar = ({ label, count, percent, color, isLast }) => (
  <div style={{ paddingBottom: isLast ? 0 : 10, marginBottom: isLast ? 0 : 10, borderBottom: isLast ? 'none' : '1px solid #f1f5f9' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: color.bg, display: 'block' }} />
        <span style={{ fontSize: 11, color: '#475569' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: color.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{count}</span>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>{percent}%</span>
      </div>
    </div>
    <div className="sm-bar"><div className="sm-fill" style={{ width: `${percent}%`, background: color.bg }} /></div>
  </div>
);

/* ── activity row ── */
const ActivityRow = ({ activity, formatTimeAgo, isLast }) => {
  const map = {
    STOCK_ENTRY:         { Icon: Truck,        color: C.blue   },
    PRODUCTION_APPROVED: { Icon: CheckCircle,  color: C.green  },
    PRODUCTION_PENDING:  { Icon: Clock,        color: C.orange },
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
        <div style={{ fontSize: 10, color: '#94a3b8' }}>{formatTimeAgo(activity.timestamp)}</div>
        <div style={{ fontSize: 10, color: '#64748b', marginTop: 1 }}>{activity.performedBy}</div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════ */
const StockManagerDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { fetchDashboardData(); }, []);

  const fetchDashboardData = async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const data = await inventoryApiService.getInventoryStatistics(token);
      setStats(data);
    } catch (err) {
      setError('Failed to load dashboard data: ' + err.message);
    } finally { setLoading(false); setRefreshing(false); }
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const diff = Math.floor((new Date() - new Date(timestamp)) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 172800) return 'Yesterday';
    return `${Math.floor(diff / 86400)}d ago`;
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '16rem' }}>
      <Loader className="animate-spin" size={28} style={{ color: '#4338ca' }} />
    </div>
  );

  if (error) return (
    <div className="sm-card" style={{ padding: 24, textAlign: 'center' }}>
      <AlertTriangle size={28} style={{ color: '#e11d48', margin: '0 auto 8px' }} />
      <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{error}</p>
      <button onClick={() => fetchDashboardData()} style={{ padding: '6px 16px', background: '#4338ca', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
        Try Again
      </button>
    </div>
  );

  const totalCoils       = stats?.totalCoils || 0;
  const availablePercent = totalCoils > 0 ? ((stats?.availableCoils || 0) / totalCoils * 100).toFixed(1) : 0;
  const inUsePercent     = totalCoils > 0 ? ((stats?.inUseCoils    || 0) / totalCoils * 100).toFixed(1) : 0;
  const depletedPercent  = totalCoils > 0 ? ((stats?.depletedCoils  || 0) / totalCoils * 100).toFixed(1) : 0;
  const approvedRecords  = (stats?.totalProductionRecords || 0) - (stats?.pendingApprovals || 0);

  return (
    <div className="sm-dash" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{DASH_STYLE}</style>

      {/* Header */}
      <div className="sm-fadein" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>Inventory Dashboard</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            Welcome back, <strong style={{ color: '#1e293b' }}>{user?.firstName || 'Stock Manager'}</strong> · {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <button
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="sm-card"
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: 11, fontWeight: 600, color: '#475569', cursor: 'pointer', background: '#fff', opacity: refreshing ? .6 : 1 }}
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Alert banner */}
      {stats?.pendingApprovals > 0 && (
        <AlertBanner
          icon={Clock}
          title={`Action required — ${stats.pendingApprovals} production record${stats.pendingApprovals !== 1 ? 's' : ''} waiting for approval`}
          body="Please review and verify the finished goods inventory."
          color={C.orange}
          actions={[{ label: 'Review Approvals', onClick: () => setActivePage?.('inventory') }]}
        />
      )}

      {/* 4 KPI stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
        <StatCard
          icon={Package}
          label="Total coils"
          value={stats?.totalCoils || 0}
          sub={`${stats?.availableCoils || 0} available`}
          color={C.blue}
          onClick={() => setActivePage?.('inventory')}
          delay="sm-d1"
        />
        <StatCard
          icon={Truck}
          label="Stock entries"
          value={stats?.totalStockEntries || 0}
          sub="Total deliveries recorded"
          color={C.violet}
          onClick={() => setActivePage?.('inventory')}
          delay="sm-d2"
        />
        <StatCard
          icon={CheckCircle}
          label="Finished sheets"
          value={stats?.totalFinishedProducts || 0}
          sub={`${stats?.totalProductionRecords || 0} production records`}
          color={C.green}
          onClick={() => setActivePage?.('inventory')}
          delay="sm-d3"
        />
        <StatCard
          icon={Clock}
          label="Pending approvals"
          value={stats?.pendingApprovals || 0}
          sub={stats?.pendingApprovals > 0 ? 'Needs your attention' : 'All caught up'}
          color={stats?.pendingApprovals > 0 ? C.orange : C.slate}
          onClick={() => setActivePage?.('inventory')}
          alert={stats?.pendingApprovals > 0}
          delay="sm-d4"
        />
      </div>

      {/* Suppliers strip */}
      <div
        className="sm-stat sm-fadein"
        style={{ background: C.indigo.light, border: `1px solid ${C.indigo.border}`, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
        onClick={() => setActivePage?.('suppliers')}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ background: C.indigo.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
            <Users size={14} style={{ color: C.indigo.bg }} />
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: C.indigo.text, fontFamily: "'Plus Jakarta Sans', sans-serif", lineHeight: 1.1 }}>{stats?.totalSuppliers || 0}</div>
            <div style={{ fontSize: 10, fontWeight: 600, color: C.indigo.text, opacity: .75, textTransform: 'uppercase', letterSpacing: '.5px' }}>Total suppliers</div>
          </div>
        </div>
        <button
          onClick={e => { e.stopPropagation(); setActivePage?.('suppliers'); }}
          style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: C.indigo.text, background: C.indigo.bg + '18', border: `1px solid ${C.indigo.border}`, borderRadius: 7, padding: '5px 10px', cursor: 'pointer' }}
        >
          Manage suppliers <ArrowUpRight size={11} />
        </button>
      </div>

      {/* Raw Materials Status + Production Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>

        {/* Raw Materials Status */}
        <div className="sm-card sm-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={Activity}
            title="Raw materials status"
            action="View details"
            onAction={() => setActivePage?.('inventory')}
          />
          <CoilBar label="Available coils" count={stats?.availableCoils || 0} percent={availablePercent} color={C.green}  />
          <CoilBar label="In use"          count={stats?.inUseCoils    || 0} percent={inUsePercent}     color={C.yellow} />
          <CoilBar label="Depleted"        count={stats?.depletedCoils  || 0} percent={depletedPercent}  color={C.red}    isLast />

          {/* Material length */}
          <div style={{ marginTop: 10, borderTop: '1px solid #f1f5f9', paddingTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Total available material</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: C.indigo.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {parseFloat(stats?.totalAvailableMaterialLength || 0).toFixed(0)}
                </span>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>meters</span>
              </div>
            </div>
            <div style={{ background: C.indigo.light, border: `1px solid ${C.indigo.border}`, borderRadius: 8, padding: 7 }}>
              <BarChart3 size={16} style={{ color: C.indigo.bg }} />
            </div>
          </div>
        </div>

        {/* Production Overview */}
        <div className="sm-card sm-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={FileText}
            title="Production overview"
            action="View details"
            onAction={() => setActivePage?.('inventory')}
          />

          {/* Summary tiles */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
            <div style={{ background: C.green.light, border: `1px solid ${C.green.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.green.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Total sheets</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.green.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{stats?.totalFinishedProducts || 0}</div>
              <div style={{ fontSize: 10, color: C.green.bg, marginTop: 1 }}>Approved &amp; ready</div>
            </div>
            <div style={{ background: C.blue.light, border: `1px solid ${C.blue.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.blue.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Productions</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.blue.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{stats?.totalProductionRecords || 0}</div>
              <div style={{ fontSize: 10, color: C.blue.bg, marginTop: 1 }}>Total records</div>
            </div>
          </div>

          {/* Approval rows */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 8px', background: C.green.light, border: `1px solid ${C.green.border}`, borderRadius: 8, marginBottom: 6 }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', background: C.green.bg + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <CheckCircle size={13} style={{ color: C.green.bg }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>Approved</div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>Ready for delivery</div>
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: C.green.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{approvedRecords}</div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 8px', background: C.orange.light, border: `1px solid ${C.orange.border}`, borderRadius: 8 }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', background: C.orange.bg + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Clock size={13} style={{ color: C.orange.bg }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>Pending review</div>
              <div style={{ fontSize: 10, color: C.orange.text }}>Needs your approval</div>
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: C.orange.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{stats?.pendingApprovals || 0}</div>
          </div>

          {stats?.pendingApprovals > 0 && (
            <button
              onClick={() => setActivePage?.('inventory')}
              style={{ marginTop: 8, width: '100%', padding: '7px 0', borderRadius: 8, background: C.orange.bg, color: '#fff', fontSize: 11, fontWeight: 700, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              Review {stats.pendingApprovals} pending approval{stats.pendingApprovals !== 1 ? 's' : ''}
              <ArrowUpRight size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="sm-card sm-fadein" style={{ padding: '14px 16px' }}>
        <SectionHead icon={Zap} title="Quick actions" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {[
            { icon: Package,      label: 'View inventory',    page: 'inventory', color: C.blue   },
            { icon: Truck,        label: 'Stock entries',     page: 'inventory', color: C.violet },
            { icon: CheckCircle,  label: 'Approve production',page: 'inventory', color: C.green  },
            { icon: FileText,     label: 'View reports',      page: 'reports',   color: C.indigo },
          ].map(({ icon: Icon, label, page, color }) => (
            <button
              key={label}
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

      {/* Recent Activities */}
      <div className="sm-card sm-fadein" style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={13} style={{ color: '#64748b' }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>Recent activity</span>
          </div>
          <span style={{ fontSize: 10, color: '#94a3b8' }}>Last 2 days</span>
        </div>
        {stats?.recentActivities?.length > 0 ? (
          stats.recentActivities.map((activity, i) => (
            <ActivityRow
              key={i}
              activity={activity}
              formatTimeAgo={formatTimeAgo}
              isLast={i === stats.recentActivities.length - 1}
            />
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 11, color: '#94a3b8' }}>
            No recent activities in the last 2 days
          </div>
        )}
      </div>

      {/* System status strip */}
      <div
        className="sm-fadein"
        style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center' }}
      >
        {[
          { label: 'Inventory system',    val: 'Operational' },
          { label: 'Production tracking', val: 'Active'       },
          { label: 'Data sync',           val: 'Up to date'   },
        ].map(({ label, val }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1 }}>
            <span className="sm-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', flexShrink: 0, display: 'block' }} />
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

export default StockManagerDashboard;