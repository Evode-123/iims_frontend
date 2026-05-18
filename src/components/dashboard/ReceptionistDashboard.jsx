import React, { useState, useEffect } from 'react';
import {
  ShoppingCart, TrendingUp, AlertTriangle, CheckCircle,
  Clock, FileText, Users, Package, BarChart3, BarChart2, Activity,
  ArrowUpRight, Loader, RefreshCw, DollarSign,
  ShoppingBag, Home, Truck, Calendar, UserCheck, CreditCard,
  ChevronRight, Zap
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import attendanceApiService from '../../services/attendanceApiService';

/* ── style block ── */
const DASH_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

  .rc-dash { font-family: 'Inter', sans-serif; }

  .rc-card {
    background: #fff;
    border: 1px solid #dde3ec;
    border-radius: 12px;
    transition: box-shadow .18s, transform .18s;
  }
  .rc-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.08); transform: translateY(-1px); }

  .rc-stat {
    border-radius: 10px;
    padding: 12px 14px;
    display: flex; flex-direction: column; gap: 6px;
    cursor: pointer;
    transition: box-shadow .18s, transform .18s;
  }
  .rc-stat:hover { box-shadow: 0 6px 20px rgba(0,0,0,.11); transform: translateY(-2px); }

  .rc-bar { height: 5px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .rc-fill { height: 100%; border-radius: 999px; transition: width .6s cubic-bezier(.4,0,.2,1); }

  @keyframes rc-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  .rc-pulse { animation: rc-pulse 2s infinite; }

  @keyframes rc-fadein { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
  .rc-fadein { animation: rc-fadein .3s ease both; }
  .rc-d1{animation-delay:.05s} .rc-d2{animation-delay:.10s}
  .rc-d3{animation-delay:.15s} .rc-d4{animation-delay:.20s}
`;

/* ── palette ── */
const C = {
  green:  { bg: '#059669', light: '#ecfdf5', border: '#a7f3d0', text: '#047857' },
  blue:   { bg: '#2563eb', light: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' },
  violet: { bg: '#7c3aed', light: '#f5f3ff', border: '#ddd6fe', text: '#6d28d9' },
  amber:  { bg: '#d97706', light: '#fffbeb', border: '#fde68a', text: '#b45309' },
  rose:   { bg: '#e11d48', light: '#fff1f2', border: '#fecdd3', text: '#be123c' },
  indigo: { bg: '#4338ca', light: '#eef2ff', border: '#c7d2fe', text: '#3730a3' },
  teal:   { bg: '#0d9488', light: '#f0fdfa', border: '#99f6e4', text: '#0f766e' },
  slate:  { bg: '#475569', light: '#f8fafc', border: '#e2e8f0', text: '#334155' },
  orange: { bg: '#ea580c', light: '#fff7ed', border: '#fed7aa', text: '#c2410c' },
  purple: { bg: '#9333ea', light: '#faf5ff', border: '#e9d5ff', text: '#7e22ce' },
};

/* ── stat card ── */
const StatCard = ({ icon: Icon, label, value, sub, color = C.slate, onClick, alert: hasAlert, delay = '' }) => (
  <div
    className={`rc-stat rc-fadein ${delay}`}
    style={{ background: color.light, border: `1px solid ${color.border}` }}
    onClick={onClick}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ background: color.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
        <Icon size={14} style={{ color: color.bg }} />
      </div>
      {hasAlert && (
        <span className="rc-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', display: 'block' }} />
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
    className="rc-fadein"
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

/* ── online order status row ── */
const OnlineOrderRow = ({ icon: Icon, label, sub, count, color, isLast }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: isLast ? 'none' : '1px solid #f1f5f9' }}>
    <div style={{ width: 28, height: 28, borderRadius: '50%', background: color.light, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={13} style={{ color: color.bg }} />
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>{label}</div>
      <div style={{ fontSize: 10, color: color.text }}>{sub}</div>
    </div>
    <div style={{ fontSize: 15, fontWeight: 800, color: color.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{count}</div>
  </div>
);

/* ── activity row ── */
const ActivityRow = ({ activity, formatTimeAgo, isLast }) => {
  const map = {
    ORDER:        { Icon: ShoppingCart, color: C.blue },
    SALE:         { Icon: ShoppingBag,  color: C.violet },
    ONLINE_ORDER: { Icon: Package,      color: C.green },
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
const ReceptionistDashboard = ({ setActivePage }) => {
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
      const [allOrders, allSales, allClientOrders, allCustomers, attendanceData] = await Promise.all([
        orderApiService.getAllOrders(token),
        orderApiService.getAllSales(token),
        clientOrderApiService.getAllClientOrders(token),
        orderApiService.getAllCustomers(token),
        attendanceApiService.getTodaysAttendance(token),
      ]);

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const last30Days = new Date(today);
      last30Days.setDate(last30Days.getDate() - 30);

      const todayOrders       = allOrders.filter(o => new Date(o.createdAt) >= today);
      const todaySales        = allSales.filter(s => new Date(s.createdAt) >= today);
      const todayOnlineOrders = allClientOrders.filter(o => new Date(o.orderDate) >= today);
      const last30DaysOrders  = allOrders.filter(o => new Date(o.createdAt) >= last30Days);
      const last30DaysSales   = allSales.filter(s => new Date(s.createdAt) >= last30Days);

      const pendingOrders      = allOrders.filter(o => o.status === 'PENDING').length;
      const paidOrders         = allOrders.filter(o => o.status === 'PAID').length;
      const inProductionOrders = allOrders.filter(o => o.status === 'IN_PRODUCTION').length;
      const deliveredOrders    = allOrders.filter(o => o.status === 'DELIVERED').length;

      const paidOnlineOrders      = allClientOrders.filter(o => o.orderStatus === 'PAID').length;
      const preparingOnlineOrders = allClientOrders.filter(o => o.orderStatus === 'PREPARING').length;
      const readyOnlineOrders     = allClientOrders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length;
      const deliveredOnlineOrders = allClientOrders.filter(o => o.orderStatus === 'DELIVERED').length;

      const todayRevenue = [
        ...todayOrders.filter(o => o.status === 'DELIVERED').map(o => parseFloat(o.totalAmount || 0)),
        ...todaySales.map(s => parseFloat(s.totalAmount || 0)),
        ...todayOnlineOrders.filter(o => o.paymentStatus === 'PAID').map(o => parseFloat(o.totalAmount || 0)),
      ].reduce((s, v) => s + v, 0);

      const last30DaysRevenue = [
        ...last30DaysOrders.filter(o => o.status === 'DELIVERED').map(o => parseFloat(o.totalAmount || 0)),
        ...last30DaysSales.map(s => parseFloat(s.totalAmount || 0)),
        ...allClientOrders.filter(o => new Date(o.orderDate) >= last30Days && o.paymentStatus === 'PAID').map(o => parseFloat(o.totalAmount || 0)),
      ].reduce((s, v) => s + v, 0);

      const todayNewCustomers = allCustomers.filter(c => new Date(c.createdAt) >= today).length;
      const presentToday  = attendanceData.filter(a => a.status === 'PRESENT').length;
      const lateToday     = attendanceData.filter(a => a.status === 'LATE').length;
      const absentToday   = attendanceData.filter(a => a.status === 'ABSENT').length;
      const onLeaveToday  = attendanceData.filter(a => ['ON_LEAVE','SICK_LEAVE'].includes(a.status)).length;

      const recentActivities = [];
      [...allOrders].sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)).slice(0,3).forEach(o =>
        recentActivities.push({ type:'ORDER', title:`New Order ${o.orderNumber}`, description:`${o.customerName} - ${o.totalQuantity} sheets`, timestamp:o.createdAt, performedBy:'Customer' })
      );
      [...allSales].sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)).slice(0,2).forEach(s =>
        recentActivities.push({ type:'SALE', title:`Walk-in Sale ${s.saleNumber}`, description:`${s.totalQuantity} sheets sold`, timestamp:s.createdAt, performedBy:'Walk-in' })
      );
      [...allClientOrders].sort((a,b) => new Date(b.orderDate)-new Date(a.orderDate)).slice(0,2).forEach(o =>
        recentActivities.push({ type:'ONLINE_ORDER', title:`Online Order ${o.orderNumber}`, description:`${o.clientName} - ${o.quantity} sheets`, timestamp:o.orderDate, performedBy:'Online' })
      );
      recentActivities.sort((a,b) => new Date(b.timestamp)-new Date(a.timestamp));

      setStats({
        totalOrders: allOrders.length, pendingOrders, paidOrders, inProductionOrders, deliveredOrders,
        todayOrders: todayOrders.length,
        totalSales: allSales.length, todaySales: todaySales.length,
        totalOnlineOrders: allClientOrders.length, paidOnlineOrders, preparingOnlineOrders, readyOnlineOrders, deliveredOnlineOrders,
        todayOnlineOrders: todayOnlineOrders.length,
        todayRevenue, last30DaysRevenue, avgDailyRevenue: last30DaysRevenue / 30,
        totalCustomers: allCustomers.length, todayNewCustomers,
        totalAttendanceToday: attendanceData.length, presentToday, lateToday, absentToday, onLeaveToday,
        attendanceRate: attendanceData.length > 0 ? (presentToday / attendanceData.length * 100).toFixed(1) : 0,
        recentActivities: recentActivities.slice(0, 5),
      });
    } catch (err) {
      console.error('Dashboard error:', err);
      setError('Failed to load dashboard data: ' + err.message);
    } finally { setLoading(false); setRefreshing(false); }
  };

  const formatCurrency = (amount) => {
    const num = parseFloat(amount || 0);
    if (isNaN(num)) return '0';
    return num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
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
    <div className="rc-card" style={{ padding: 24, textAlign: 'center' }}>
      <AlertTriangle size={28} style={{ color: '#e11d48', margin: '0 auto 8px' }} />
      <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{error}</p>
      <button onClick={() => fetchDashboardData()} style={{ padding: '6px 16px', background: '#4338ca', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
        Try Again
      </button>
    </div>
  );

  const onlineOrdersNeedingAction = stats.paidOnlineOrders + stats.preparingOnlineOrders + stats.readyOnlineOrders;
  const totalTodayTx = stats.todayOrders + stats.todaySales + stats.todayOnlineOrders;

  return (
    <div className="rc-dash" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{DASH_STYLE}</style>

      {/* Header */}
      <div className="rc-fadein" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>Reception Dashboard</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
            Welcome back, <strong style={{ color: '#1e293b' }}>{user?.firstName || 'Receptionist'}</strong> · {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
        <button
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="rc-card"
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: 11, fontWeight: 600, color: '#475569', cursor: 'pointer', background: '#fff', opacity: refreshing ? .6 : 1 }}
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Alert banner */}
      {onlineOrdersNeedingAction > 0 && (
        <AlertBanner
          icon={Package}
          title={`Action required — ${onlineOrdersNeedingAction} online order${onlineOrdersNeedingAction !== 1 ? 's' : ''} need${onlineOrdersNeedingAction === 1 ? 's' : ''} processing`}
          body="Please review and update their status to keep customers informed."
          color={C.orange}
          actions={[{ label: 'Process Orders', onClick: () => setActivePage?.('online-orders') }]}
        />
      )}

      {/* 4 KPI stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
        <StatCard
          icon={BarChart2}
          label="Today's revenue"
          value={`${formatCurrency(stats.todayRevenue)} RWF`}
          sub={`${totalTodayTx} transactions`}
          color={C.green}
          onClick={() => setActivePage?.('orders')}
          delay="rc-d1"
        />
        <StatCard
          icon={ShoppingCart}
          label="Custom orders"
          value={stats.totalOrders}
          sub={`${stats.pendingOrders} pending payment`}
          color={C.blue}
          onClick={() => setActivePage?.('orders')}
          alert={stats.pendingOrders > 0}
          delay="rc-d2"
        />
        <StatCard
          icon={ShoppingBag}
          label="Walk-in sales"
          value={stats.totalSales}
          sub={`${stats.todaySales} today`}
          color={C.violet}
          onClick={() => setActivePage?.('orders')}
          delay="rc-d3"
        />
        <StatCard
          icon={Package}
          label="Online orders"
          value={stats.totalOnlineOrders}
          sub={onlineOrdersNeedingAction > 0 ? `${onlineOrdersNeedingAction} need action` : 'All processed'}
          color={onlineOrdersNeedingAction > 0 ? C.orange : C.slate}
          onClick={() => setActivePage?.('online-orders')}
          alert={onlineOrdersNeedingAction > 0}
          delay="rc-d4"
        />
      </div>

      {/* Customers + Attendance */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
        <div
          className="rc-stat rc-fadein"
          style={{ background: C.indigo.light, border: `1px solid ${C.indigo.border}`, cursor: 'pointer' }}
          onClick={() => setActivePage?.('orders')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ background: C.indigo.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
              <Users size={14} style={{ color: C.indigo.bg }} />
            </div>
            <button
              onClick={e => { e.stopPropagation(); setActivePage?.('orders'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 600, color: C.indigo.text, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              View <ArrowUpRight size={10} />
            </button>
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: C.indigo.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{stats.totalCustomers}</div>
            <div style={{ fontSize: 10, fontWeight: 600, color: C.indigo.text, opacity: .75, textTransform: 'uppercase', letterSpacing: '.5px' }}>Total customers</div>
            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>+{stats.todayNewCustomers} new today</div>
          </div>
        </div>

        <div
          className="rc-stat rc-fadein"
          style={{ background: C.teal.light, border: `1px solid ${C.teal.border}`, cursor: 'pointer' }}
          onClick={() => setActivePage?.('attendance')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ background: C.teal.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
              <Calendar size={14} style={{ color: C.teal.bg }} />
            </div>
            <button
              onClick={e => { e.stopPropagation(); setActivePage?.('attendance'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 600, color: C.teal.text, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              Manage <ArrowUpRight size={10} />
            </button>
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: C.teal.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{stats.attendanceRate}%</div>
            <div style={{ fontSize: 10, fontWeight: 600, color: C.teal.text, opacity: .75, textTransform: 'uppercase', letterSpacing: '.5px' }}>Attendance today</div>
            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{stats.presentToday}/{stats.totalAttendanceToday} present · {stats.lateToday} late</div>
          </div>
        </div>
      </div>

      {/* Custom Orders Status + Online Orders Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>

        {/* Custom Orders Status */}
        <div className="rc-card rc-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={ShoppingCart}
            title="Custom orders status"
            action="View all"
            onAction={() => setActivePage?.('orders')}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {[
              { label: 'Pending',       sub: 'Awaiting payment',  value: stats.pendingOrders,      color: C.amber  },
              { label: 'Paid',          sub: 'Ready for production',value: stats.paidOrders,        color: C.blue   },
              { label: 'In production', sub: 'Being processed',   value: stats.inProductionOrders,  color: C.violet },
              { label: 'Delivered',     sub: 'Completed',         value: stats.deliveredOrders,     color: C.green  },
            ].map(({ label, sub, value, color }) => (
              <div key={label} style={{ background: color.light, border: `1px solid ${color.border}`, borderRadius: 8, padding: '8px 10px' }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: color.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: color.text, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{value}</div>
                <div style={{ fontSize: 10, color: color.bg, marginTop: 1 }}>{sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Online Orders Status */}
        <div className="rc-card rc-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={Package}
            title="Online orders status"
            action="View all"
            onAction={() => setActivePage?.('online-orders')}
          />
          <OnlineOrderRow icon={CheckCircle} label="Paid"             sub="Start preparing"    count={stats.paidOnlineOrders}      color={C.green}  />
          <OnlineOrderRow icon={Clock}       label="Preparing"        sub="In process"         count={stats.preparingOnlineOrders} color={C.blue}   />
          <OnlineOrderRow icon={Truck}       label="Ready for pickup" sub="Notify customer"    count={stats.readyOnlineOrders}     color={C.violet} />
          <OnlineOrderRow icon={Home}        label="Delivered"        sub="Completed"          count={stats.deliveredOnlineOrders} color={C.slate}  isLast />
          {onlineOrdersNeedingAction > 0 && (
            <button
              onClick={() => setActivePage?.('online-orders')}
              style={{ marginTop: 10, width: '100%', padding: '7px 0', borderRadius: 8, background: C.orange.bg, color: '#fff', fontSize: 11, fontWeight: 700, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              Process {onlineOrdersNeedingAction} pending order{onlineOrdersNeedingAction !== 1 ? 's' : ''}
              <ArrowUpRight size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Revenue Performance */}
      <div className="rc-card rc-fadein" style={{ padding: '14px 16px' }}>
        <SectionHead
          icon={BarChart3}
          title="Revenue performance"
          action="View reports"
          onAction={() => setActivePage?.('receptionist-reports')}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 6 }}>
          {[
            { label: "Today's revenue",  sub: `${totalTodayTx} transactions`, value: `${formatCurrency(stats.todayRevenue)} RWF`,         color: C.green  },
            { label: 'Last 30 days',     sub: 'Total revenue',                value: `${formatCurrency(stats.last30DaysRevenue)} RWF`,    color: C.blue   },
            { label: 'Daily average',    sub: 'Per day (30 days)',             value: `${formatCurrency(stats.avgDailyRevenue)} RWF`,      color: C.violet },
          ].map(({ label, sub, value, color }) => (
            <div key={label} style={{ background: color.light, border: `1px solid ${color.border}`, borderRadius: 8, padding: '10px 12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 600, color: color.text, textTransform: 'uppercase', letterSpacing: '.4px' }}>{label}</span>
                <DollarSign size={11} style={{ color: color.bg }} />
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, color: color.text, fontFamily: "'Plus Jakarta Sans', sans-serif", lineHeight: 1.2 }}>{value}</div>
              <div style={{ fontSize: 10, color: color.bg, marginTop: 2 }}>{sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rc-card rc-fadein" style={{ padding: '14px 16px' }}>
        <SectionHead icon={Zap} title="Quick actions" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {[
            { icon: ShoppingCart, label: 'Create order',     page: 'orders',        color: C.blue   },
            { icon: ShoppingBag,  label: 'New sale',         page: 'orders',        color: C.violet },
            { icon: Package,      label: 'Online orders',    page: 'online-orders', color: C.orange },
            { icon: Calendar,     label: 'Mark attendance',  page: 'attendance',    color: C.teal   },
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
      <div className="rc-card rc-fadein" style={{ padding: '14px 16px' }}>
        <SectionHead icon={Clock} title="Recent activity" />
        {stats.recentActivities?.length > 0 ? (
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
            No recent activities
          </div>
        )}
      </div>

      {/* System status strip */}
      <div
        className="rc-fadein"
        style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center' }}
      >
        {[
          { label: 'Order processing', val: 'Operational' },
          { label: 'Sales system',     val: 'Active'       },
          { label: 'Customer portal',  val: 'Online'       },
        ].map(({ label, val }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1 }}>
            <span className="rc-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', flexShrink: 0, display: 'block' }} />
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

export default ReceptionistDashboard;