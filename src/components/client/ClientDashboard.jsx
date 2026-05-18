import React, { useState, useEffect } from 'react';
import {
  ShoppingCart, Package, CheckCircle, Clock,
  TrendingUp, Loader, RefreshCw,
  ArrowUpRight, Activity, AlertTriangle, FileText,
  Calendar, Truck, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clientOrderApiService from '../../services/clientOrderApiService';

/* ── style block ── */
const DASH_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

  .cd-dash { font-family: 'Inter', sans-serif; }

  .cd-card {
    background: #fff;
    border: 1px solid #dde3ec;
    border-radius: 12px;
    transition: box-shadow .18s, transform .18s;
  }
  .cd-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.08); transform: translateY(-1px); }

  .cd-stat {
    border-radius: 10px;
    padding: 12px 14px;
    display: flex; flex-direction: column; gap: 6px;
    cursor: pointer;
    transition: box-shadow .18s, transform .18s;
  }
  .cd-stat:hover { box-shadow: 0 6px 20px rgba(0,0,0,.11); transform: translateY(-2px); }

  .cd-bar { height: 5px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .cd-fill { height: 100%; border-radius: 999px; transition: width .6s cubic-bezier(.4,0,.2,1); }

  @keyframes cd-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  .cd-pulse { animation: cd-pulse 2s infinite; }

  @keyframes cd-fadein { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
  .cd-fadein { animation: cd-fadein .3s ease both; }
  .cd-d1{animation-delay:.05s} .cd-d2{animation-delay:.10s}
  .cd-d3{animation-delay:.15s} .cd-d4{animation-delay:.20s}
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
  slate:  { bg: '#475569', light: '#f8fafc', border: '#e2e8f0', text: '#334155' },
  purple: { bg: '#9333ea', light: '#faf5ff', border: '#e9d5ff', text: '#7e22ce' },
};

/* ── stat card ── */
const StatCard = ({ icon: Icon, label, value, sub, color = C.slate, onClick, delay = '' }) => (
  <div
    className={`cd-stat cd-fadein ${delay}`}
    style={{ background: color.light, border: `1px solid ${color.border}` }}
    onClick={onClick}
  >
    <div style={{ background: color.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
      <Icon size={14} style={{ color: color.bg }} />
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

/* ── progress bar row ── */
const BarRow = ({ label, count, percent, color, isLast }) => (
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
    <div className="cd-bar"><div className="cd-fill" style={{ width: `${percent}%`, background: color.bg }} /></div>
  </div>
);

/* ── status badge ── */
const StatusBadge = ({ status }) => {
  const map = {
    DELIVERED:        { color: C.green  },
    CANCELLED:        { color: C.red    },
    PENDING:          { color: C.amber  },
    PREPARING:        { color: C.blue   },
    READY_FOR_PICKUP: { color: C.violet },
  };
  const { color } = map[status] || { color: C.slate };
  const label = status?.replace(/_/g, ' ') || 'UNKNOWN';
  return (
    <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', background: color.light, color: color.text, border: `1px solid ${color.border}` }}>
      {label}
    </span>
  );
};

/* ══════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════ */
const ClientDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [dashboard,  setDashboard]  = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error,      setError]      = useState('');

  useEffect(() => { fetchDashboard(); }, []);

  const fetchDashboard = async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const data = await clientOrderApiService.getDashboard(token);
      setDashboard(data);
    } catch (err) {
      setError('Failed to load dashboard: ' + err.message);
    } finally { setLoading(false); setRefreshing(false); }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '16rem' }}>
      <Loader className="animate-spin" size={28} style={{ color: '#4338ca' }} />
    </div>
  );

  if (error) return (
    <div className="cd-card" style={{ padding: 24, textAlign: 'center' }}>
      <AlertTriangle size={28} style={{ color: '#e11d48', margin: '0 auto 8px' }} />
      <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{error}</p>
      <button onClick={() => fetchDashboard()} style={{ padding: '6px 16px', background: '#4338ca', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
        Try Again
      </button>
    </div>
  );

  const totalOrders      = dashboard?.totalOrders || 0;
  const completedPercent = totalOrders > 0 ? ((dashboard?.completedOrders || 0) / totalOrders * 100).toFixed(1) : 0;
  const pendingPercent   = totalOrders > 0 ? ((dashboard?.pendingOrders   || 0) / totalOrders * 100).toFixed(1) : 0;
  const avgOrder         = totalOrders > 0 ? Math.round(parseFloat(dashboard?.totalSpent || 0) / totalOrders) : 0;

  return (
    <div className="cd-dash" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{DASH_STYLE}</style>

      {/* Header */}
      <div className="cd-fadein" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>My Dashboard</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            Hello, <strong style={{ color: '#1e293b' }}>{user?.firstName || 'there'}</strong> · {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <button
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
          className="cd-card"
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: 11, fontWeight: 600, color: '#475569', cursor: 'pointer', background: '#fff', opacity: refreshing ? .6 : 1 }}
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Pending alert banner */}
      {dashboard?.pendingOrders > 0 && (
        <div
          className="cd-fadein"
          style={{ background: `linear-gradient(135deg, ${C.amber.bg}, ${C.amber.bg}dd)`, borderRadius: 10, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, color: '#fff' }}
        >
          <div style={{ background: 'rgba(255,255,255,.18)', borderRadius: 7, padding: 6, flexShrink: 0 }}>
            <Clock size={15} color="#fff" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 2 }}>
              {dashboard.pendingOrders} order{dashboard.pendingOrders !== 1 ? 's' : ''} currently being processed
            </div>
            <div style={{ fontSize: 11, opacity: .88 }}>Track your orders to stay up to date.</div>
          </div>
          <button
            onClick={() => setActivePage?.('my-orders')}
            style={{ background: 'rgba(255,255,255,.2)', border: '1px solid rgba(255,255,255,.3)', borderRadius: 7, padding: '4px 9px', fontSize: 10, fontWeight: 700, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}
          >
            Track orders <ArrowUpRight size={10} />
          </button>
        </div>
      )}

      {/* 4 KPI stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
        <StatCard
          icon={ShoppingCart} label="Total orders"
          value={dashboard?.totalOrders || 0}
          sub="All-time"
          color={C.blue} onClick={() => setActivePage?.('my-orders')} delay="cd-d1"
        />
        <StatCard
          icon={Clock} label="In progress"
          value={dashboard?.pendingOrders || 0}
          sub={dashboard?.pendingOrders > 0 ? 'Being processed' : 'None active'}
          color={dashboard?.pendingOrders > 0 ? C.orange : C.slate}
          onClick={() => setActivePage?.('my-orders')} delay="cd-d2"
        />
        <StatCard
          icon={CheckCircle} label="Completed"
          value={dashboard?.completedOrders || 0}
          sub={`${completedPercent}% success rate`}
          color={C.green} onClick={() => setActivePage?.('my-orders')} delay="cd-d3"
        />
        <StatCard
          icon={TrendingUp} label="Total spent"
          value={dashboard?.totalSpent ? parseFloat(dashboard.totalSpent).toLocaleString() : '0'}
          sub={`Avg ${avgOrder.toLocaleString()} RWF/order`}
          color={C.indigo} onClick={() => setActivePage?.('my-orders')} delay="cd-d4"
        />
      </div>

      {/* Order breakdown + Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>

        {/* Order breakdown */}
        <div className="cd-card cd-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={Activity} title="Order breakdown"
            action="View all" onAction={() => setActivePage?.('my-orders')}
          />
          <BarRow label="Completed"  count={dashboard?.completedOrders || 0} percent={completedPercent} color={C.green} />
          <BarRow label="In progress" count={dashboard?.pendingOrders   || 0} percent={pendingPercent}   color={C.orange} isLast />

          {/* Mini stats */}
          <div style={{ marginTop: 10, borderTop: '1px solid #f1f5f9', paddingTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <div style={{ background: C.blue.light, border: `1px solid ${C.blue.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.blue.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Avg. order</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: C.blue.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                {avgOrder.toLocaleString()}
                <span style={{ fontSize: 9, fontWeight: 600, color: '#94a3b8', marginLeft: 3 }}>RWF</span>
              </div>
            </div>
            <div style={{ background: C.purple.light, border: `1px solid ${C.purple.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.purple.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Success rate</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: C.purple.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                {totalOrders > 0 ? completedPercent : '0'}%
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="cd-card cd-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead icon={TrendingUp} title="Quick actions" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              { icon: ShoppingCart, label: 'Place new order',  desc: 'Order roofing sheets',   page: 'new-order',  color: C.indigo },
              { icon: Package,      label: 'My orders',        desc: 'View order history',      page: 'my-orders',  color: C.blue   },
              { icon: Truck,        label: 'Track deliveries', desc: 'Monitor order status',    page: 'my-orders',  color: C.green  },
            ].map(({ icon: Icon, label, desc, page, color }) => (
              <button
                key={label}
                onClick={() => setActivePage?.(page)}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', background: color.light, border: `1px solid ${color.border}`, borderRadius: 8, cursor: 'pointer', textAlign: 'left', transition: 'all .15s' }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'none'}
              >
                <div style={{ background: color.bg + '18', borderRadius: 7, padding: 7, flexShrink: 0 }}>
                  <Icon size={14} style={{ color: color.bg }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#1e293b' }}>{label}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 1 }}>{desc}</div>
                </div>
                <ArrowUpRight size={12} style={{ color: color.bg, flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      {dashboard?.recentOrders && dashboard.recentOrders.length > 0 ? (
        <div className="cd-card cd-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={FileText} title="Recent orders"
            action="View all" onAction={() => setActivePage?.('my-orders')}
          />
          {dashboard.recentOrders.slice(0, 5).map((order, i) => (
            <div
              key={order.id}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i === Math.min(dashboard.recentOrders.length, 5) - 1 ? 'none' : '1px solid #f1f5f9' }}
            >
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: C.blue.light, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Package size={13} style={{ color: C.blue.bg }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>{order.orderNumber}</div>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>{order.quantity} sheets</span>
                  <span>·</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <Calendar size={9} />
                    {new Date(order.orderDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#1e293b', marginBottom: 3 }}>
                  {parseFloat(order.totalAmount).toLocaleString()}
                  <span style={{ fontSize: 9, fontWeight: 500, color: '#94a3b8', marginLeft: 2 }}>RWF</span>
                </div>
                <StatusBadge status={order.orderStatus} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Empty state */
        <div className="cd-card cd-fadein" style={{ padding: '28px 16px', textAlign: 'center' }}>
          <div style={{ width: 44, height: 44, background: C.indigo.light, border: `1px solid ${C.indigo.border}`, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
            <Package size={20} style={{ color: C.indigo.bg }} />
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>No orders yet</div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 14 }}>Start your first order to get roofing sheets delivered</div>
          <button
            onClick={() => setActivePage?.('new-order')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: C.indigo.bg, color: '#fff', border: 'none', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
          >
            <ShoppingCart size={13} />
            Place your first order
          </button>
        </div>
      )}

      {/* Account status strip */}
      <div
        className="cd-fadein"
        style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center' }}
      >
        {[
          { label: 'Account status', val: 'Active'       },
          { label: 'Order system',   val: 'Operational'  },
          { label: 'Delivery',       val: 'Available'    },
        ].map(({ label, val }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1 }}>
            <span className="cd-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', flexShrink: 0, display: 'block' }} />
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

export default ClientDashboard;