import React, { useState, useEffect } from 'react';
import {
  Package, TrendingUp, Clock, FileText, BarChart3, Activity,
  ArrowUpRight, Loader, RefreshCw, CheckCircle, AlertTriangle,
  PlayCircle, ShoppingCart, Target, Calendar, Award,
  ClipboardList, Zap, Users, TrendingDown, ChevronRight,
  Layers, Gauge, Cpu
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import orderApiService from '../../services/orderApiService';
import taskApiService from '../../services/taskApiService';

/* ── tiny style block injected once ── */
const DASH_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

  .pm-dash { font-family: 'Inter', sans-serif; }
  .pm-dash .num { font-family: 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }

  .pm-card {
    background: #fff;
    border: 1px solid #dde3ec;
    border-radius: 14px;
    transition: box-shadow .18s, transform .18s;
  }
  .pm-card:hover { box-shadow: 0 6px 24px rgba(0,0,0,.09); transform: translateY(-1px); }

  .pm-stat-card {
    border-radius: 12px;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    transition: box-shadow .18s, transform .18s;
    cursor: pointer;
    border: 1.5px solid transparent;
  }
  .pm-stat-card:hover { box-shadow: 0 8px 28px rgba(0,0,0,.13); transform: translateY(-2px); }

  .pm-pill {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 2px 8px; border-radius: 20px; font-size: 11px; font-weight: 600;
  }

  .pm-progress-bar {
    height: 6px; border-radius: 999px; background: #e2e8f0; overflow: hidden;
  }
  .pm-progress-fill {
    height: 100%; border-radius: 999px;
    transition: width .6s cubic-bezier(.4,0,.2,1);
  }

  @keyframes pm-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
  .pm-pulse { animation: pm-pulse 2s infinite; }

  @keyframes pm-fadein { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
  .pm-fadein { animation: pm-fadein .35s ease both; }
  .pm-fadein-1 { animation-delay: .05s; }
  .pm-fadein-2 { animation-delay: .10s; }
  .pm-fadein-3 { animation-delay: .15s; }
  .pm-fadein-4 { animation-delay: .20s; }
  .pm-fadein-5 { animation-delay: .25s; }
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
  sky:    { bg: '#0284c7', light: '#f0f9ff', border: '#bae6fd', text: '#0369a1' },
};

/* ── reusable stat card ── */
const StatCard = ({ icon: Icon, label, value, sub, color = C.slate, onClick, alert, delay = '' }) => (
  <div
    className={`pm-stat-card pm-fadein ${delay}`}
    style={{ background: color.light, border: `1px solid ${color.border}` }}
    onClick={onClick}
  >
    <div className="flex items-center justify-between">
      <div style={{ background: color.bg + '18', borderRadius: 8, padding: 7, display:'inline-flex' }}>
        <Icon size={15} style={{ color: color.bg }} />
      </div>
      {alert && (
        <span className="pm-pulse" style={{ width:7, height:7, borderRadius:'50%', background:'#ef4444', display:'block' }} />
      )}
    </div>
    <div>
      <div className="syne" style={{ fontSize: 22, fontWeight: 800, color: color.text, lineHeight: 1.1 }}>
        {value}
      </div>
      <div style={{ fontSize: 11, fontWeight: 600, color: color.text, opacity: .75, textTransform:'uppercase', letterSpacing:'.5px' }}>
        {label}
      </div>
      {sub && (
        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{sub}</div>
      )}
    </div>
  </div>
);

/* ── section header ── */
const SectionHead = ({ icon: Icon, title, action, onAction }) => (
  <div className="flex items-center justify-between mb-3">
    <div className="flex items-center gap-2">
      <Icon size={15} style={{ color: '#64748b' }} />
      <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', letterSpacing: '.2px' }}>{title}</span>
    </div>
    {action && (
      <button
        onClick={onAction}
        className="flex items-center gap-1"
        style={{ fontSize: 11, fontWeight: 600, color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer' }}
      >
        {action} <ChevronRight size={12} />
      </button>
    )}
  </div>
);

/* ── alert banner ── */
const AlertBanner = ({ icon: Icon, title, body, cta, onCta, color }) => (
  <div
    className="pm-fadein flex items-start gap-3 rounded-xl p-4"
    style={{ background: `linear-gradient(135deg, ${color.bg}, ${color.bg}dd)`, color: '#fff' }}
  >
    <div style={{ background: 'rgba(255,255,255,.18)', borderRadius: 8, padding: 8, flexShrink: 0 }}>
      <Icon size={18} color="#fff" />
    </div>
    <div className="flex-1 min-w-0">
      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2 }}>{title}</div>
      <div style={{ fontSize: 12, opacity: .88, lineHeight: 1.5 }}>{body}</div>
    </div>
    <button
      onClick={onCta}
      className="flex items-center gap-1 flex-shrink-0"
      style={{
        background: 'rgba(255,255,255,.2)', border: '1px solid rgba(255,255,255,.3)',
        borderRadius: 8, padding: '5px 10px', fontSize: 11, fontWeight: 700,
        color: '#fff', cursor: 'pointer', whiteSpace: 'nowrap'
      }}
    >
      {cta} <ArrowUpRight size={12} />
    </button>
  </div>
);

/* ── shift bar ── */
const ShiftBar = ({ label, time, score, color, isLeading }) => (
  <div
    className="pm-card"
    style={{ padding: '14px 16px', borderLeft: `3px solid ${color.bg}` }}
  >
    <div className="flex items-center justify-between mb-2">
      <div>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>{label}</span>
          {isLeading && score > 0 && (
            <span className="pm-pill" style={{ background: color.light, color: color.text }}>
              <Award size={9} /> Leading
            </span>
          )}
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>{time}</div>
      </div>
      <div className="syne" style={{ fontSize: 20, fontWeight: 800, color: color.text }}>{score}</div>
    </div>
    <div className="pm-progress-bar">
      <div className="pm-progress-fill" style={{ width: `${score}%`, background: color.bg }} />
    </div>
    <div style={{ marginTop: 4, fontSize: 10, color: color.text, fontWeight: 600 }}>
      {score >= 80 ? '✦ Excellent' : score >= 60 ? '▸ Good' : score > 0 ? '▼ Needs improvement' : 'No data yet'}
    </div>
  </div>
);

/* ── order row ── */
const OrderRow = ({ order, status }) => {
  const isActive = status === 'active';
  const col = isActive ? C.emerald : C.amber;
  return (
    <div className="flex items-center gap-3 py-2 border-b last:border-0" style={{ borderColor: '#f1f5f9' }}>
      <div style={{ width:28, height:28, borderRadius:8, background: col.light, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        {isActive
          ? <PlayCircle size={13} style={{ color: col.bg }} />
          : <Clock size={13} style={{ color: col.bg }} />}
      </div>
      <div className="flex-1 min-w-0">
        <div style={{ fontSize: 12, fontWeight: 600, color: '#1e293b' }}>
          {order.orderNumber || `Order #${order.id}`}
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>
          {order.totalPieces || order.quantity || 0} sheets · {order.customerName || '—'}
        </div>
      </div>
      <span className="pm-pill" style={{ background: col.light, color: col.text }}>
        {isActive ? 'In Production' : 'Ready'}
      </span>
    </div>
  );
};

/* ══════════════════════════════════════════
   MAIN DASHBOARD
══════════════════════════════════════════ */
const ProductionManagerDashboard = ({ setActivePage }) => {
  const { user, token } = useAuth();
  const [loading,           setLoading]           = useState(true);
  const [refreshing,        setRefreshing]        = useState(false);
  const [stats,             setStats]             = useState(null);
  const [productionCapacity,setProductionCapacity]= useState(null);
  const [orders,            setOrders]            = useState({ paid: [], inProgress: [] });
  const [taskStats,         setTaskStats]         = useState({
    totalTasks:0, assignedTasks:0, inProgressTasks:0,
    completedToday:0, overdueTasks:0, avgPerformance:0,
    morningShiftPerf:0, afternoonShiftPerf:0
  });
  const [error, setError] = useState('');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const [invStats, capacity] = await Promise.all([
        inventoryApiService.getInventoryStatistics(token),
        inventoryApiService.getProductionCapacity(token),
      ]);
      setStats(invStats);
      setProductionCapacity(capacity);

      try {
        const [paid, inProg] = await Promise.all([
          orderApiService.getOrdersByStatus(token, 'PAID'),
          orderApiService.getInProgressOrders(token),
        ]);
        setOrders({ paid: paid || [], inProgress: inProg || [] });
      } catch { setOrders({ paid: [], inProgress: [] }); }

      try {
        const today     = new Date().toISOString().split('T')[0];
        const monthAgo  = new Date(); monthAgo.setMonth(monthAgo.getMonth() - 1);
        const maStr     = monthAgo.toISOString().split('T')[0];

        const [allTasks, morning, afternoon, overdue] = await Promise.all([
          taskApiService.getTasksByDateRange(token, maStr, today),
          taskApiService.getTodaysActiveTasksForShift(token, 'MORNING'),
          taskApiService.getTodaysActiveTasksForShift(token, 'AFTERNOON'),
          taskApiService.getOverdueTasks(token),
        ]);

        const todayT  = allTasks.filter(t => t.taskDate === today);
        const compAll = allTasks.filter(t => t.status === 'COMPLETED');
        const avg     = compAll.length ? compAll.reduce((s,t) => s+(t.performanceScore||0),0)/compAll.length : 0;
        const mComp   = allTasks.filter(t => t.assignedShift==='MORNING'&&t.status==='COMPLETED');
        const aComp   = allTasks.filter(t => t.assignedShift==='AFTERNOON'&&t.status==='COMPLETED');
        const mPerf   = mComp.length ? mComp.reduce((s,t)=>s+(t.performanceScore||0),0)/mComp.length : 0;
        const aPerf   = aComp.length ? aComp.reduce((s,t)=>s+(t.performanceScore||0),0)/aComp.length : 0;
        const todayActive = [...morning, ...afternoon];

        setTaskStats({
          totalTasks:        todayActive.length,
          assignedTasks:     todayActive.filter(t=>t.status==='ASSIGNED').length,
          inProgressTasks:   todayActive.filter(t=>t.status==='IN_PROGRESS').length,
          completedToday:    todayT.filter(t=>t.status==='COMPLETED').length,
          overdueTasks:      overdue.length,
          avgPerformance:    Math.round(avg*10)/10,
          morningShiftPerf:  Math.round(mPerf*10)/10,
          afternoonShiftPerf:Math.round(aPerf*10)/10,
        });
      } catch { /* task stats optional */ }
    } catch (err) {
      setError('Failed to load dashboard: ' + err.message);
    } finally { setLoading(false); setRefreshing(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader className="animate-spin text-indigo-600" size={32} />
    </div>
  );

  if (error) return (
    <div className="pm-card p-6 text-center">
      <AlertTriangle size={32} className="mx-auto mb-2 text-rose-500" />
      <p className="text-sm text-gray-600 mb-3">{error}</p>
      <button onClick={()=>fetchData()} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold">
        Retry
      </button>
    </div>
  );

  const pendingCount  = orders.paid?.length || 0;
  const activeCount   = orders.inProgress?.length || 0;
  const pendingSheets = orders.paid?.reduce((s,o)=>s+(o.totalPieces||o.quantity||0),0)||0;

  const matLen  = productionCapacity?.availableMaterialLength
                    ? parseFloat(productionCapacity.availableMaterialLength).toFixed(0)
                    : '0';
  const maxSh   = productionCapacity?.maxSheetsPossible?.toLocaleString() || '0';
  const coils   = productionCapacity?.numberOfAvailableCoils || 0;

  const mLeading = taskStats.morningShiftPerf > taskStats.afternoonShiftPerf;
  const aLeading = taskStats.afternoonShiftPerf > taskStats.morningShiftPerf;

  return (
    <div className="pm-dash space-y-2">
      <style>{DASH_STYLE}</style>

      {/* ── Header ── */}
      <div className="flex items-center justify-between pm-fadein">
        <div>
          <h1 className="syne" style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight:1.2 }}>
            Production Dashboard
          </h1>
          <p style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
            Welcome back, <strong style={{color:'#1e293b'}}>{user?.firstName || 'Manager'}</strong> ·{' '}
            {new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
          </p>
        </div>
        <button
          onClick={()=>fetchData(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 pm-card"
          style={{ padding:'6px 12px', fontSize:12, fontWeight:600, color:'#475569', cursor:'pointer', background:'#fff' }}
        >
          <RefreshCw size={13} className={refreshing?'animate-spin':''} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* ── Alert banners ── */}
      {pendingCount > 0 && (
        <AlertBanner
          icon={ShoppingCart}
          title={`${pendingCount} order${pendingCount>1?'s':''} ready for production`}
          body={`${pendingSheets} sheets total are waiting to be started.`}
          cta="Start Production"
          onCta={()=>setActivePage?.('production-orders')}
          color={C.amber}
        />
      )}
      {taskStats.overdueTasks > 0 && (
        <AlertBanner
          icon={AlertTriangle}
          title={`${taskStats.overdueTasks} overdue task${taskStats.overdueTasks>1?'s':''}`}
          body="Some tasks have exceeded their expected completion dates."
          cta="Review Tasks"
          onCta={()=>setActivePage?.('production-orders')}
          color={C.rose}
        />
      )}

      {/* ── 5 KPI stat cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard icon={Layers}    label="Available Material"    value={`${matLen}m`}   sub={`${coils} coils`}                     color={C.sky}    delay="pm-fadein-1" onClick={()=>setActivePage?.('production')} />
        <StatCard icon={Gauge}     label="Max Capacity"          value={maxSh}           sub="sheets possible"                      color={C.violet} delay="pm-fadein-2" onClick={()=>setActivePage?.('production')} />
        <StatCard icon={Clock}     label="Pending Production"    value={pendingCount}    sub={`${pendingSheets} sheets`}            color={C.amber}  delay="pm-fadein-3" alert={pendingCount>0} onClick={()=>setActivePage?.('production-orders')} />
        <StatCard icon={PlayCircle} label="In Production"        value={activeCount}     sub={activeCount>0?'Active':'No active'}   color={C.emerald} delay="pm-fadein-4" onClick={()=>setActivePage?.('production-orders')} />
        <StatCard icon={Award}     label="Avg Task Performance"  value={taskStats.avgPerformance} sub="out of 100"                  color={C.indigo} delay="pm-fadein-5" onClick={()=>setActivePage?.('production-orders')} />
      </div>

      {/* ── Task + Shift row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Task overview */}
        <div className="pm-card p-4 pm-fadein">
          <SectionHead
            icon={ClipboardList}
            title="Task Overview — Today"
            action="View All"
            onAction={()=>setActivePage?.('production-orders')}
          />
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: Clock,        label: 'Assigned',  value: taskStats.assignedTasks,   col: C.sky    },
              { icon: Zap,          label: 'In Progress',value: taskStats.inProgressTasks, col: C.violet },
              { icon: CheckCircle,  label: 'Completed', value: taskStats.completedToday,  col: C.emerald },
              { icon: AlertTriangle,label: 'Overdue',   value: taskStats.overdueTasks,    col: taskStats.overdueTasks>0?C.rose:C.slate },
            ].map(({ icon: Icon, label, value, col }) => (
              <div
                key={label}
                style={{ background: col.light, border:`1px solid ${col.border}`, borderRadius:10, padding:'10px 12px' }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon size={12} style={{ color: col.bg }} />
                  <span style={{ fontSize:10, fontWeight:600, color:col.text, textTransform:'uppercase', letterSpacing:'.5px' }}>{label}</span>
                </div>
                <div className="syne" style={{ fontSize:24, fontWeight:800, color:col.text }}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Shift performance */}
        <div className="pm-card p-4 pm-fadein">
          <SectionHead icon={Users} title="Shift Performance" />
          <div className="space-y-3">
            <ShiftBar label="Morning Shift"   time="6 AM – 2 PM"   score={taskStats.morningShiftPerf}   color={C.amber}  isLeading={mLeading} />
            <ShiftBar label="Afternoon Shift" time="2 PM – 10 PM"  score={taskStats.afternoonShiftPerf} color={C.violet} isLeading={aLeading} />
          </div>
          {taskStats.morningShiftPerf > 0 && taskStats.afternoonShiftPerf > 0 && (
            <div style={{ marginTop:10, padding:'8px 12px', background:'#f8fafc', borderRadius:8, fontSize:11, color:'#475569', textAlign:'center' }}>
              {mLeading
                ? `☀ Morning leads by ${(taskStats.morningShiftPerf-taskStats.afternoonShiftPerf).toFixed(1)} pts`
                : aLeading
                  ? `🌙 Afternoon leads by ${(taskStats.afternoonShiftPerf-taskStats.morningShiftPerf).toFixed(1)} pts`
                  : '⚖ Both shifts are tied'}
            </div>
          )}
        </div>
      </div>

      {/* ── Orders + Production Records row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Orders overview */}
        <div className="pm-card p-4 pm-fadein">
          <SectionHead
            icon={ShoppingCart}
            title="Orders Overview"
            action="View All"
            onAction={()=>setActivePage?.('production-orders')}
          />

          {/* Two summary chips */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div style={{ background:C.amber.light, border:`1px solid ${C.amber.border}`, borderRadius:10, padding:'10px 12px' }}>
              <div style={{ fontSize:10, fontWeight:600, color:C.amber.text, textTransform:'uppercase', letterSpacing:'.5px', marginBottom:2 }}>Ready</div>
              <div className="syne" style={{ fontSize:22, fontWeight:800, color:C.amber.text }}>{pendingCount}</div>
              <div style={{ fontSize:11, color:C.amber.text, opacity:.7 }}>{pendingSheets} sheets</div>
            </div>
            <div style={{ background:C.emerald.light, border:`1px solid ${C.emerald.border}`, borderRadius:10, padding:'10px 12px' }}>
              <div style={{ fontSize:10, fontWeight:600, color:C.emerald.text, textTransform:'uppercase', letterSpacing:'.5px', marginBottom:2 }}>Active</div>
              <div className="syne" style={{ fontSize:22, fontWeight:800, color:C.emerald.text }}>{activeCount}</div>
              <div style={{ fontSize:11, color:C.emerald.text, opacity:.7 }}>in production</div>
            </div>
          </div>

          {/* Recent order rows */}
          <div>
            {orders.inProgress?.slice(0,2).map((o,i)=>(
              <OrderRow key={`a${i}`} order={o} status="active" />
            ))}
            {orders.paid?.slice(0,2).map((o,i)=>(
              <OrderRow key={`p${i}`} order={o} status="pending" />
            ))}
            {pendingCount===0 && activeCount===0 && (
              <div style={{ textAlign:'center', padding:'16px 0', fontSize:12, color:'#94a3b8' }}>
                No current orders
              </div>
            )}
          </div>

          {pendingCount > 0 && (
            <button
              onClick={()=>setActivePage?.('production-orders')}
              style={{
                marginTop:10, width:'100%', padding:'8px 0', borderRadius:8,
                background: C.amber.bg, color:'#fff', fontSize:12, fontWeight:700,
                border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6
              }}
            >
              Start Production on {pendingCount} Order{pendingCount>1?'s':''}
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>

        {/* Production records */}
        <div className="pm-card p-4 pm-fadein">
          <SectionHead
            icon={Activity}
            title="Production Records"
            action="View Records"
            onAction={()=>setActivePage?.('production')}
          />

          {/* Summary chips */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { label:'Total Records', value: stats?.totalProductionRecords||0, col:C.indigo },
              { label:'Approved Sheets', value: (stats?.totalFinishedProducts||0).toLocaleString(), col:C.teal },
              { label:'Pending Review', value: stats?.pendingApprovals||0, col: (stats?.pendingApprovals||0)>0?C.amber:C.slate },
            ].map(({label,value,col})=>(
              <div key={label} style={{ background:col.light, border:`1px solid ${col.border}`, borderRadius:10, padding:'10px 12px' }}>
                <div style={{ fontSize:9, fontWeight:700, color:col.text, textTransform:'uppercase', letterSpacing:'.5px', marginBottom:2 }}>{label}</div>
                <div className="syne" style={{ fontSize:20, fontWeight:800, color:col.text }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Capacity bar */}
          <div style={{ background:'#f8fafc', borderRadius:10, padding:'12px 14px' }}>
            <div className="flex items-center justify-between mb-2">
              <span style={{ fontSize:11, fontWeight:600, color:'#475569' }}>Current Production Capacity</span>
              <span className="syne" style={{ fontSize:14, fontWeight:800, color:C.indigo.text }}>{maxSh} sheets</span>
            </div>
            <div className="pm-progress-bar">
              <div
                className="pm-progress-fill"
                style={{
                  width: `${Math.min(100,(productionCapacity?.maxSheetsPossible||0)/20)}%`,
                  background:`linear-gradient(90deg,${C.indigo.bg},${C.violet.bg})`
                }}
              />
            </div>
            <div style={{ marginTop:6, fontSize:11, color:'#94a3b8' }}>
              {matLen}m material · {coils} coil{coils!==1?'s':''} available
            </div>
          </div>

          {/* View performance link */}
          <button
            onClick={()=>setActivePage?.('production-report')}
            className="flex items-center justify-center gap-1.5"
            style={{
              marginTop:10, width:'100%', padding:'8px 0', borderRadius:8,
              background: C.indigo.light, border:`1px solid ${C.indigo.border}`,
              color:C.indigo.text, fontSize:12, fontWeight:700, cursor:'pointer'
            }}
          >
            <BarChart3 size={13} /> View Performance Report <ArrowUpRight size={12} />
          </button>
        </div>
      </div>

      {/* ── Quick actions ── */}
      <div className="pm-card p-4 pm-fadein">
        <SectionHead icon={Cpu} title="Quick Actions" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { icon: FileText,    label: 'Record Production', page: 'production',        col: C.teal   },
            { icon: ShoppingCart,label: 'View Orders',       page: 'production-orders', col: C.amber  },
            { icon: BarChart3,   label: 'Performance Report',page: 'production-report', col: C.indigo },
            { icon: Package,     label: 'Check Capacity',    page: 'production',        col: C.violet },
          ].map(({ icon: Icon, label, page, col }) => (
            <button
              key={label}
              onClick={()=>setActivePage?.(page)}
              style={{
                background: col.light, border:`1px solid ${col.border}`,
                borderRadius: 10, padding:'12px 10px',
                display:'flex', flexDirection:'column', alignItems:'center', gap:6,
                cursor:'pointer', transition:'all .15s'
              }}
              onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'}
              onMouseLeave={e=>e.currentTarget.style.transform='none'}
            >
              <div style={{ background:col.bg+'18', borderRadius:8, padding:8 }}>
                <Icon size={16} style={{ color:col.bg }} />
              </div>
              <span style={{ fontSize:11, fontWeight:600, color:col.text, textAlign:'center', lineHeight:1.3 }}>
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── System status strip ── */}
      <div
        className="pm-fadein flex items-center gap-6 rounded-xl px-4 py-3"
        style={{ background:'#f8fafc', border:'1px solid #e2e8f0' }}
      >
        {[
          { label:'Material Available', val:`${matLen}m ready` },
          { label:'Production Tracking', val:'Active' },
          { label:'Orders Sync', val:'Up to date' },
        ].map(({label,val})=>(
          <div key={label} className="flex items-center gap-2 flex-1">
            <span className="pm-pulse" style={{ width:7, height:7, borderRadius:'50%', background:'#22c55e', flexShrink:0, display:'block' }} />
            <div>
              <div style={{ fontSize:11, fontWeight:600, color:'#1e293b' }}>{label}</div>
              <div style={{ fontSize:10, color:'#22c55e', fontWeight:600 }}>{val}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductionManagerDashboard;