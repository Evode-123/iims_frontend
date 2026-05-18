import React, { useState, useEffect } from 'react';
import {
  DollarSign, TrendingUp, TrendingDown, AlertTriangle, CheckCircle,
  Clock, FileText, Users, CreditCard, BarChart3, Activity,
  ArrowUpRight, Loader, RefreshCw, Briefcase,
  Calculator, PieChart, TrendingDown as TrendingDownIcon, ChevronRight,
  Zap
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';

/* ── style block ── */
const DASH_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

  .ac-dash { font-family: 'Inter', sans-serif; }
  .ac-dash .num { font-family: 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }

  .ac-card {
    background: #fff;
    border: 1px solid #dde3ec;
    border-radius: 12px;
    transition: box-shadow .18s, transform .18s;
  }
  .ac-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.08); transform: translateY(-1px); }

  .ac-stat {
    border-radius: 10px;
    padding: 12px 14px;
    display: flex; flex-direction: column; gap: 6px;
    cursor: pointer;
    border: 1px solid transparent;
    transition: box-shadow .18s, transform .18s;
  }
  .ac-stat:hover { box-shadow: 0 6px 20px rgba(0,0,0,.11); transform: translateY(-2px); }

  .ac-pill {
    display: inline-flex; align-items: center; gap: 3px;
    padding: 2px 7px; border-radius: 20px; font-size: 10px; font-weight: 600;
  }

  .ac-bar { height: 5px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .ac-fill { height: 100%; border-radius: 999px; transition: width .6s cubic-bezier(.4,0,.2,1); }

  @keyframes ac-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  .ac-pulse { animation: ac-pulse 2s infinite; }

  @keyframes ac-fadein { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
  .ac-fadein { animation: ac-fadein .3s ease both; }
  .ac-d1{animation-delay:.05s} .ac-d2{animation-delay:.10s}
  .ac-d3{animation-delay:.15s} .ac-d4{animation-delay:.20s}
`;

/* ── palette ── */
const C = {
  teal:   { bg: '#0d9488', light: '#f0fdfa', border: '#99f6e4', text: '#0f766e' },
  violet: { bg: '#7c3aed', light: '#f5f3ff', border: '#ddd6fe', text: '#6d28d9' },
  amber:  { bg: '#d97706', light: '#fffbeb', border: '#fde68a', text: '#b45309' },
  emerald:{ bg: '#059669', light: '#ecfdf5', border: '#a7f3d0', text: '#047857' },
  rose:   { bg: '#e11d48', light: '#fff1f2', border: '#fecdd3', text: '#be123c' },
  slate:  { bg: '#475569', light: '#f8fafc', border: '#e2e8f0', text: '#334155' },
  indigo: { bg: '#4338ca', light: '#eef2ff', border: '#c7d2fe', text: '#3730a3' },
  blue:   { bg: '#2563eb', light: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' },
};

/* ── stat card ── */
const StatCard = ({ icon: Icon, label, value, sub, color = C.slate, onClick, alert: hasAlert, delay = '' }) => (
  <div
    className={`ac-stat ac-fadein ${delay}`}
    style={{ background: color.light, border: `1px solid ${color.border}` }}
    onClick={onClick}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ background: color.bg + '18', borderRadius: 7, padding: 6, display: 'inline-flex' }}>
        <Icon size={14} style={{ color: color.bg }} />
      </div>
      {hasAlert && (
        <span className="ac-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', display: 'block' }} />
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
    className="ac-fadein"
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

/* ── activity row ── */
const ActivityRow = ({ activity, formatCurrency, formatTimeAgo, isLast }) => {
  const isReceivable = activity.type === 'RECEIVABLE_PAYMENT';
  const col = isReceivable ? C.emerald : C.blue;
  const Icon = isReceivable ? DollarSign : CreditCard;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: isLast ? 'none' : '1px solid #f1f5f9' }}>
      <div style={{ width: 28, height: 28, borderRadius: '50%', background: col.light, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={13} style={{ color: col.bg }} />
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
const AccountantDashboard = ({ setActivePage }) => {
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
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      const [receivables, payables, cashFlowData, profitLossData, receivablesSummary, payablesSummary] = await Promise.all([
        orderApiService.getAllAccountsReceivable(token),
        orderApiService.getAllAccountsPayable(token),
        orderApiService.getCashFlowStatement(token, startOfMonth.toISOString(), endOfMonth.toISOString()),
        orderApiService.getProfitLossStatement(token, startOfMonth.toISOString(), endOfMonth.toISOString()),
        orderApiService.getAccountsReceivableSummary(token),
        orderApiService.getAccountsPayableSummary(token),
      ]);

      const unpaidReceivables = receivables.filter(ar => ['PENDING','OVERDUE','PARTIAL_PAID'].includes(ar.status));
      const overdueReceivables = receivables.filter(ar => ar.status === 'OVERDUE');
      const unpaidPayables = payables.filter(ap => ['PENDING','OVERDUE','PARTIAL_PAID'].includes(ap.status));
      const overduePayables = payables.filter(ap => ap.status === 'OVERDUE');

      const totalReceivablesAmount = unpaidReceivables.reduce((s, ar) => s + parseFloat(ar.balanceDue || 0), 0);
      const totalOverdueReceivables = overdueReceivables.reduce((s, ar) => s + parseFloat(ar.balanceDue || 0), 0);
      const totalPayablesAmount = unpaidPayables.reduce((s, ap) => s + parseFloat(ap.balanceDue || 0), 0);
      const totalOverduePayables = overduePayables.reduce((s, ap) => s + parseFloat(ap.balanceDue || 0), 0);

      const recentActivities = [];
      receivables.slice(0, 5).forEach(ar => {
        if (ar.paymentHistory?.length > 0) {
          const last = ar.paymentHistory[ar.paymentHistory.length - 1];
          recentActivities.push({ type: 'RECEIVABLE_PAYMENT', title: 'Payment received', description: `${ar.customerName} paid ${formatCurrency(last.amountPaid)} RWF`, performedBy: last.recordedBy || 'System', timestamp: last.paymentDate });
        }
      });
      payables.slice(0, 5).forEach(ap => {
        if (ap.paymentHistory?.length > 0) {
          const last = ap.paymentHistory[ap.paymentHistory.length - 1];
          recentActivities.push({ type: 'PAYABLE_PAYMENT', title: 'Payment made', description: `Paid ${formatCurrency(last.amountPaid)} RWF to ${ap.vendorName}`, performedBy: last.recordedBy || 'System', timestamp: last.paymentDate });
        }
      });
      recentActivities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      setStats({
        totalReceivables: totalReceivablesAmount,
        unpaidReceivablesCount: unpaidReceivables.length,
        overdueReceivablesCount: overdueReceivables.length,
        totalOverdueReceivables,
        receivablesSummary,
        totalPayables: totalPayablesAmount,
        unpaidPayablesCount: unpaidPayables.length,
        overduePayablesCount: overduePayables.length,
        totalOverduePayables,
        payablesSummary,
        cashPosition: cashFlowData.endingCashBalance,
        netCashFlow: cashFlowData.netCashFlow,
        totalInflow: cashFlowData.cashInflows.totalCashInflow,
        totalOutflow: cashFlowData.cashOutflows.totalCashOutflow,
        netProfit: profitLossData.netProfit,
        netProfitMargin: profitLossData.netProfitMargin,
        totalRevenue: profitLossData.revenue.totalRevenue,
        totalExpenses: profitLossData.costOfGoodsSold.totalCOGS + profitLossData.operatingExpenses.totalOperatingExpenses,
        grossProfit: profitLossData.grossProfit,
        grossProfitMargin: profitLossData.grossProfitMargin,
        recentActivities: recentActivities.slice(0, 8),
        criticalAlerts: overdueReceivables.length + overduePayables.length,
      });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data: ' + err.message);
    } finally { setLoading(false); setRefreshing(false); }
  };

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-RW', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount || 0);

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
    <div className="ac-card" style={{ padding: 24, textAlign: 'center' }}>
      <AlertTriangle size={28} style={{ color: '#e11d48', margin: '0 auto 8px' }} />
      <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{error}</p>
      <button onClick={() => fetchDashboardData()} style={{ padding: '6px 16px', background: '#4338ca', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
        Try Again
      </button>
    </div>
  );

  const expenseRatio = stats?.totalRevenue > 0
    ? Math.min(100, (stats.totalExpenses / stats.totalRevenue) * 100)
    : 0;
  const outflowRatio = stats?.totalInflow > 0
    ? Math.min(100, (stats.totalOutflow / stats.totalInflow) * 100)
    : 0;

  return (
    <div className="ac-dash" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <style>{DASH_STYLE}</style>

      {/* Header */}
      <div className="ac-fadein" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>
            Financial Dashboard
          </h1>
          <p style={{ fontSize: 11, color: '#64748b', margin: '2px 0 0' }}>
            Welcome back, <strong style={{ color: '#1e293b' }}>{user?.firstName || 'Accountant'}</strong> · {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <button
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="ac-card"
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: 11, fontWeight: 600, color: '#475569', cursor: 'pointer', background: '#fff', opacity: refreshing ? .6 : 1 }}
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Alert banner */}
      {stats?.criticalAlerts > 0 && (
        <AlertBanner
          icon={AlertTriangle}
          title={`Action required — ${stats.criticalAlerts} overdue account${stats.criticalAlerts !== 1 ? 's' : ''} need immediate attention`}
          body={`${stats.overdueReceivablesCount > 0 ? `${stats.overdueReceivablesCount} receivable${stats.overdueReceivablesCount !== 1 ? 's' : ''}` : ''}${stats.overdueReceivablesCount > 0 && stats.overduePayablesCount > 0 ? ' · ' : ''}${stats.overduePayablesCount > 0 ? `${stats.overduePayablesCount} payable${stats.overduePayablesCount !== 1 ? 's' : ''}` : ''} past due date`}
          color={C.amber}
          actions={[
            ...(stats.overdueReceivablesCount > 0 ? [{ label: 'Receivables', onClick: () => setActivePage?.('accountant') }] : []),
            ...(stats.overduePayablesCount > 0 ? [{ label: 'Payables', onClick: () => setActivePage?.('accounts-payable') }] : []),
          ]}
        />
      )}

      {/* 4 KPI stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
        <StatCard
          icon={stats?.netProfit >= 0 ? TrendingUp : TrendingDown}
          label="Net profit (MTD)"
          value={`${stats?.netProfit >= 0 ? '+' : ''}${formatCurrency(stats?.netProfit || 0)}`}
          sub={`Margin: ${(stats?.netProfitMargin || 0).toFixed(1)}%`}
          color={stats?.netProfit >= 0 ? C.emerald : C.rose}
          onClick={() => setActivePage?.('profit-loss')}
          delay="ac-d1"
        />
        <StatCard
          icon={CreditCard}
          label="Cash position"
          value={formatCurrency(stats?.cashPosition || 0)}
          sub={`${stats?.netCashFlow >= 0 ? '+' : ''}${formatCurrency(stats?.netCashFlow || 0)} this month`}
          color={C.blue}
          onClick={() => setActivePage?.('cash-flow')}
          delay="ac-d2"
        />
        <StatCard
          icon={Users}
          label="Accounts receivable"
          value={formatCurrency(stats?.totalReceivables || 0)}
          sub={`${stats?.unpaidReceivablesCount || 0} unpaid · ${stats?.overdueReceivablesCount || 0} overdue`}
          color={C.violet}
          onClick={() => setActivePage?.('accountant')}
          alert={stats?.overdueReceivablesCount > 0}
          delay="ac-d3"
        />
        <StatCard
          icon={Briefcase}
          label="Accounts payable"
          value={formatCurrency(stats?.totalPayables || 0)}
          sub={`${stats?.unpaidPayablesCount || 0} unpaid · ${stats?.overduePayablesCount || 0} overdue`}
          color={C.amber}
          onClick={() => setActivePage?.('accounts-payable')}
          alert={stats?.overduePayablesCount > 0}
          delay="ac-d4"
        />
      </div>

      {/* Revenue vs Expenses */}
      <div className="ac-card ac-fadein" style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <BarChart3 size={13} style={{ color: '#64748b' }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>Revenue vs expenses (MTD)</span>
          </div>
          <button
            onClick={() => setActivePage?.('profit-loss')}
            style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 600, color: '#4338ca', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            View P&L <ArrowUpRight size={11} />
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Revenue</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#047857', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{formatCurrency(stats?.totalRevenue || 0)}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Expenses</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#be123c', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{formatCurrency(stats?.totalExpenses || 0)}</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#64748b' }}>
            <span>Revenue</span><span>100%</span>
          </div>
          <div className="ac-bar"><div className="ac-fill" style={{ width: '100%', background: '#059669' }} /></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#64748b' }}>
            <span>Expenses</span>
            <span>{expenseRatio.toFixed(1)}%</span>
          </div>
          <div className="ac-bar"><div className="ac-fill" style={{ width: `${expenseRatio}%`, background: '#e11d48' }} /></div>
        </div>
      </div>

      {/* Cash Flow + Profitability */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>

        {/* Cash Flow */}
        <div className="ac-card ac-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={Activity}
            title="Cash flow (this month)"
            action="Details"
            onAction={() => setActivePage?.('cash-flow')}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#059669', display: 'block' }} />
                  <span style={{ fontSize: 11, color: '#475569' }}>Inflows</span>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#047857' }}>+{formatCurrency(stats?.totalInflow || 0)}</span>
              </div>
              <div className="ac-bar"><div className="ac-fill" style={{ width: '100%', background: '#059669' }} /></div>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#e11d48', display: 'block' }} />
                  <span style={{ fontSize: 11, color: '#475569' }}>Outflows</span>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#be123c' }}>-{formatCurrency(stats?.totalOutflow || 0)}</span>
              </div>
              <div className="ac-bar"><div className="ac-fill" style={{ width: `${outflowRatio}%`, background: '#e11d48' }} /></div>
            </div>
            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#64748b' }}>Net cash flow</span>
              <span style={{ fontSize: 15, fontWeight: 700, color: stats?.netCashFlow >= 0 ? '#047857' : '#be123c', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                {stats?.netCashFlow >= 0 ? '+' : ''}{formatCurrency(stats?.netCashFlow || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Profitability */}
        <div className="ac-card ac-fadein" style={{ padding: '14px 16px' }}>
          <SectionHead
            icon={PieChart}
            title="Profitability (this month)"
            action="Details"
            onAction={() => setActivePage?.('profit-loss')}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
            <div style={{ background: C.emerald.light, border: `1px solid ${C.emerald.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.emerald.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Gross profit</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#047857', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{formatCurrency(stats?.grossProfit || 0)}</div>
              <div style={{ fontSize: 10, color: C.emerald.bg, marginTop: 1 }}>Margin: {(stats?.grossProfitMargin || 0).toFixed(1)}%</div>
            </div>
            <div style={{ background: stats?.netProfit >= 0 ? C.emerald.light : C.rose.light, border: `1px solid ${stats?.netProfit >= 0 ? C.emerald.border : C.rose.border}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: stats?.netProfit >= 0 ? C.emerald.text : C.rose.text, textTransform: 'uppercase', letterSpacing: '.4px', marginBottom: 2 }}>Net profit</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: stats?.netProfit >= 0 ? '#047857' : '#be123c', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{formatCurrency(stats?.netProfit || 0)}</div>
              <div style={{ fontSize: 10, color: stats?.netProfit >= 0 ? C.emerald.bg : C.rose.bg, marginTop: 1 }}>Margin: {(stats?.netProfitMargin || 0).toFixed(1)}%</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <TrendingUp size={11} style={{ color: '#059669' }} />
                <span style={{ fontSize: 11, color: '#065f46' }}>Total revenue</span>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#047857' }}>{formatCurrency(stats?.totalRevenue || 0)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <TrendingDownIcon size={11} style={{ color: '#e11d48' }} />
                <span style={{ fontSize: 11, color: '#9f1239' }}>Total expenses</span>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#be123c' }}>{formatCurrency(stats?.totalExpenses || 0)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="ac-card ac-fadein" style={{ padding: '14px 16px' }}>
        <SectionHead icon={Zap} title="Quick actions" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {[
            { icon: Users,    label: 'Receivables',   page: 'accountant',       color: C.violet  },
            { icon: Briefcase,label: 'Payables',       page: 'accounts-payable', color: C.amber   },
            { icon: CreditCard,label: 'Cash flow',     page: 'cash-flow',        color: C.blue    },
            { icon: FileText, label: 'P&L statement',  page: 'profit-loss',      color: C.emerald },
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
      <div className="ac-card ac-fadein" style={{ padding: '14px 16px' }}>
        <SectionHead icon={Clock} title="Recent financial activity" />
        {stats?.recentActivities?.length > 0 ? (
          stats.recentActivities.map((activity, i) => (
            <ActivityRow
              key={i}
              activity={activity}
              formatCurrency={formatCurrency}
              formatTimeAgo={formatTimeAgo}
              isLast={i === stats.recentActivities.length - 1}
            />
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '16px 0', fontSize: 11, color: '#94a3b8' }}>
            No recent financial activities
          </div>
        )}
      </div>

      {/* System status strip */}
      <div
        className="ac-fadein"
        style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 0 }}
      >
        {[
          { label: 'Financial tracking', val: 'Operational' },
          { label: 'Payment processing', val: 'Active' },
          { label: 'Data sync', val: 'Up to date' },
        ].map(({ label, val }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, flex: 1 }}>
            <span className="ac-pulse" style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', flexShrink: 0, display: 'block' }} />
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

export default AccountantDashboard;